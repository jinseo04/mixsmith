package com.mixsmith.product;

import com.mixsmith.check.IngredientKoDictionary;
import com.mixsmith.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "ingredient")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Ingredient extends BaseEntity {

    /** 비교 기준. 약: acetaminophen / 영양제: 비타민D */
    @Column(name = "std_name", nullable = false, unique = true, length = 150)
    private String stdName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private IngredientKind kind;

    @Column(name = "name_ko", length = 100)
    private String nameKo;

    @Column(name = "dur_code", length = 10)
    private String durCode;

    @Column(name = "efficacy_group", length = 50)
    private String efficacyGroup;

    public static Ingredient create(String stdName, IngredientKind kind) {
        Ingredient i = new Ingredient();
        i.stdName = stdName;
        i.kind = kind;
        return i;
    }

    /** DUR 효능군 조회 결과로 한글명·코드·효능군을 채운다 (변경 감지로 자동 UPDATE) */
    public void fillDurInfo(String durCode, String nameKo, String efficacyGroup) {
        if (durCode != null && !durCode.isBlank()) this.durCode = durCode;
        if (nameKo != null && !nameKo.isBlank()) this.nameKo = nameKo;
        if (efficacyGroup != null && !efficacyGroup.isBlank()) this.efficacyGroup = efficacyGroup;
    }

    /** 화면 표시용 이름: 저장된 한글명 → 약 성분 사전(영문→한글) → 영문 순서로 쓴다 */
    public String displayName() {
        if (nameKo != null) {
            return nameKo;
        }
        if (kind == IngredientKind.DRUG) {
            return IngredientKoDictionary.find(stdName).orElse(stdName);
        }
        return stdName;
    }
}
