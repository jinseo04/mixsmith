package com.mixsmith.keyword;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodKeywordRepository extends JpaRepository<FoodKeyword, Long> {

    boolean existsByKeyword(String keyword);
}
