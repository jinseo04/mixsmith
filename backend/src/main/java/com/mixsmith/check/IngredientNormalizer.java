package com.mixsmith.check;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * 약 성분명 정규화: 허가정보와 DUR의 영문명을 같은 기준으로 맞춘다.
 * "Chlorpheniramine Maleate" → "chlorpheniramine"
 * 염 이름(같은 성분에 붙는 화학적 짝)은 효과가 같은 성분이라 떼고 비교한다.
 * 제형·가공 단어("Acetaminophen Granules", "Riboflavin Powder 33.3%")도 같은 성분이라 뗀다.
 */
public final class IngredientNormalizer {

    private static final List<String> SALTS = List.of(
            "hydrochloride", "hcl", "hydrobromide", "maleate", "tartrate", "bitartrate", "sulfate", "bisulfate",
            "phosphate", "citrate", "mesylate", "besylate", "succinate", "fumarate", "acetate",
            "sodium", "potassium", "tromethamine", "monohydrate", "dihydrate", "hydrate", "anhydrous");

    /** 공공 API 허가정보에서 실제로 보인 제형·가공 표기. 성분 이름 자체가 아니라서 비교할 때 뗀다 */
    private static final List<String> FORMS = List.of(
            "granules", "granule", "micronized", "microencapsulated", "enteric", "coated",
            "powder", "dried", "precipitated", "for injection");

    private static final Pattern SALT_PATTERN = Pattern.compile("\\b(" + String.join("|", SALTS) + ")\\b");
    private static final Pattern FORM_PATTERN = Pattern.compile("\\b(" + String.join("|", FORMS) + ")\\b");
    /** "33.3%" → "33 3"처럼 남은 함량 숫자. '4-aminobenzoic', 'b12'처럼 이름에 붙은 숫자는 건드리지 않는다 */
    private static final Pattern NUMBER_TOKEN = Pattern.compile("(?<!\\S)\\d+(?!\\S)");
    /** 직타용 등급 표기 "D.C" → "d c" (끝에 올 때만) */
    private static final Pattern DC_SUFFIX = Pattern.compile("\\s+d\\s?c$");
    /** 단어를 떼고 남은 하이픈 ("enteric-coated" → "-") */
    private static final Pattern STRAY_HYPHEN = Pattern.compile("(?<!\\S)-+|-+(?!\\S)");

    private IngredientNormalizer() {
    }

    public static String normalize(String name) {
        if (name == null) {
            return "";
        }
        String s = name.toLowerCase(Locale.ROOT)
                .replaceAll("\\(.*?\\)|\\[.*?]", " ")   // 괄호 안 설명 제거
                .replaceAll("[^a-z0-9 \\-]", " ");
        s = squash(SALT_PATTERN.matcher(s).replaceAll(" "));
        String saltStripped = s;

        s = FORM_PATTERN.matcher(s).replaceAll(" ");
        s = NUMBER_TOKEN.matcher(s).replaceAll(" ");
        s = DC_SUFFIX.matcher(squash(s)).replaceAll("");
        s = squash(STRAY_HYPHEN.matcher(s).replaceAll(" "));
        // 다 지워졌다면 제형 단어만 있던 이름이므로 염만 뗀 값을 쓴다 (성분을 잃지 않게)
        return s.isEmpty() ? saltStripped : s;
    }

    private static String squash(String s) {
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
