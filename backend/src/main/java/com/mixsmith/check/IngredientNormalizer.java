package com.mixsmith.check;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * 약 성분명 정규화: 허가정보와 DUR의 영문명을 같은 기준으로 맞춘다.
 * "Chlorpheniramine Maleate" → "chlorpheniramine"
 * 염 이름(같은 성분에 붙는 화학적 짝)은 효과가 같은 성분이라 떼고 비교한다.
 */
public final class IngredientNormalizer {

    private static final List<String> SALTS = List.of(
            "hydrochloride", "hcl", "hydrobromide", "maleate", "tartrate", "bitartrate", "sulfate",
            "phosphate", "citrate", "mesylate", "besylate", "succinate", "fumarate", "acetate",
            "sodium", "potassium", "tromethamine", "monohydrate", "dihydrate", "hydrate", "anhydrous");

    private static final Pattern SALT_PATTERN = Pattern.compile("\\b(" + String.join("|", SALTS) + ")\\b");

    private IngredientNormalizer() {
    }

    public static String normalize(String name) {
        if (name == null) {
            return "";
        }
        String s = name.toLowerCase(Locale.ROOT)
                .replaceAll("\\(.*?\\)|\\[.*?]", " ")   // 괄호 안 설명 제거
                .replaceAll("[^a-z0-9 \\-]", " ");
        s = SALT_PATTERN.matcher(s).replaceAll(" ");
        return s.replaceAll("\\s+", " ").trim();
    }

    /** "A/B Maleate/C" → [a, b, c] (중복·빈 값 제거) */
    public static List<String> splitDrugIngredients(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split("/"))
                .map(IngredientNormalizer::normalize)
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();
    }
}
