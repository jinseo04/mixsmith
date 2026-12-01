package com.mixsmith.check;

import com.mixsmith.check.CheckDtos.EvidenceType;
import com.mixsmith.check.CheckDtos.Issue;
import com.mixsmith.check.CheckDtos.IssueType;
import com.mixsmith.product.ProductType;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 판정 규칙만 모은 순수 자바 클래스 (DB·공공 API·Spring 없음 → 단위 테스트가 쉽다).
 * 데이터를 모으는 일은 CheckService가 하고, 여기서는 모인 데이터로 판정만 한다.
 *
 * 판정 4종
 *  DUR_TABOO        약↔약   DUR 병용금기에 성분 쌍이 있음          DANGER   OFFICIAL
 *  SAME_INGREDIENT  약↔약, 영양제↔영양제  같은 표준 성분이 겹침    CAUTION  CALC
 *  EFFICACY_DUP     약↔약   성분은 다르지만 DUR 효능군이 같음      CAUTION  OFFICIAL
 *  FOOD_INTERACTION 약↔음식 약의 주의 문장에 음식 키워드가 나옴    키워드 등급 TEAM
 * 약과 영양제는 서로 비교하지 않는다 (약은 영문 성분명, 영양제는 한글 사전 이름이라 연결 근거가 없음).
 */
public final class CheckEngine {

    public record Ing(String stdName, String displayName) {
    }

    public record Item(ProductType type, String externalId, String name, List<Ing> ingredients, String interactionText) {

        Set<String> names() {
            return ingredients.stream().map(Ing::stdName).collect(Collectors.toCollection(LinkedHashSet::new));
        }

        String display(String stdName) {
            return ingredients.stream().filter(i -> i.stdName().equals(stdName))
                    .map(Ing::displayName).findFirst().orElse(stdName);
        }
    }

    /**
     * DUR 병용금기 성분 쌍 한 줄: ingredients가 모두 든 약 + mixtureIngredients가 모두 든 약 = 금기.
     * 보통 성분 하나씩이고, 복합 규칙(예: 에르고타민+카페인 복합제)만 여러 개다. 첫 번째가 주성분.
     */
    public record TabooRule(List<String> ingredients, List<String> mixtureIngredients, String content) {
    }

    public record KeywordRule(String keyword, List<String> terms, RiskLevel level, String description, String sourceUrl) {
    }

    private CheckEngine() {
    }

    /** 비교하지 않는 조합 안내 문구 (판정 규칙이 없는 종류 쌍) */
    static final String NOT_COMPARED_DRUG_SUPPLEMENT =
            "약 ↔ 영양제는 비교하지 않았어요. 함께 먹는 약이 있다면 약사에게 확인하세요.";
    static final String NOT_COMPARED_SUPPLEMENT_FOOD = "영양제 ↔ 음식은 비교하지 않았어요.";
    static final String NOT_COMPARED_FOOD_FOOD = "음식끼리는 비교하지 않았어요.";

    /**
     * 담은 품목 종류를 보고, 판정 규칙이 없어 비교하지 않은 조합을 알려 준다.
     * 판정하는 조합: 약↔약, 영양제↔영양제, 약↔음식. 나머지(약↔영양제, 영양제↔음식, 음식↔음식)는 규칙·근거 데이터가 없다.
     * 문제를 못 찾은 것과 '비교 자체를 안 한 것'을 구분해서, 비교하지 않은 조합이 '안전'으로 오해되지 않게 한다.
     */
    public static List<String> notCompared(List<ProductType> types) {
        long drugs = types.stream().filter(t -> t == ProductType.DRUG).count();
        long supplements = types.stream().filter(t -> t == ProductType.SUPPLEMENT).count();
        long foods = types.stream().filter(t -> t == ProductType.FOOD).count();
        List<String> out = new ArrayList<>();
        if (drugs > 0 && supplements > 0) {
            out.add(NOT_COMPARED_DRUG_SUPPLEMENT);
        }
        if (supplements > 0 && foods > 0) {
            out.add(NOT_COMPARED_SUPPLEMENT_FOOD);
        }
        if (foods > 1) {
            out.add(NOT_COMPARED_FOOD_FOOD);
        }
        return out;
    }

    /**
     * @param tabooRules     식약처 DUR 병용금기 성분 쌍 전체
     * @param efficacyByDrug 약 externalId → 그 약의 DUR 효능군 이름들
     */
    public static List<Issue> run(List<Item> items,
                                  List<TabooRule> tabooRules,
                                  Map<String, Set<String>> efficacyByDrug,
                                  List<KeywordRule> keywords) {
        List<Item> drugs = items.stream().filter(i -> i.type() == ProductType.DRUG).toList();
        List<Item> supplements = items.stream().filter(i -> i.type() == ProductType.SUPPLEMENT).toList();
        List<Item> foods = items.stream().filter(i -> i.type() == ProductType.FOOD).toList();

        List<Issue> issues = new ArrayList<>();
        durTaboo(drugs, tabooRules, issues);
        sameIngredient(drugs, true, issues);
        sameIngredient(supplements, false, issues);
        efficacyDup(drugs, efficacyByDrug, issues);
        foodInteraction(drugs, foods, keywords, issues);
        issues.sort(Comparator.comparingInt((Issue i) -> i.level().rank()).reversed());
        return issues;
    }

    public static RiskLevel overall(List<Issue> issues) {
        return issues.stream().map(Issue::level).max(Comparator.comparingInt(RiskLevel::rank)).orElse(RiskLevel.SAFE);
    }

