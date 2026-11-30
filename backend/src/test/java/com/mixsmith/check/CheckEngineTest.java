package com.mixsmith.check;

import com.mixsmith.check.CheckDtos.Issue;
import com.mixsmith.check.CheckDtos.IssueType;
import com.mixsmith.check.CheckEngine.Ing;
import com.mixsmith.check.CheckEngine.Item;
import com.mixsmith.check.CheckEngine.KeywordRule;
import com.mixsmith.check.CheckEngine.TabooRule;
import com.mixsmith.product.ProductType;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** 판정 규칙 테스트. 시연 조합: 타이레놀콜드-에스정 + 타이레놀정500 + 술 */
class CheckEngineTest {

    private final Item cold = new Item(ProductType.DRUG, "202106954", "타이레놀콜드-에스정",
            List.of(new Ing("acetaminophen", "아세트아미노펜"), new Ing("chlorpheniramine", "chlorpheniramine")),
            "매일 세 잔 이상 정기적으로 술을 마시는 사람이 이 약을 복용하면 간손상이 유발될 수 있습니다.");
    private final Item tylenol = new Item(ProductType.DRUG, "202106092", "타이레놀정500밀리그람",
            List.of(new Ing("acetaminophen", "아세트아미노펜")), "");
    private final Item beer = new Item(ProductType.FOOD, "kw:1", "술", List.of(), null);
    private final KeywordRule alcohol = new KeywordRule("술", List.of("술", "알코올", "음주"), RiskLevel.DANGER,
            "이 약의 주의사항에 술(음주)이 언급돼 있어요.", "https://nedrug.mfds.go.kr");

    @Test
    void 시연_조합_같은성분과_음식경고() {
        List<Issue> issues = CheckEngine.run(List.of(cold, tylenol, beer), Map.of(), Map.of(), List.of(alcohol));

        assertEquals(2, issues.size());
        assertEquals(IssueType.FOOD_INTERACTION, issues.get(0).issueType()); // DANGER가 먼저 정렬
        assertEquals(IssueType.SAME_INGREDIENT, issues.get(1).issueType());
        assertEquals(List.of("아세트아미노펜"), issues.get(1).ingredients());
        assertEquals(RiskLevel.DANGER, CheckEngine.overall(issues));
    }

    /** 허가정보 성분명이 'Acetaminophen Granules'처럼 제형 단어가 붙어 와도 같은 성분 중복으로 잡아야 한다 */
    @Test
    void 제형_단어가_달라도_같은성분_중복() {
        Item kidsGranules = new Item(ProductType.DRUG, "202005623", "어린이타이레놀산160밀리그램",
                IngredientNormalizer.splitDrugIngredients("Acetaminophen Granules").stream()
                        .map(std -> new Ing(std, "아세트아미노펜")).toList(), "");

        List<Issue> issues = CheckEngine.run(List.of(tylenol, kidsGranules), Map.of(), Map.of(), List.of());

        assertEquals(1, issues.size());
        assertEquals(IssueType.SAME_INGREDIENT, issues.get(0).issueType());
        assertEquals(List.of("아세트아미노펜"), issues.get(0).ingredients());
    }

    @Test
    void 병용금기는_양쪽에서_나와도_한번만() {
        Item a = new Item(ProductType.DRUG, "1", "A정", List.of(new Ing("aspirin", "아스피린")), "");
        Item b = new Item(ProductType.DRUG, "2", "B정", List.of(new Ing("ketorolac", "케토롤락")), "");
        Map<String, List<TabooRule>> taboo = Map.of(
                "1", List.of(new TabooRule("Aspirin", "Ketorolac Tromethamine", "출혈 위험 증가")),
                "2", List.of(new TabooRule("Ketorolac Tromethamine", "Aspirin", "출혈 위험 증가")));

        List<Issue> issues = CheckEngine.run(List.of(a, b), taboo, Map.of(), List.of());

        assertEquals(1, issues.size());
        assertEquals(IssueType.DUR_TABOO, issues.get(0).issueType());
        assertEquals(RiskLevel.DANGER, issues.get(0).level());
    }

    @Test
    void 효능군이_같고_성분이_다르면_주의() {
        Item a = new Item(ProductType.DRUG, "1", "A정", List.of(new Ing("acetaminophen", "아세트아미노펜")), "");
        Item b = new Item(ProductType.DRUG, "2", "B정", List.of(new Ing("ibuprofen", "이부프로펜")), "");
        List<Issue> issues = CheckEngine.run(List.of(a, b), Map.of(),
                Map.of("1", Set.of("해열진통소염제"), "2", Set.of("해열진통소염제")), List.of());

        assertEquals(1, issues.size());
        assertEquals(IssueType.EFFICACY_DUP, issues.get(0).issueType());
    }

    @Test
    void 영양제끼리_같은성분() {
        Item multi = new Item(ProductType.SUPPLEMENT, "s1", "종합비타민",
                List.of(new Ing("비타민D", "비타민D"), new Ing("아연", "아연")), null);
        Item d = new Item(ProductType.SUPPLEMENT, "s2", "아연&비타민D",
                List.of(new Ing("비타민D", "비타민D"), new Ing("아연", "아연")), null);
        List<Issue> issues = CheckEngine.run(List.of(multi, d), Map.of(), Map.of(), List.of());

        assertEquals(1, issues.size());
        assertTrue(issues.get(0).description().contains("함량은 비교하지 않았으니"));
    }

    @Test
    void 문제가_없으면_안전() {
        Item a = new Item(ProductType.DRUG, "1", "A정", List.of(new Ing("acetaminophen", "아세트아미노펜")), "");
        Item s = new Item(ProductType.SUPPLEMENT, "s1", "비타민C", List.of(new Ing("비타민C", "비타민C")), null);
        List<Issue> issues = CheckEngine.run(List.of(a, s), Map.of(), Map.of(), List.of());
        assertEquals(RiskLevel.SAFE, CheckEngine.overall(issues));
    }
}
