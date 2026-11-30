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

    public static FoodKeyword create(String keyword, String aliases, RiskLevel level, String description, String sourceUrl) {
        FoodKeyword k = new FoodKeyword();
        k.update(keyword, aliases, level, description, sourceUrl);
        return k;
    }

    public void update(String keyword, String aliases, RiskLevel level, String description, String sourceUrl) {
        this.keyword = keyword.trim();
        this.aliases = aliases == null ? "" : aliases.trim();
        this.level = level;
        this.description = description;
        this.sourceUrl = sourceUrl;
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
