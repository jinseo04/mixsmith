package com.mixsmith.product;

import java.util.List;

public final class ProductDtos {

    private ProductDtos() {
    }

    /** 검색 결과·목록용. category는 약의 "일반의약품"/"전문의약품" (모르면 null) */
    public record ProductResponse(ProductType type, String externalId, String name, String company,
                                  List<String> ingredients, String category, String imageUrl) {

        public static ProductResponse from(Product p) {
            return new ProductResponse(p.getType(), p.getExternalId(), p.getName(), p.getCompany(),
                    p.ingredientList().stream().map(Ingredient::displayName).toList(), p.getCategory(),
                    p.getImageUrl());
        }
    }

    /**
     * 상세: 약이면 e약은요 효능·주의 문장을 포함한다.
     * 병용금기 상대 성분은 DUR 전체 목록을 처음 받을 때 오래 걸려서 따로 부른다 (GET .../taboo).
     */
    public record ProductDetailResponse(ProductType type, String externalId, String name, String company,
                                        List<String> ingredients, String category, String imageUrl, String efficacy,
                                        String interactionText) {

        public static ProductDetailResponse from(Product p) {
            return new ProductDetailResponse(p.getType(), p.getExternalId(), p.getName(), p.getCompany(),
                    p.ingredientList().stream().map(Ingredient::displayName).toList(), p.getCategory(),
                    p.getImageUrl(), p.getEfficacyText(), p.getInteractionText());
        }
    }
}
