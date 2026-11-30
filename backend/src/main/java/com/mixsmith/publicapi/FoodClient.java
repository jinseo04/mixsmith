package com.mixsmith.publicapi;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/** 식품영양성분 DB — 음식은 이름과 코드만 쓴다 (성분 비교 대상 아님) */
@Component
@RequiredArgsConstructor
public class FoodClient {

    private static final String API = "식품영양성분 DB";

    private final PublicApiHttp http;

    public List<FoodItem> searchByName(String name) {
        return http.dataGoKr(API, http.props().urls().foodNutrient(),
                        Map.of("FOOD_NM_KR", name, "pageNo", "1", "numOfRows", "20"))
                .items().stream()
                .map(r -> new FoodItem(
                        r.path("FOOD_CD").asText(),
                        r.path("FOOD_NM_KR").asText(),
                        r.path("DB_GRP_NM").asText("")))
                .filter(f -> !f.foodCode().isBlank())
                .toList();
    }

    public record FoodItem(String foodCode, String name, String group) {
    }
}
