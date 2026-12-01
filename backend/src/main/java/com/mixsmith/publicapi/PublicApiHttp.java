package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 공공 API 공통 호출기.
 * - 타임아웃: 연결 3초, 응답 5초 (공공 API가 느려도 우리 서버가 같이 멈추지 않게)
 * - 인증키 인코딩: '디코딩 키'를 받아 여기서 한 번만 URL 인코딩한다.
 *   RestClient의 URI 템플릿에 맡기면 키의 '+'가 인코딩되지 않아 서버가 공백으로 읽고 인증에 실패한다.
 *   이미 인코딩된 키를 넣으면 '%'가 '%25'로 바뀌는 이중 인코딩이 생긴다.
 * - 오류 메시지에서 인증키를 가린다.
 */
@Component
public class PublicApiHttp {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final PublicApiProperties props;

    public PublicApiHttp(ObjectMapper objectMapper, PublicApiProperties props) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
        this.objectMapper = objectMapper;
        this.props = props;
    }

    public PublicApiProperties props() {
        return props;
    }

    /** 공공데이터포털(apis.data.go.kr) 형식: 목록 한 페이지 */
    public ItemsPage dataGoKr(String api, String baseUrl, Map<String, String> params) {
        String key = props.dataGoKrKey();
        if (key == null || key.isBlank()) {
            throw new PublicApiException(api, "DATA_GO_KR_KEY가 설정되지 않았습니다.");
        }
        Map<String, String> all = new LinkedHashMap<>();
        all.put("serviceKey", key);
        all.put("type", "json");
        all.putAll(params);
        URI uri = URI.create(baseUrl + "?" + query(all));

        JsonNode root = getJson(api, uri);
        // 응답이 { response: { header, body } } 인 API와 { header, body } 인 API가 섞여 있다
        JsonNode r = root.has("response") ? root.get("response") : root;
        String code = r.path("header").path("resultCode").asText("");
        if (!code.isEmpty() && !code.equals("00") && !code.equals("0")) {
            throw new PublicApiException(api, "resultCode=" + code + " " + r.path("header").path("resultMsg").asText(""));
        }
        JsonNode body = r.path("body");
        return new ItemsPage(rowsOf(body.path("items")), body.path("totalCount").asInt(0));
    }

    /** 식품안전나라 형식: /api/{key}/{serviceId}/json/{start}/{end}/{조건} */
    public List<JsonNode> foodsafety(String api, int start, int end, String conditionName, String conditionValue) {
        String key = props.foodsafetyKey();
        String service = props.foodsafetyServiceId();
        if (key == null || key.isBlank()) {
            throw new PublicApiException(api, "FOODSAFETY_KEY가 설정되지 않았습니다.");
        }
        String url = props.urls().foodsafety() + "/" + key + "/" + service + "/json/" + start + "/" + end
                + "/" + conditionName + "=" + encode(conditionValue).replace("+", "%20");
        JsonNode body = getJson(api, URI.create(url)).path(service);
        if (body.isMissingNode()) {
            throw new PublicApiException(api, "응답 형식이 예상과 다릅니다.");
        }
        String code = body.path("RESULT").path("CODE").asText("");
        if (code.equals("INFO-200")) {
            return List.of(); // 해당 데이터 없음
        }
        if (!code.isEmpty() && !code.equals("INFO-000")) {
            throw new PublicApiException(api, code + " " + body.path("RESULT").path("MSG").asText(""));
        }
        return rowsOf(body.path("row"));
    }

    /** 호출 결과(성공·실패)와 걸린 시간을 관리자 호출 현황에 기록한다 */
    private JsonNode getJson(String api, URI uri) {
        long start = System.nanoTime();
        boolean ok = false;
        try {
            JsonNode node = fetchJson(api, uri);
            ok = true;
            return node;
        } finally {
            ApiMetrics.record(api, (System.nanoTime() - start) / 1_000_000, ok);
        }
    }

    private JsonNode fetchJson(String api, URI uri) {
        String text;
        try {
            text = restClient.get().uri(uri).retrieve().body(String.class);
        } catch (RestClientException e) {
            throw new PublicApiException(api, mask(e.getMessage())); // 타임아웃·연결 실패·4xx/5xx
        }
        if (text == null || text.isBlank()) {
            throw new PublicApiException(api, "빈 응답");
        }
        if (text.trim().startsWith("<")) {
            // 인증키 오류 등은 type=json이어도 XML로 온다
            throw new PublicApiException(api, "XML 오류 응답(인증키·활용신청 확인): " + snippet(text));
        }
        try {
            return objectMapper.readTree(text);
        } catch (Exception e) {
            throw new PublicApiException(api, "JSON이 아닌 응답: " + snippet(text));
        }
    }

    /**
     * items가 배열 / {item: [...]} / {item: {...}} / [{item: {...}}, ...] 인 경우를 모두 목록으로.
     * 마지막 형식은 DUR 성분정보 API가 쓴다.
     */
    static List<JsonNode> rowsOf(JsonNode items) {
        List<JsonNode> rows = new ArrayList<>();
        JsonNode target = items;
        if (items.isObject() && items.has("item")) {
            target = items.get("item");
        }
        if (target.isArray()) {
            for (JsonNode row : target) {
                rows.add(row.isObject() && row.size() == 1 && row.has("item") ? row.get("item") : row);
            }
        } else if (target.isObject()) {
            rows.add(target);
        }
        return rows;
    }

    private static String query(Map<String, String> params) {
        return params.entrySet().stream()
                .map(e -> e.getKey() + "=" + encode(e.getValue()))
                .collect(Collectors.joining("&"));
    }

    private static String encode(String v) {
        return URLEncoder.encode(v == null ? "" : v, StandardCharsets.UTF_8);
    }

    private String snippet(String text) {
        String s = text.replaceAll("\\s+", " ");
        return mask(s.length() > 160 ? s.substring(0, 160) : s);
    }

    private String mask(String s) {
        if (s == null) {
            return "";
        }
        for (String k : new String[]{props.dataGoKrKey(), props.foodsafetyKey()}) {
            if (k != null && !k.isBlank()) {
                s = s.replace(k, "***").replace(encode(k), "***");
            }
        }
        return s;
    }

    public record ItemsPage(List<JsonNode> items, int totalCount) {
    }
}
