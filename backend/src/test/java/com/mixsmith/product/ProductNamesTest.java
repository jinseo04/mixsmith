package com.mixsmith.product;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** 제품명 다듬기: 수출명·수출용 표시만 떼고 약 이름과 성분명 괄호는 남긴다 (실제 허가정보 이름으로 확인) */
class ProductNamesTest {

    @Test
    void 수출명_괄호를_뗀다() {
        assertThat(ProductNames.display(
                "케트로주사(케토롤락트로메타민염)(수출명:HUDORAC Inj., NEWHUDORAC Inj.,CBI antigrain Injection, Huons Ketrolac tromethamine Inj.)   "))
                .isEqualTo("케트로주사(케토롤락트로메타민염)");
    }

    @Test
    void 수출명과_수출용_표시를_함께_뗀다() {
        assertThat(ProductNames.display(
                "한국유나이티드염산독소루비신주50밀리그램(수출명:AdrosalforInj.50mg,AdricinforInj.50mg)(수출용)"))
                .isEqualTo("한국유나이티드염산독소루비신주50밀리그램");
    }

    @Test
    void 닫히지_않고_잘린_수출명도_뗀다() {
        assertThat(ProductNames.display("유니스틴주사액0.5mg/ml(시스플라틴)(수출명:Newplatin Inj. 0.5mg/ml, Cytosplat Inj. 0.5mg/ml"))
                .isEqualTo("유니스틴주사액0.5mg/ml(시스플라틴)");
    }

    @Test
    void 전량수출용_표시를_뗀다() {
        assertThat(ProductNames.display("16.8 비타 프로바이오 플러스(16.8 VITA PROBIO+)<전량수출용>"))
                .isEqualTo("16.8 비타 프로바이오 플러스(16.8 VITA PROBIO+)");
    }

    @Test
    void 보통_이름은_그대로_두고_200자를_넘으면_자른다() {
        assertThat(ProductNames.display("타이레놀정500밀리그람(아세트아미노펜)")).isEqualTo("타이레놀정500밀리그람(아세트아미노펜)");
        assertThat(ProductNames.display("가".repeat(250))).hasSize(200);
    }
}
