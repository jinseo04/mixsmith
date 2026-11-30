package com.mixsmith.product;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * 검색창 '혹시 이 이름을 찾으시나요?' 추천 순서 (순수 자바, 단위 테스트용으로 분리).
 * 제품명의 괄호 안은 성분 설명("타이레놀정500밀리그람(아세트아미노펜)")이라 비교에서 뺀다.
 * → '아세'를 쳤을 때 타이레놀이 추천되지 않게.
 * 순서: 제품명 본체가 입력으로 시작하는 것 → 본체 중간에 들어간 것, 같은 그룹 안에서는 판정 횟수 많은 순.
 */
public final class PopularNameRanker {

    public record Candidate(String name, int checkCount) {
    }

    private PopularNameRanker() {
    }

    public static List<String> rank(List<Candidate> candidates, String query, int limit) {
        String q = key(query);
        if (q.isEmpty()) {
            return List.of();
        }
        return candidates.stream()
                .filter(c -> c.checkCount() > 0 && key(baseName(c.name())).contains(q))
                .sorted(Comparator
                        .comparing((Candidate c) -> !key(baseName(c.name())).startsWith(q)) // 시작 일치 먼저
                        .thenComparing(Candidate::checkCount, Comparator.reverseOrder())
                        .thenComparing(Candidate::name))
                .map(Candidate::name)
                .distinct()
                .limit(limit)
                .toList();
    }

    /** "타이레놀정500밀리그람(아세트아미노펜)" → "타이레놀정500밀리그람" (괄호 속 성분·설명 제거) */
    static String baseName(String name) {
        return name.replaceAll("\\(.*?\\)|\\[.*?]", "");
    }

    /** 띄어쓰기·대소문자 차이는 무시하고 비교 */
    private static String key(String s) {
        return s == null ? "" : s.replaceAll("\\s+", "").toLowerCase(Locale.ROOT);
    }
}
