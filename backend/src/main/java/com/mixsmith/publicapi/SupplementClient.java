package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

/** 식품안전나라 건강기능식품 품목제조신고 (I0030) */
@Component
@RequiredArgsConstructor
public class SupplementClient {

    private static final String API = "식품안전나라 건강기능식품";

    private final PublicApiHttp http;

    public List<SupplementItem> searchByName(String name) {
        return http.foodsafety(API, 1, 20, "PRDLST_NM", name).stream().map(SupplementClient::toItem).toList();
    }

    /** 신고번호로 조회 (조건 적용 여부는 검증 전이라 번호가 같은 행만 고른다) */
    public Optional<SupplementItem> findByReportNo(String reportNo) {
        return http.foodsafety(API, 1, 5, "PRDLST_REPORT_NO", reportNo).stream()
                .map(SupplementClient::toItem)
                .filter(s -> s.reportNo().equals(reportNo))
                .findFirst();
    }

    private static SupplementItem toItem(JsonNode r) {
        return new SupplementItem(
                r.path("PRDLST_REPORT_NO").asText(),
                r.path("PRDLST_NM").asText(),
                r.path("BSSH_NM").asText(""),
                r.path("STDR_STND").asText("")); // 원재료 칸(RAWMTRL_NM)은 부형제가 섞여 쓰지 않는다
    }

    public record SupplementItem(String reportNo, String name, String company, String standardText) {
    }
}
