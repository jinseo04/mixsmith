package com.mixsmith.check;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * 영양제 성분 사전. 기준규격(STDR_STND) 문장을 파싱하지 않고, 사전에 있는 이름이 나오는지만 본다.
 * (검증 스크립트 check-supplement.mjs 와 같은 규칙)
 * - 비타민B1은 (?!\d)로 비타민B12와 구분
 * - 철·구리는 앞에 한글이 붙은 단어('고철' 등)를 제외
 * 한계: 사전에 없는 성분(콜라겐 등)은 찾지 못한다.
 */
public final class NutrientDictionary {

    private static final List<Map.Entry<String, List<Pattern>>> DICT = List.of(
            entry("비타민A", "비타민a", "베타카로틴"),
            entry("비타민B1", "비타민b1(?!\\d)", "티아민"),
            entry("비타민B2", "비타민b2", "리보플라빈"),
            entry("비타민B6", "비타민b6", "피리독신"),
            entry("비타민B12", "비타민b12", "시아노코발라민"),
            entry("비타민C", "비타민c"),
            entry("비타민D", "비타민d"),
            entry("비타민E", "비타민e"),
            entry("비타민K", "비타민k"),
            entry("나이아신", "나이아신", "니코틴산"),
            entry("엽산", "엽산"),
            entry("비오틴", "비오틴"),
            entry("판토텐산", "판토텐산"),
            entry("칼슘", "칼슘"),
            entry("마그네슘", "마그네슘"),
            entry("철", "(?<![가-힣])철"),
            entry("아연", "아연"),
            entry("셀레늄", "셀레늄", "셀렌"),
            entry("구리", "(?<![가-힣])구리"),
            entry("망간", "망간"),
            entry("요오드", "요오드"),
            entry("크롬", "크롬"),
            entry("몰리브덴", "몰리브덴"),
            entry("칼륨", "칼륨"),
            entry("오메가3", "(?<![a-z])epa(?![a-z])", "(?<![a-z])dha(?![a-z])", "오메가3"),
            entry("루테인", "루테인"),
            entry("프로바이오틱스", "프로바이오틱스", "유산균"),
            entry("홍삼", "진세노사이드", "홍삼"),
            entry("밀크씨슬", "실리마린", "밀크씨슬"),
            entry("코엔자임Q10", "코엔자임q10"),
            entry("글루코사민", "글루코사민"));

    private NutrientDictionary() {
    }

    public static List<String> extract(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        // 공백은 이름 안에서만 지운다 ('비타민B1 10mg'의 공백까지 지우면 'b110mg'이 돼서 B1을 못 찾음)
        String t = text.toLowerCase()
                .replace("vitamin", "비타민")
                .replaceAll("비타민\\s+", "비타민")
                .replaceAll("오메가\\s*-?\\s*3", "오메가3")
                .replaceAll("코엔자임\\s+q10", "코엔자임q10");
        return DICT.stream()
                .filter(e -> e.getValue().stream().anyMatch(p -> p.matcher(t).find()))
                .map(Map.Entry::getKey)
                .toList();
    }

    private static Map.Entry<String, List<Pattern>> entry(String name, String... patterns) {
        return Map.entry(name, java.util.Arrays.stream(patterns).map(Pattern::compile).toList());
    }
}
