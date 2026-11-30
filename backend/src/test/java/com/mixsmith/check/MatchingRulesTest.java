package com.mixsmith.check;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** DB·Spring 없이 도는 단위 테스트: ./gradlew test */
class MatchingRulesTest {

    @Test
    void 약_성분명_정규화_염이름_제거() {
        assertEquals(List.of("acetaminophen", "chlorpheniramine", "dextromethorphan", "pseudoephedrine"),
                IngredientNormalizer.splitDrugIngredients(
                        "Acetaminophen/Chlorpheniramine Maleate/Dextromethorphan Hydrobromide/Pseudoephedrine Hydrochloride"));
        assertEquals("ketorolac", IngredientNormalizer.normalize("Ketorolac Tromethamine"));
        assertEquals("acetaminophen", IngredientNormalizer.normalize("Acetaminophen (as granule)"));
    }

    @Test
    void 영양제_사전_비타민B1과_B12_구분() {
        assertEquals(List.of("비타민B1"), NutrientDictionary.extract("비타민B1 10mg"));
        assertEquals(List.of("비타민B12", "비타민D", "철"),
                NutrientDictionary.extract("2. 비타민 B12 : 표시량의 80~150% 3. 철 : 표시량 4. Vitamin D3"));
    }

    @Test
    void 영양제_사전_고철은_철이_아님() {
        assertFalse(NutrientDictionary.extract("고철 성분 없음").contains("철"));
    }

    @Test
    void 키워드_수술의_술은_제외() {
        assertFalse(KeywordMatcher.contains("수술 전에는 의사와 상의하세요.", "술"));
        assertTrue(KeywordMatcher.contains("매일 세 잔 이상 술을 마시는 사람은", "술"));
    }

    @Test
    void 키워드가_나온_문장만_꺼냄() {
        String text = "이 약은 식후에 복용합니다. 매일 술을 마시는 사람은 의사와 상의하십시오. 어린이 손이 닿지 않게.";
        assertEquals("매일 술을 마시는 사람은 의사와 상의하십시오.", KeywordMatcher.sentenceWith(text, "술").orElseThrow());
    }
}
