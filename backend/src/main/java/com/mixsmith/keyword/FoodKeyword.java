package com.mixsmith.keyword;

import com.mixsmith.check.RiskLevel;
import com.mixsmith.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** 음식 키워드 사전 (관리자가 관리). 다른 테이블과 FK 없이 약의 주의 문장과 대조만 한다. */
@Getter
@Entity
@Table(name = "food_keyword")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FoodKeyword extends BaseEntity {

    @Column(nullable = false, unique = true, length = 30)
    private String keyword;

    /** 쉼표로 구분한 별칭: 알코올,음주,맥주 */
    @Column(length = 300)
    private String aliases;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private RiskLevel level;

    @Column(nullable = false, length = 300)
    private String description;

    @Column(name = "source_url", nullable = false, length = 300)
    private String sourceUrl;

    /** 이 키워드와 연결되는 성분 이름 (관리자 화면의 '연결 성분'). 예: 술 → 알코올. 비워 둘 수 있다 */
    @Column(name = "linked_ingredient", length = 50)
    private String linkedIngredient;

    public static FoodKeyword create(String keyword, String aliases, RiskLevel level, String description, String sourceUrl) {
        return create(keyword, aliases, level, description, sourceUrl, null);
    }

    public static FoodKeyword create(String keyword, String aliases, RiskLevel level, String description,
                                     String sourceUrl, String linkedIngredient) {
        FoodKeyword k = new FoodKeyword();
        k.update(keyword, aliases, level, description, sourceUrl, linkedIngredient);
        return k;
    }

    public void update(String keyword, String aliases, RiskLevel level, String description, String sourceUrl,
                       String linkedIngredient) {
        this.keyword = keyword.trim();
        this.aliases = aliases == null ? "" : aliases.trim();
        this.level = level;
        this.description = description;
        this.sourceUrl = sourceUrl;
        this.linkedIngredient = linkedIngredient == null || linkedIngredient.isBlank() ? null : linkedIngredient.trim();
    }

    /** 대표어 + 별칭 */
    public List<String> terms() {
        List<String> list = new ArrayList<>();
        list.add(keyword);
        if (aliases != null && !aliases.isBlank()) {
            Arrays.stream(aliases.split(",")).map(String::trim).filter(s -> !s.isEmpty()).forEach(list::add);
        }
        return list;
    }
}
