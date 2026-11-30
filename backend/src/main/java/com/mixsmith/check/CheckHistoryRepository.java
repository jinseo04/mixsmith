package com.mixsmith.check;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CheckHistoryRepository extends JpaRepository<CheckHistory, Long> {

    List<CheckHistory> findByMemberIdOrderByIdDesc(Long memberId);

    /** 내 기록 중 이 번호 이하인 것의 개수 = 내 기록 안에서 몇 번째인지 (select count(*) ... where member_id=? and id<=?) */
    long countByMemberIdAndIdLessThanEqual(Long memberId, Long id);
}
