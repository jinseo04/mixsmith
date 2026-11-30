package com.mixsmith.check;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CheckHistoryRepository extends JpaRepository<CheckHistory, Long> {

    List<CheckHistory> findByMemberIdOrderByIdDesc(Long memberId);
}
