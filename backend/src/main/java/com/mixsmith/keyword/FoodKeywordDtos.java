package com.mixsmith.keyword;

import com.mixsmith.check.RiskLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class FoodKeywordDtos {

    private FoodKeywordDtos() {
    }

    public record FoodKeywordRequest(
            @NotBlank @Size(max = 30) String keyword,
            @Size(max = 300) String aliases,
            @NotNull RiskLevel level,
            @NotBlank @Size(max = 300) String description,
            @NotBlank @Size(max = 300) @Pattern(regexp = "https?://.+", message = "http(s):// 로 시작하는 출처 주소가 필요합니다.")
            String sourceUrl,
            @Size(max = 50) String linkedIngredient) {
    }

    public record FoodKeywordResponse(Long id, String keyword, String aliases, RiskLevel level,
                                      String description, String sourceUrl, String linkedIngredient) {

        public static FoodKeywordResponse from(FoodKeyword k) {
            return new FoodKeywordResponse(k.getId(), k.getKeyword(), k.getAliases(), k.getLevel(),
                    k.getDescription(), k.getSourceUrl(), k.getLinkedIngredient());
        }
    }
}
