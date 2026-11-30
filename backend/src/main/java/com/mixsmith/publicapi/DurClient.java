package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * DUR 병용금기 · 효능군 중복주의. 판정 때 실시간으로 부르고 결과는 @Cacheable로 메모리에 저장한다.
 * (같은 약을 다시 판정하면 공공 API를 부르지 않는다. 서버를 재시작하면 캐시는 비워진다)
 * 주의: @Cacheable은 프록시 방식이라 같은 클래스 안에서 호출하면 적용되지 않는다. 그래서 별도 빈으로 뒀다.
 */
@Component
@RequiredArgsConstructor
public class DurClient {

    private static final String TABOO = "DUR 병용금기";
    private static final String EFFICACY = "DUR 효능군";
    private static final int PAGE_SIZE = 100;
    private static final int MAX_PAGES = 5; // 최대 500행까지만 본다. 넘으면 truncated=true

    private final PublicApiHttp http;

    @Cacheable(cacheNames = "durTaboo", key = "#itemSeq")
    public TabooResult taboo(String itemSeq, String itemName) {
        List<TabooRow> rows = new ArrayList<>();
        int page = 1;
        int total;
        do {
            var res = http.dataGoKr(TABOO, http.props().urls().durTaboo(), Map.of(
                    "itemName", itemName, "pageNo", String.valueOf(page), "numOfRows", String.valueOf(PAGE_SIZE)));
            total = res.totalCount();
            for (JsonNode r : res.items()) {
                // 제품명 검색은 비슷한 이름의 다른 제품도 섞여 나오므로 품목 번호가 같은 행만 쓴다
                if (itemSeq.equals(r.path("ITEM_SEQ").asText())) {
                    rows.add(new TabooRow(
                            r.path("INGR_ENG_NAME").asText(""),
                            r.path("MIXTURE_INGR_ENG_NAME").asText(""),
                            r.path("PROHBT_CONTENT").asText("")));
                }
            }
            page++;
        } while ((page - 1) * PAGE_SIZE < total && page <= MAX_PAGES);
        return new TabooResult(rows, total > MAX_PAGES * PAGE_SIZE);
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

    public record TabooRow(String ingrEngName, String mixtureIngrEngName, String prohibitContent) {
    }

    public record TabooResult(List<TabooRow> rows, boolean truncated) {
    }

    /** ingrCode 예: D000147 (제형이 달라도 같은 성분이면 같은 코드) */
    public record EfficacyRow(String ingrCode, String ingrName, String ingrEngName, String effectName) {
    }
}
