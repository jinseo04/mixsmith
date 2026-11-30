package com.mixsmith.check;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 약 성분 영문 → 한글 사전 (화면 표시용).
 * 허가정보 API는 성분을 영문으로만 주므로, 식약처 '의약품 주성분 상세' 전체 데이터로 미리 만든
 * 사전 파일(resources/ingredient-ko.tsv)에서 한글명을 찾는다. 만드는 방법은 IngredientKoDictionaryBuilder 참고.
 * 판정(비교)은 계속 영문 정규화 이름으로 한다. 이 사전은 보여 주는 이름만 바꾼다.
 */
public final class IngredientKoDictionary {

    private static final String FILE = "ingredient-ko.tsv";
    private static final Map<String, String> MAP = load();

    private IngredientKoDictionary() {
    }

    /**
     * 정규화된 영문 성분명(예: "chlorpheniramine") → 한글명(예: "클로르페니라민").
     * 예전 정규화 기준으로 DB에 저장된 이름("acetaminophen granules")도 지금 기준으로 한 번 더 맞춰 찾는다.
     */
    public static Optional<String> find(String stdName) {
        if (stdName == null) {
            return Optional.empty();
        }
        String ko = MAP.get(stdName);
        if (ko == null) {
            ko = MAP.get(IngredientNormalizer.normalize(stdName));
        }
        return Optional.ofNullable(ko);
    }

    public static int size() {
        return MAP.size();
    }

    private static Map<String, String> load() {
        Map<String, String> map = new HashMap<>();
        InputStream in = IngredientKoDictionary.class.getClassLoader().getResourceAsStream(FILE);
        if (in == null) {
            return map; // 파일이 없으면 영문 그대로 보인다
        }
        try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = r.readLine()) != null) {
                if (line.isBlank() || line.startsWith("#")) {
                    continue;
                }
                String[] cols = line.split("\t");
                if (cols.length == 2) {
                    map.put(cols[0], cols[1]);
                }
            }
        } catch (IOException e) {
            throw new IllegalStateException(FILE + "을 읽지 못했습니다.", e);
        }
        return map;
    }
}
