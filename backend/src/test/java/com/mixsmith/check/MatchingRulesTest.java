package com.mixsmith.check;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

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

    /** 공공 API에서 실제로 들어온 표기: 제형·가공 단어와 함량 숫자가 붙어도 같은 성분이어야 중복을 잡는다 */
    @Test
    void 약_성분명_정규화_제형_가공_단어_제거() {
        assertEquals("acetaminophen", IngredientNormalizer.normalize("Acetaminophen Granules"));
        assertEquals("acetaminophen", IngredientNormalizer.normalize("Acetaminophen Micronized"));
        assertEquals("acetaminophen", IngredientNormalizer.normalize("Microencapsulated Acetaminophen"));
        assertEquals("aspirin", IngredientNormalizer.normalize("Aspirin Enteric Granules"));
        // lysine은 단독 성분(아미노산)이기도 해서 지우지 않는다
        assertEquals("aspirin lysine", IngredientNormalizer.normalize("Aspirin Lysine for Injection 90%"));
        assertEquals("pancreatin", IngredientNormalizer.normalize("Pancreatin Enteric-Coated Granules"));
        assertEquals("ascorbic acid", IngredientNormalizer.normalize("Ascorbic Acid Coated"));
        assertEquals("ascorbic acid", IngredientNormalizer.normalize("Ascorbic Acid Granules 97%"));
        assertEquals("riboflavin", IngredientNormalizer.normalize("Riboflavin Powder 33.3%"));
        assertEquals("dexibuprofen", IngredientNormalizer.normalize("Dexibuprofen D.C"));
        assertEquals("clopidogrel", IngredientNormalizer.normalize("Clopidogrel Bisulfate"));
        assertEquals("calcium carbonate", IngredientNormalizer.normalize("Precipitated Calcium Carbonate"));
    }

    /** 성분 이름 자체에 들어 있는 단어·숫자는 지우면 안 된다 */
    @Test
    void 약_성분명_정규화_성분_이름은_보존() {
        assertEquals("magnesium oxide", IngredientNormalizer.normalize("Magnesium Oxide"));
        assertEquals("magnesium hydroxide", IngredientNormalizer.normalize("Magnesium Hydroxide"));
        assertEquals("ascorbic acid", IngredientNormalizer.normalize("Ascorbic Acid"));
        assertEquals("cyanocobalamin b12", IngredientNormalizer.normalize("Cyanocobalamin B12"));
        assertEquals("4-aminobenzoic acid", IngredientNormalizer.normalize("4-Aminobenzoic Acid"));
    }

    /** 화면용 한글명도 영문과 같은 기준으로 염·제형 표기를 뗀다 (허가정보 실제 표기) */
    @Test
    void 한글_성분명_정규화() {
        assertEquals("아세트아미노펜", IngredientNormalizer.normalizeKo("[M279100]아세트아미노펜과립"));
        assertEquals("슈도에페드린", IngredientNormalizer.normalizeKo("슈도에페드린염산염"));
        assertEquals("덱스트로메토르판", IngredientNormalizer.normalizeKo("덱스트로메토르판브롬화수소산염"));
        assertEquals("케토롤락", IngredientNormalizer.normalizeKo("케토롤락트로메타민"));
        assertEquals("포도당", IngredientNormalizer.normalizeKo("포도당"));
    }

    /** 허가정보의 영문·한글 성분 목록은 각자 ABC·가나다 순이라 순번으로 짝지으면 틀린다 */
    @Test
    void 한글명_짝짓기_소거법() {
        List<String> std = IngredientNormalizer.splitDrugIngredients(
                "Acetaminophen/Chlorpheniramine Maleate/Dextromethorphan Hydrobromide/Pseudoephedrine Hydrochloride");
        List<String> ko = List.of("아세트아미노펜", "덱스트로메토르판브롬화수소산염", "슈도에페드린염산염", "클로르페니라민말레산염");

        // 셋을 알고 있으면 남은 하나는 소거법으로 짝
        Map<String, String> pairs = KoreanNamePairing.pair(std, ko, Map.of(
                "acetaminophen", "아세트아미노펜", "dextromethorphan", "덱스트로메토르판", "pseudoephedrine", "슈도에페드린"));
        assertEquals("클로르페니라민", pairs.get("chlorpheniramine"));
        assertEquals("슈도에페드린", pairs.get("pseudoephedrine"));

        // 아는 게 없으면 순번으로 짐작하지 않고 비워 둔다 (틀린 한글명을 붙이지 않음)
        assertTrue(KoreanNamePairing.pair(std, ko, Map.of()).isEmpty());
    }

    @Test
    void 한글명_짝짓기_성분이_하나면_바로() {
        assertEquals(Map.of("ketorolac", "케토롤락"),
                KoreanNamePairing.pair(List.of("ketorolac"), List.of("케토롤락트로메타민"), Map.of()));
    }

    /** resources/ingredient-ko.tsv: 화면에 영문 대신 한글 성분명을 보여 주는 사전 */
    @Test
    void 약_성분_한글_사전() {
        assertEquals("클로르페니라민", IngredientKoDictionary.find("chlorpheniramine").orElseThrow());
        assertEquals("케토롤락", IngredientKoDictionary.find("ketorolac").orElseThrow());
        assertEquals("클래리트로마이신", IngredientKoDictionary.find("clarithromycin").orElseThrow());
        // 예전 기준으로 저장된 이름도 찾는다
        assertEquals("아세트아미노펜", IngredientKoDictionary.find("acetaminophen granules").orElseThrow());
        assertTrue(IngredientKoDictionary.find("없는성분").isEmpty());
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
