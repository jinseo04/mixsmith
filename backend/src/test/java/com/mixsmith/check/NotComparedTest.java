package com.mixsmith.check;

import com.mixsmith.product.ProductType;
import org.junit.jupiter.api.Test;

import java.util.List;

import static com.mixsmith.product.ProductType.DRUG;
import static com.mixsmith.product.ProductType.FOOD;
import static com.mixsmith.product.ProductType.SUPPLEMENT;
import static org.assertj.core.api.Assertions.assertThat;

/** 비교하지 않는 조합 안내: 판정 규칙이 없는 종류 쌍만 알려 준다 */
class NotComparedTest {

    private static List<String> of(ProductType... types) {
        return CheckEngine.notCompared(List.of(types));
    }

    @Test
    void 약과_영양제를_같이_담으면_비교하지_않았다고_알려_준다() {
        assertThat(of(DRUG, SUPPLEMENT)).containsExactly(CheckEngine.NOT_COMPARED_DRUG_SUPPLEMENT);
    }

    @Test
    void 영양제와_음식을_같이_담으면_비교하지_않았다고_알려_준다() {
        assertThat(of(SUPPLEMENT, FOOD)).containsExactly(CheckEngine.NOT_COMPARED_SUPPLEMENT_FOOD);
    }

    @Test
    void 음식이_둘_이상이면_음식끼리는_비교하지_않았다고_알려_준다() {
        assertThat(of(DRUG, FOOD, FOOD)).containsExactly(CheckEngine.NOT_COMPARED_FOOD_FOOD);
    }

    @Test
    void 세_종류를_다_담으면_해당하는_안내를_모두() {
        assertThat(of(DRUG, SUPPLEMENT, FOOD)).containsExactly(
                CheckEngine.NOT_COMPARED_DRUG_SUPPLEMENT, CheckEngine.NOT_COMPARED_SUPPLEMENT_FOOD);
    }

    @Test
    void 판정하는_조합만_있으면_안내가_없다() {
        assertThat(of(DRUG, DRUG)).isEmpty();
        assertThat(of(SUPPLEMENT, SUPPLEMENT)).isEmpty();
        assertThat(of(DRUG, FOOD)).isEmpty();
    }
}
