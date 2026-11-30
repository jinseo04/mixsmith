package com.mixsmith.check;

import com.mixsmith.product.ProductType;

import java.util.Comparator;
import java.util.List;

/**
 * 판정 기록 목록에 보여 줄 이름: "타이레놀콜드-에스정 외 1".
 * 약 → 영양제 → 음식 순으로 세워 첫 품목 이름을 쓴다 (음식을 먼저 담아도 '술 외 1'이 아니라 약 이름이 먼저).
 */
public final class HistoryNames {

    public record Named(ProductType type, String name) {
    }

    private HistoryNames() {
    }

    /** 약 → 영양제 → 음식 순서 (같은 종류 안에서는 담은 순서 유지) */
    public static List<Named> ordered(List<Named> items) {
        return items.stream().sorted(Comparator.comparingInt(n -> n.type().ordinal())).toList();
    }

    public static String summary(List<Named> items) {
        List<Named> sorted = ordered(items);
        if (sorted.isEmpty()) {
            return "";
        }
        String first = sorted.get(0).name();
        return sorted.size() > 1 ? first + " 외 " + (sorted.size() - 1) : first;
    }
}
