package com.mixsmith.check;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 약 성분의 영문명(비교용)과 한글명(화면용)을 짝짓는다.
 * 허가정보는 영문 목록과 한글 목록을 따로 주는데, 각자 ABC·가나다 순으로 정렬돼 있어 순번으로 짝지을 수 없다.
 * 그래서 아래 순서로 확실한 것만 짝짓고, 모르는 건 영문 그대로 둔다(틀린 한글명을 붙이지 않는 게 우선).
 *  1) 성분이 하나뿐이면 그대로 짝
 *  2) 이미 아는 짝(다른 약에서 알아낸 한글명)으로 맞춤
 *  3) 남은 게 영문 1개·한글 1개면 소거법으로 짝
 */
public final class KoreanNamePairing {

    private KoreanNamePairing() {
    }

    /**
     * @param stdNames 정규화된 영문 성분명
     * @param koNames  허가정보의 한글 성분명 (정규화 전이어도 됨)
     * @param known    이미 알고 있는 영문 → 한글 (DB에 저장된 한글명)
     * @return 짝을 찾은 영문 → 한글
     */
    public static Map<String, String> pair(List<String> stdNames, List<String> koNames, Map<String, String> known) {
        List<String> stds = new ArrayList<>(stdNames.stream().distinct().toList());
        List<String> kos = new ArrayList<>(koNames.stream()
                .map(IngredientNormalizer::normalizeKo).filter(s -> !s.isBlank()).distinct().toList());
        Map<String, String> result = new LinkedHashMap<>();

        // 2) 아는 짝 먼저: 한글 목록에서 같은 이름(또는 염이 덜 떨어진 이름)을 찾아 지운다
        for (String std : List.copyOf(stds)) {
            String ko = known.get(std);
            if (ko == null) {
                continue;
            }
            String knownKo = IngredientNormalizer.normalizeKo(ko);
            kos.stream().filter(k -> k.equals(knownKo) || k.startsWith(knownKo) || knownKo.startsWith(k))
                    .findFirst()
                    .ifPresent(k -> {
                        result.put(std, k);
                        stds.remove(std);
                        kos.remove(k);
                    });
        }
        // 1), 3) 남은 게 하나씩이면 짝
        if (stds.size() == 1 && kos.size() == 1) {
            result.put(stds.get(0), kos.get(0));
        }
        return result;
    }
}
