package com.mixsmith.check;

import java.util.Arrays;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * 음식 키워드가 문장에 나오는지 확인.
 * 단순 contains는 '수술'에서 '술'을 찾는 오탐이 생기므로, 키워드 바로 앞에 한글이 붙어 있으면 제외한다.
 * (영양제 사전의 '철', '구리'와 같은 규칙)
 * 부정문("술과 함께 먹어도 된다")은 구분하지 않는다 → 근거 문장을 그대로 보여주고 '참고'로 표시.
 */
public final class KeywordMatcher {

    private KeywordMatcher() {
    }

    public static boolean contains(String text, String term) {
        if (text == null || term == null || term.isBlank()) {
            return false;
        }
        return pattern(term).matcher(text).find();
    }

    /** 키워드가 처음 나오는 문장 */
    public static Optional<String> sentenceWith(String text, String term) {
        if (!contains(text, term)) {
            return Optional.empty();
        }
        Pattern p = pattern(term);
        return Arrays.stream(text.split("(?<=[.!?])\\s+|\\n"))
                .map(String::trim)
                .filter(s -> p.matcher(s).find())
                .findFirst();
    }

    private static Pattern pattern(String term) {
        return Pattern.compile("(?<![가-힣])" + Pattern.quote(term.trim()));
    }
}
