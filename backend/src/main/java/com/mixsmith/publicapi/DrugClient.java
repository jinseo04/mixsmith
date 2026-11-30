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
        List<JsonNode> rows = http.dataGoKr(EASY, http.props().urls().easyDrug(),
                Map.of("itemSeq", itemSeq, "pageNo", "1", "numOfRows", "1")).items();
        if (rows.isEmpty()) {
            return "";
        }
        JsonNode r = rows.get(0);
        return Stream.of("intrcQesitm", "atpnWarnQesitm", "atpnQesitm")
                .map(f -> r.path(f).asText(""))
                .filter(s -> !s.isBlank() && !s.equals("null"))
                .map(s -> s.replaceAll("<[^>]+>", " ").trim()) // 간혹 섞인 HTML 태그 제거
                .collect(Collectors.joining("\n"));
    }

    private static DrugItem toItem(JsonNode r) {
        return new DrugItem(
                r.path("ITEM_SEQ").asText(),
                r.path("ITEM_NAME").asText(),
                r.path("ENTP_NAME").asText(""),
                r.path("ITEM_INGR_NAME").asText(""));
    }

    /** ingredientsRaw 예: "Acetaminophen/Chlorpheniramine Maleate/..." */
    public record DrugItem(String itemSeq, String name, String company, String ingredientsRaw) {
    }
}
