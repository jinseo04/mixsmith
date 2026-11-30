package com.mixsmith.useritem;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserItemRepository extends JpaRepository<UserItem, Long> {

    /** product를 같이 가져온다 (목록에서 품목마다 SELECT가 나가는 N+1 방지) */
    @EntityGraph(attributePaths = {"product"})
    List<UserItem> findByMemberIdOrderByIdDesc(Long memberId);

    boolean existsByMemberIdAndProductId(Long memberId, Long productId);
}
