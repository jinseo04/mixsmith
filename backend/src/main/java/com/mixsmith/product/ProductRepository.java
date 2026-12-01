package com.mixsmith.product;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    /**
     * 품목 + 성분을 쿼리 한 번에 (fetch join).
     * 그냥 조회하면 성분을 꺼낼 때마다 SELECT가 추가로 나가는 N+1 문제가 생긴다.
     */
    @Query("select distinct p from Product p "
            + "left join fetch p.ingredients pi left join fetch pi.ingredient "
            + "where p.type = :type and p.externalId = :externalId")
    Optional<Product> findWithIngredients(@Param("type") ProductType type, @Param("externalId") String externalId);

    /**
     * 이름에 검색어가 들어간 품목 중 판정에 많이 쓰인 순서로 최대 30개 (검색창 추천 후보).
     * 메서드 이름으로 만드는 쿼리: where type = ? and name like %?% and check_count > ? order by check_count desc, name
     * 괄호 속 성분명에만 걸린 것은 PopularNameRanker가 걸러 내므로 후보를 넉넉히 가져온다.
     */
    List<Product> findTop30ByTypeAndNameContainingAndCheckCountGreaterThanOrderByCheckCountDescNameAsc(
            ProductType type, String name, int minCount);

    /** 이미 저장된 품목 중 이름에 검색어가 들어간 것 (공공 API가 느리거나 실패할 때 보여 줄 후보) */
    List<Product> findTop20ByTypeAndNameContainingOrderByCheckCountDescNameAsc(ProductType type, String name);

    /** 이 성분(들)이 들어 있는 저장된 품목. 성분 이름으로 검색할 때 쓴다 */
    @Query("select distinct p from Product p join p.ingredients pi "
            + "where p.type = :type and pi.ingredient.id in :ingredientIds")
    List<Product> findByIngredientIds(@Param("type") ProductType type, @Param("ingredientIds") List<Long> ingredientIds);
}
