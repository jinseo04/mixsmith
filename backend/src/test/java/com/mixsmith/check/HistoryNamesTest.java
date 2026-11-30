package com.mixsmith.check;

import com.mixsmith.check.HistoryNames.Named;
import com.mixsmith.product.ProductType;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** 판정 기록 목록 이름: 약 → 영양제 → 음식 순으로 첫 이름 + 외 N */
class HistoryNamesTest {

    @Test
    void 음식을_먼저_담아도_약_이름이_먼저() {
        assertEquals("타이레놀정500밀리그람 외 1", HistoryNames.summary(List.of(
                new Named(ProductType.FOOD, "술"),
                new Named(ProductType.DRUG, "타이레놀정500밀리그람"))));
    }

    @Test
    void 같은_종류는_담은_순서를_유지() {
        assertEquals(List.of("케토라신정", "필로젠정", "종합비타민", "자몽"),
                HistoryNames.ordered(List.of(
                        new Named(ProductType.FOOD, "자몽"),
                        new Named(ProductType.DRUG, "케토라신정"),
                        new Named(ProductType.SUPPLEMENT, "종합비타민"),
                        new Named(ProductType.DRUG, "필로젠정"))).stream().map(Named::name).toList());
        assertEquals("케토라신정", HistoryNames.summary(List.of(new Named(ProductType.DRUG, "케토라신정"))));
    }
}
