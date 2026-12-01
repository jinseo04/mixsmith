package com.mixsmith.check;

import com.mixsmith.product.ProductType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class CheckDtos {

    private CheckDtos() {
    }

    public enum IssueType { DUR_TABOO, SAME_INGREDIENT, EFFICACY_DUP, FOOD_INTERACTION }

    /** OFFICIAL = 공공 데이터 판정, CALC = 우리가 성분을 비교해 계산, TEAM = 팀이 만든 키워드 사전 */
    public enum EvidenceType { OFFICIAL, CALC, TEAM }

    public record ItemRef(@NotNull ProductType type, @NotBlank String externalId) {
    }

    public record CheckRequest(
            @NotNull @Size(min = 2, max = 10, message = "품목은 2개 이상 10개 이하로 담아 주세요.")
            List<@Valid ItemRef> items) {
    }

    public record Issue(RiskLevel level, IssueType issueType, List<String> products, List<String> ingredients,
                        String description, EvidenceType evidenceType, String source, String evidenceText) {
    }

    public record ProductResult(ProductType type, String externalId, String name, List<String> ingredients) {
    }

    public record Warning(String api, String message) {
    }

    /**
     * complete=false 이면 일부 공공 API를 확인하지 못한 것.
     * 문제가 0건이어도 complete=false면 화면은 '안전'이 아니라 '일부 확인 불가'로 보여야 한다.
     * notCompared: 담은 품목 중 판정 규칙이 없어 비교하지 않은 조합 안내 (예: 약 ↔ 영양제).
     * 공공 API 실패(warnings)와는 다른 뜻이라 따로 둔다. 등급·complete에는 영향을 주지 않는다.
     */
    public record CheckResponse(RiskLevel overallLevel, boolean complete, Long historyId, List<Issue> issues,
                                List<ProductResult> products, List<Warning> warnings, List<String> notCompared) {

        public CheckResponse withHistoryId(Long id) {
            return new CheckResponse(overallLevel, complete, id, issues, products, warnings, notCompared);
        }
    }
}
