package com.mixsmith.product;

import com.mixsmith.common.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 품목 ↔ 성분 다대다를 푸는 중간 엔티티.
 * @ManyToMany 대신 직접 둔 이유: 중간 테이블이 코드에 드러나 쿼리를 이해하기 쉽고, 나중에 함량 칸을 추가할 수 있다.
 */
@Getter
@Entity
@Table(name = "product_ingredient",
        uniqueConstraints = @UniqueConstraint(columnNames = {"product_id", "ingredient_id"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProductIngredient extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id")
    private Ingredient ingredient;

    ProductIngredient(Product product, Ingredient ingredient) {
        this.product = product;
        this.ingredient = ingredient;
    }
}
