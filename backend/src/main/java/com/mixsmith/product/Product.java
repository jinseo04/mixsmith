package com.mixsmith.product;

import com.mixsmith.common.BaseEntity;
import jakarta.persistence.CascadeType;
import org.hibernate.annotations.ColumnDefault;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/** 검색해서 담은 품목의 저장본. 한 번 저장하면 다음부터 공공 API를 다시 부르지 않는다. */
@Getter
@Entity
@Table(name = "product",
        uniqueConstraints = @UniqueConstraint(columnNames = {"type", "external_id"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Product extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private ProductType type;

    /** 약: itemSeq / 영양제: PRDLST_REPORT_NO / 음식: FOOD_CD 또는 kw:{키워드id} */
    @Column(name = "external_id", nullable = false, length = 40)
    private String externalId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 100)
    private String company;

    /** 약만. null = 아직 e약은요를 안 불렀음, "" = 불렀지만 문장 없음 */
    @Column(name = "interaction_text", columnDefinition = "TEXT")
    private String interactionText;

    /** 약만. 허가정보의 전문/일반 구분 ("일반의약품", "전문의약품"). 모르면 null */
    @Column(length = 20)
    private String category;

    /** 약만. 허가정보의 제품 큰 이미지 주소. 없으면 null */
    @Column(name = "image_url", length = 300)
    private String imageUrl;

    /** 약만. e약은요의 효능 문장. null = 아직 안 불렀음, "" = 불렀지만 문장 없음 */
    @Column(name = "efficacy_text", columnDefinition = "TEXT")
    private String efficacyText;

    @Column(name = "fetched_at", nullable = false)
    private LocalDateTime fetchedAt;

    /** 판정에 쓰인 횟수 (모든 사용자 합계). 검색창의 '많이 찾는 이름' 추천 순위에 쓴다 */
    @ColumnDefault("0")
    @Column(name = "check_count", nullable = false)
    private int checkCount;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ProductIngredient> ingredients = new ArrayList<>();

    public static Product create(ProductType type, String externalId, String name, String company) {
        Product p = new Product();
        p.type = type;
        p.externalId = externalId;
        p.name = name;
        p.company = company;
        p.fetchedAt = LocalDateTime.now();
        return p;
    }

    public void updateInfo(String name, String company) {
        this.name = name;
        this.company = company;
        this.fetchedAt = LocalDateTime.now();
    }

    public void increaseCheckCount() {
        this.checkCount++;
    }

    public void updateInteractionText(String text) {
        this.interactionText = text == null ? "" : text;
    }

    public void updateEfficacyText(String text) {
        this.efficacyText = text == null ? "" : text;
    }

    public void updateCategory(String category) {
        this.category = category == null || category.isBlank() ? null : category.trim();
    }

    public void updateImageUrl(String imageUrl) {
        this.imageUrl = imageUrl == null || imageUrl.isBlank() || imageUrl.length() > 300 ? null : imageUrl.trim();
    }

    /**
     * 성분 목록을 새 목록과 같게 맞춘다. 이미 있는 성분은 건드리지 않는다.
     * (전부 지우고 다시 넣으면 Hibernate가 INSERT를 DELETE보다 먼저 실행해 UNIQUE 제약에 걸린다)
     */
    public void syncIngredients(List<Ingredient> target) {
        Set<String> targetNames = target.stream().map(Ingredient::getStdName).collect(Collectors.toSet());
        ingredients.removeIf(pi -> !targetNames.contains(pi.getIngredient().getStdName()));
        Set<String> current = ingredientNames();
        for (Ingredient i : target) {
            if (!current.contains(i.getStdName())) {
                ingredients.add(new ProductIngredient(this, i));
                current.add(i.getStdName());
            }
        }
    }

    public Set<String> ingredientNames() {
        return ingredients.stream().map(pi -> pi.getIngredient().getStdName())
                .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
    }

    public List<Ingredient> ingredientList() {
        return ingredients.stream().map(ProductIngredient::getIngredient).toList();
    }
}
