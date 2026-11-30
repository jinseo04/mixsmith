package com.mixsmith.publicapi;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** application.yml 의 public-api.* 값 */
@ConfigurationProperties(prefix = "public-api")
public record PublicApiProperties(
        String dataGoKrKey,
        String foodsafetyKey,
        String foodsafetyServiceId,
        Urls urls) {

    public record Urls(
            String drugPermit,
            String easyDrug,
            String durTaboo,
            String durEfficacy,
            String foodNutrient,
            String foodsafety) {
    }
}