    /**
     * 병용금기: 규칙 한 줄마다 "A 성분이 든 약"과 "B 성분이 든 약"이 둘 다 담겼는지 본다.
     * 규칙은 대부분 한 방향(A→B)만 있으므로 모든 약 쌍을 양쪽 순서로 확인한다.
     */
    private static void durTaboo(List<Item> drugs, List<TabooRule> rules, List<Issue> out) {
        if (drugs.size() < 2) {
            return;
        }
        Set<String> seen = new HashSet<>();
        for (TabooRule rule : rules) {
            List<String> ings = normalizeAll(rule.ingredients());
            List<String> mixes = normalizeAll(rule.mixtureIngredients());
            if (ings.isEmpty() || mixes.isEmpty()) {
                continue;
            }
            String ing = ings.get(0);
            String mix = mixes.get(0);
            for (Item a : drugs) {
                if (!a.names().containsAll(ings)) {
                    continue;
                }
                for (Item b : drugs) {
                    if (b == a || !b.names().containsAll(mixes)) {
                        continue;
                    }
                    // A→B, B→A 양쪽에서 같은 쌍이 나오므로 한 번만 기록
                    String key = pairKey(a.externalId(), b.externalId()) + "|" + pairKey(ing, mix);
                    if (!seen.add(key)) {
                        continue;
                    }
                    String content = rule.content() == null ? "" : rule.content().trim();
                    out.add(new Issue(RiskLevel.DANGER, IssueType.DUR_TABOO,
                            List.of(a.name(), b.name()),
                            List.of(a.display(ing), b.display(mix)),
                            "함께 쓰면 안 되는 조합이에요(병용금기)." + (content.isEmpty() ? "" : " " + content),
                            EvidenceType.OFFICIAL, "식약처 DUR 병용금기", content));
                }
            }
        }
    }

    private static void sameIngredient(List<Item> list, boolean isDrug, List<Issue> out) {
        for (int i = 0; i < list.size(); i++) {
            for (int j = i + 1; j < list.size(); j++) {
                Item a = list.get(i);
                Item b = list.get(j);
                Set<String> common = new LinkedHashSet<>(a.names());
                common.retainAll(b.names());
                if (common.isEmpty()) {
                    continue;
                }
                List<String> shown = common.stream().map(a::display).toList();
                String joined = String.join(", ", shown);
                String desc = isDrug
                        ? "두 약에 같은 성분(" + joined + ")이 들어 있어요. 함께 먹으면 같은 성분을 겹쳐 먹게 돼요."
                        : "두 영양제에 같은 성분(" + joined + ")이 들어 있어요. 함량은 비교하지 않았으니 제품 표시량을 확인하세요.";
                String source = isDrug ? "식약처 의약품 제품 허가정보" : "식품안전나라 건강기능식품 기준규격";
                out.add(new Issue(RiskLevel.CAUTION, IssueType.SAME_INGREDIENT, List.of(a.name(), b.name()),
                        shown, desc, EvidenceType.CALC, source, null));
            }
        }
    }

    private static void efficacyDup(List<Item> drugs, Map<String, Set<String>> efficacyByDrug, List<Issue> out) {
        for (int i = 0; i < drugs.size(); i++) {
            for (int j = i + 1; j < drugs.size(); j++) {
                Item a = drugs.get(i);
                Item b = drugs.get(j);
                Set<String> groups = new LinkedHashSet<>(efficacyByDrug.getOrDefault(a.externalId(), Set.of()));
                groups.retainAll(efficacyByDrug.getOrDefault(b.externalId(), Set.of()));
                Set<String> commonIng = new HashSet<>(a.names());
                commonIng.retainAll(b.names());
                // 같은 성분이 있으면 SAME_INGREDIENT로 이미 알렸으므로 생략
                if (groups.isEmpty() || !commonIng.isEmpty()) {
                    continue;
                }
                out.add(new Issue(RiskLevel.CAUTION, IssueType.EFFICACY_DUP, List.of(a.name(), b.name()), List.of(),
                        "두 약이 같은 효능군(" + String.join(", ", groups) + ")에 속해요. 같은 효과를 내는 약을 겹쳐 먹게 될 수 있어요.",
                        EvidenceType.OFFICIAL, "식약처 DUR 효능군 중복주의", null));
            }
        }
    }

    private static void foodInteraction(List<Item> drugs, List<Item> foods, List<KeywordRule> keywords, List<Issue> out) {
        for (Item food : foods) {
            // 음식 이름에 키워드·별칭이 들어 있으면 그 키워드에 해당하는 음식으로 본다 (예: '맥주' → 술)
            List<KeywordRule> matched = keywords.stream()
                    .filter(k -> k.terms().stream().anyMatch(t -> KeywordMatcher.contains(food.name(), t)))
                    .toList();
            for (Item drug : drugs) {
                String text = drug.interactionText();
                if (text == null || text.isBlank()) {
                    continue;
                }
                for (KeywordRule k : matched) {
                    Optional<String> sentence = k.terms().stream()
                            .map(t -> KeywordMatcher.sentenceWith(text, t))
                            .flatMap(Optional::stream)
                            .findFirst();
                    sentence.ifPresent(s -> out.add(new Issue(k.level(), IssueType.FOOD_INTERACTION,
                            List.of(drug.name(), food.name()), List.of(),
                            k.description() + " (참고: 아래 근거 문장을 직접 확인하세요)",
                            EvidenceType.TEAM, "e약은요 주의 문장 · 키워드 근거 " + k.sourceUrl(), s)));
                }
            }
        }
    }

    private static List<String> normalizeAll(List<String> names) {
        return names.stream().map(IngredientNormalizer::normalize).filter(s -> !s.isBlank()).distinct().toList();
    }

    private static String pairKey(String x, String y) {
        return x.compareTo(y) <= 0 ? x + "+" + y : y + "+" + x;
    }
}
