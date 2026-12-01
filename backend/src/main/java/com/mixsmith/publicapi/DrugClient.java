package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** 의약품 제품 허가정보(성분) + e약은요(주의 문장) */
@Component
@RequiredArgsConstructor
public class DrugClient {

    private static final String PERMIT = "의약품 허가정보";
    private static final String EASY = "e약은요";

    private final PublicApiHttp http;

    /** 제품명으로 검색 (최대 20건) */
    public List<DrugItem> searchByName(String name) {
        return http.dataGoKr(PERMIT, http.props().urls().drugPermit(),
                        Map.of("item_name", name, "pageNo", "1", "numOfRows", "20"))
                .items().stream().map(DrugClient::toItem).toList();
    }

    /**
     * 품목 번호로 조회. item_seq 파라미터가 적용되는지는 아직 검증 전이라,
     * 결과에서 ITEM_SEQ가 정확히 같은 행만 골라낸다 (조건이 무시돼도 엉뚱한 약이 나오지 않게).
     */
    public Optional<DrugItem> findBySeq(String itemSeq) {
        return http.dataGoKr(PERMIT, http.props().urls().drugPermit(),
                        Map.of("item_seq", itemSeq, "pageNo", "1", "numOfRows", "10"))
                .items().stream().map(DrugClient::toItem)
                .filter(d -> d.itemSeq().equals(itemSeq))
                .findFirst();
    }

    /** e약은요의 상호작용·경고·주의 문장을 합친 것. e약은요에 없는 약이면 빈 문자열 */
    public String interactionText(String itemSeq) {
        return easyInfo(itemSeq).interactionText();
    }

    /** e약은요의 효능 문장과 상호작용·주의 문장. e약은요에 없는 약이면 둘 다 빈 문자열 */
    public EasyInfo easyInfo(String itemSeq) {
        List<JsonNode> rows = http.dataGoKr(EASY, http.props().urls().easyDrug(),
                Map.of("itemSeq", itemSeq, "pageNo", "1", "numOfRows", "1")).items();
        if (rows.isEmpty()) {
            return new EasyInfo("", "");
        }
        JsonNode r = rows.get(0);
        String interaction = Stream.of("intrcQesitm", "atpnWarnQesitm", "atpnQesitm")
                .map(f -> clean(r.path(f).asText("")))
                .filter(s -> !s.isBlank())
                .collect(Collectors.joining("\n"));
        return new EasyInfo(clean(r.path("efcyQesitm").asText("")), interaction);
    }

    /** 간혹 섞인 HTML 태그를 지우고, 문자열 "null"은 빈 문자열로 */
    private static String clean(String s) {
        if (s == null || s.isBlank() || s.equals("null")) {
            return "";
        }
        return s.replaceAll("<[^>]+>", " ").trim();
    }

    private static DrugItem toItem(JsonNode r) {
        return new DrugItem(
                r.path("ITEM_SEQ").asText(),
                r.path("ITEM_NAME").asText(),
                r.path("ENTP_NAME").asText(""),
                r.path("ITEM_INGR_NAME").asText(""),
                clean(r.path("SPCLTY_PBLC").asText("")),
                clean(r.path("BIG_PRDT_IMG_URL").asText("")));
    }

    /**
     * ingredientsRaw 예: "Acetaminophen/Chlorpheniramine Maleate/..."
     * category: 허가정보의 SPCLTY_PBLC ("일반의약품" / "전문의약품"), imageUrl: BIG_PRDT_IMG_URL. 응답에 없으면 빈 문자열
     */
    public record DrugItem(String itemSeq, String name, String company, String ingredientsRaw, String category,
                           String imageUrl) {
    }

    public record EasyInfo(String efficacy, String interactionText) {
    }
}
