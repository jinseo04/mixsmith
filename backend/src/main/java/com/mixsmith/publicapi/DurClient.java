package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * DUR 병용금기 · 효능군 중복주의. 결과는 @Cacheable로 메모리에 저장한다.
 * (한 번 받으면 다시 부르지 않는다. 서버를 재시작하면 캐시는 비워진다)
 * 주의: @Cacheable은 프록시 방식이라 같은 클래스 안에서 호출하면 적용되지 않는다. 그래서 별도 빈으로 뒀다.
 *
 * 병용금기는 '성분 기준' API(DURIrdntInfoService03)를 쓴다.
 * 제품 기준 API는 한 줄이 "제품 ↔ 제품" 쌍이라 같은 성분이 제품 수만큼 반복된다(케토롤락 한 약에 1,383줄).
 * 성분 기준은 식약처 병용금기 전체가 약 1,800줄(성분 쌍)뿐이라, 처음 한 번 전부 받아 두고 성분끼리 비교한다.
 */
@Component
@RequiredArgsConstructor
public class DurClient {

    private static final String TABOO = "DUR 병용금기";
    private static final String EFFICACY = "DUR 효능군";
    private static final int PAGE_SIZE = 100;
    /** 병용금기 API가 한 번에 주는 최대 행 수 (500을 넘기면 오류) */
    private static final int TABOO_PAGE_SIZE = 500;
    /** 안전장치: 최대 5,000행까지 받는다. 지금 전체는 약 1,800행이라 실제로는 4번이면 끝난다 */
    private static final int TABOO_MAX_PAGES = 10;
    /** 복합 성분 표기 "[D001266]Anhydrous Caffeine(카페인무수물)" 에서 영문명만 꺼낸다 */
    private static final Pattern MIX_ENG_NAME = Pattern.compile("\\[D\\d+]\\s*([^(/]+)");

    private final PublicApiHttp http;

    /** 식약처 병용금기 성분 쌍 전체. 삭제(DEL_YN=삭제)된 규칙은 뺀다 */
    @Cacheable(cacheNames = "durTabooAll")
    public TabooResult tabooAll() {
        List<TabooRow> rows = new ArrayList<>();
        int page = 1;
        int total;
        do {
            var res = http.dataGoKr(TABOO, http.props().urls().durTaboo(), Map.of(
                    "pageNo", String.valueOf(page), "numOfRows", String.valueOf(TABOO_PAGE_SIZE)));
            total = res.totalCount();
            for (JsonNode r : res.items()) {
                if ("삭제".equals(r.path("DEL_YN").asText())) {
                    continue;
                }
                rows.add(new TabooRow(
                        ingredients(r.path("INGR_ENG_NAME").asText(""), r.path("MIX").asText("")),
                        ingredients(r.path("MIXTURE_INGR_ENG_NAME").asText(""), r.path("MIXTURE_MIX").asText("")),
                        r.path("PROHBT_CONTENT").asText("")));
            }
            page++;
        } while ((page - 1) * TABOO_PAGE_SIZE < total && page <= TABOO_MAX_PAGES);
        // 응답 모양이 바뀌어 한 줄도 못 읽었다면 '금기 없음(안전)'으로 오판하지 않게 실패로 처리한다 (실패는 캐시되지 않음)
        if (total > 0 && rows.stream().allMatch(r -> r.ingredients().isEmpty())) {
            throw new PublicApiException(TABOO, "응답에서 성분 이름을 읽지 못했습니다.");
        }
        return new TabooResult(rows, total > TABOO_MAX_PAGES * TABOO_PAGE_SIZE);
    }

    /**
     * 규칙이 적용되는 성분 목록: [주성분, 함께 들어 있어야 하는 성분...]
     * 복합 규칙(예: 에르고타민+카페인 복합제)은 MIX에 나머지 성분이 "/"로 이어 적혀 있다.
     */
    static List<String> ingredients(String main, String mix) {
        List<String> names = new ArrayList<>();
        if (!main.isBlank()) {
            names.add(main.trim());
        }
        Matcher m = MIX_ENG_NAME.matcher(mix);
        while (m.find()) {
            names.add(m.group(1).trim());
        }
        return names;
    }

    @Cacheable(cacheNames = "durEfficacy", key = "#itemSeq")
    public List<EfficacyRow> efficacy(String itemSeq, String itemName) {
        var res = http.dataGoKr(EFFICACY, http.props().urls().durEfficacy(), Map.of(
                "itemName", itemName, "pageNo", "1", "numOfRows", String.valueOf(PAGE_SIZE)));
        return res.items().stream()
                .filter(r -> itemSeq.equals(r.path("ITEM_SEQ").asText()))
                .map(r -> new EfficacyRow(
                        r.path("INGR_CODE").asText(""),
                        r.path("INGR_NAME").asText(""),
                        r.path("INGR_ENG_NAME").asText(""),
                        r.path("EFFECT_NAME").asText("")))
                .toList();
    }

    /** ingredients 성분이 모두 든 약과 mixtureIngredients 성분이 모두 든 약을 함께 쓰면 안 된다 (영문명, 첫 번째가 주성분) */
    public record TabooRow(List<String> ingredients, List<String> mixtureIngredients, String prohibitContent) {
    }

    public record TabooResult(List<TabooRow> rows, boolean truncated) {
    }

    /** ingrCode 예: D000147 (제형이 달라도 같은 성분이면 같은 코드) */
    public record EfficacyRow(String ingrCode, String ingrName, String ingrEngName, String effectName) {
    }
}
