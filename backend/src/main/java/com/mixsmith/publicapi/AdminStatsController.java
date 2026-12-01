package com.mixsmith.publicapi;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 관리자 호출 현황. /api/admin/** 은 SecurityConfig에서 ADMIN만 허용한다. */
@RestController
@RequestMapping("/api/admin/stats")
public class AdminStatsController {

    /** 오늘의 판정 요청 수, 공공 API 호출·오류 수, API별 평균 응답과 상태, 시간대별 호출 수 */
    @GetMapping
    public ApiMetrics.Snapshot stats() {
        return ApiMetrics.snapshot();
    }
}
