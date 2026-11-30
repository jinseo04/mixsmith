package com.mixsmith.product;

import java.util.List;

public final class ProductDtos {

    private ProductDtos() {
    }

    /** 검색 결과·목록용 */
    public record ProductResponse(ProductType type, String externalId, String name, String company,
                                  List<String> ingredients) {

        public static ProductResponse from(Product p) {
            return new ProductResponse(p.getType(), p.getExternalId(), p.getName(), p.getCompany(),
                    p.ingredientList().stream().map(Ingredient::displayName).toList());
        }
    }

    /** 상세: 약이면 e약은요 주의 문장 포함 */
    public record ProductDetailResponse(ProductType type, String externalId, String name, String company,
                                        List<String> ingredients, String interactionText) {

        public static ProductDetailResponse from(Product p) {
            return new ProductDetailResponse(p.getType(), p.getExternalId(), p.getName(), p.getCompany(),
                    p.ingredientList().stream().map(Ingredient::displayName).toList(),
                    p.getInteractionText());
        }
    }
}
