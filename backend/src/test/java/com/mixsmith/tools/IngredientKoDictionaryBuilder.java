package com.mixsmith.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mixsmith.check.IngredientNormalizer;
import com.mixsmith.check.KoreanNamePairing;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;

/**
 * 약 성분 영문 → 한글 사전(resources/ingredient-ko.tsv) 생성기. 평소 테스트에서는 실행되지 않는다.
 *
 * 1) 식약처 '의약품 제품 주성분 상세'(DrugPrdtPrmsnInfoService08/getDrugPrdtMcpnDtlInq08) 전체를
 *    500줄씩 JSON으로 받아 한 폴더에 둔다 (p1.json, p2.json ...).
 * 2) MCPN_DIR=그폴더 ./gradlew test --tests com.mixsmith.tools.IngredientKoDictionaryBuilder
 *
 * 데이터는 제품마다 영문 성분 목록(MAIN_INGR_ENG, ABC 순)과 한글 성분(MTRAL_NM, 코드 순)을 따로 준다.
 * 순서가 달라 순번으로 짝지을 수 없으므로 KoreanNamePairing 규칙으로 확실한 짝만 모은다.
 *  - 성분 하나짜리 제품으로 짝을 확정 → 그 짝으로 다른 제품에서 소거법 → 새 짝이 없을 때까지 반복
 *  - 같은 영문에 한글이 여러 개 나오면 가장 많이 나온 것을 쓴다
 */
@EnabledIfEnvironmentVariable(named = "MCPN_DIR", matches = ".+")
class IngredientKoDictionaryBuilder {

    private record ProductIngredients(List<String> stds, List<String> kos) {
    }

    @Test
    void build() throws IOException {
        Path dir = Path.of(System.getenv("MCPN_DIR"));
        List<ProductIngredients> products = read(dir);

        Map<String, String> known = new HashMap<>();
        for (int round = 0; round < 20; round++) {
            int before = known.size();
            for (ProductIngredients p : products) {
                KoreanNamePairing.pair(p.stds(), p.kos(), known).forEach(known::putIfAbsent);
            }
            if (known.size() == before) {
                break;
            }
        }

        // 마지막으로 모든 제품에서 다시 짝지어 표를 세고, 가장 많이 나온 한글명을 고른다
        Map<String, Map<String, Integer>> votes = new HashMap<>();
        for (ProductIngredients p : products) {
            KoreanNamePairing.pair(p.stds(), p.kos(), known)
                    .forEach((std, ko) -> votes.computeIfAbsent(std, k -> new HashMap<>()).merge(ko, 1, Integer::sum));
        }
        Map<String, String> dict = new TreeMap<>();
        votes.forEach((std, m) -> dict.put(std, m.entrySet().stream()
                .max(Map.Entry.<String, Integer>comparingByValue().thenComparing(Map.Entry.comparingByKey()))
                .orElseThrow().getKey()));

        List<String> lines = new ArrayList<>();
        lines.add("# 약 성분 영문(정규화) -> 한글. IngredientKoDictionaryBuilder로 생성 (식약처 의약품 주성분 상세 "
                + products.size() + "개 제품 기준)");
        dict.forEach((std, ko) -> lines.add(std + "\t" + ko));
        Path out = Path.of("src/main/resources/ingredient-ko.tsv");
        Files.write(out, lines, StandardCharsets.UTF_8);
        System.out.println("사전 " + dict.size() + "개 → " + out.toAbsolutePath());
    }

    /** 제품(ITEM_SEQ)별로 영문 목록과 한글 목록을 모은다 */
    private static List<ProductIngredients> read(Path dir) throws IOException {
        ObjectMapper om = new ObjectMapper();
        Map<String, String> eng = new LinkedHashMap<>();
        Map<String, LinkedHashSet<String>> ko = new LinkedHashMap<>();
        try (Stream<Path> files = Files.list(dir)) {
            for (Path f : files.filter(p -> p.getFileName().toString().endsWith(".json")).sorted().toList()) {
                for (JsonNode row : om.readTree(f.toFile()).path("body").path("items")) {
                    JsonNode r = row.has("item") ? row.get("item") : row;
                    String seq = r.path("ITEM_SEQ").asText();
                    String e = r.path("MAIN_INGR_ENG").asText("");
                    String k = r.path("MTRAL_NM").asText("");
                    if (seq.isBlank() || e.isBlank() || e.equals("null") || k.isBlank()) {
                        continue;
                    }
                    eng.put(seq, e);
                    ko.computeIfAbsent(seq, s -> new LinkedHashSet<>()).add(k);
                }
            }
        }
        List<ProductIngredients> list = new ArrayList<>();
        eng.forEach((seq, e) -> list.add(new ProductIngredients(
                IngredientNormalizer.splitDrugIngredients(e), List.copyOf(ko.get(seq)))));
        return list;
    }
}
