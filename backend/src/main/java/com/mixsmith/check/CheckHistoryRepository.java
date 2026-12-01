package com.mixsmith.check;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CheckHistoryRepository extends JpaRepository<CheckHistory, Long> {

    List<CheckHistory> findByMemberIdOrderByIdDesc(Long memberId);

    /** 내 기록 중 이 번호 이하인 것의 개수 = 내 기록 안에서 몇 번째인지 (select count(*) ... where member_id=? and id<=?) */
    long countByMemberIdAndIdLessThanEqual(Long memberId, Long id);

    long countByMemberId(Long memberId);

    /** 동의 철회·회원 탈퇴 때 내 판정 기록을 모두 지운다 */
    void deleteByMemberId(Long memberId);
}
