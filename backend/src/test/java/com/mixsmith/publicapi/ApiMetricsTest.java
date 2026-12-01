package com.mixsmith.publicapi;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ApiMetricsTest {

    @BeforeEach
    void clear() {
        ApiMetrics.reset();
    }

    @Test
    void 호출과_오류와_평균_응답을_API별로_센다() {
        ApiMetrics.record("DUR 병용금기", 1000, true);
        ApiMetrics.record("DUR 병용금기", 3000, true);
        ApiMetrics.record("e약은요", 200, false);
        ApiMetrics.checkRequested();
        ApiMetrics.checkRequested();

        ApiMetrics.Snapshot s = ApiMetrics.snapshot();
        assertThat(s.checkRequests()).isEqualTo(2);
        assertThat(s.apiCalls()).isEqualTo(3);
        assertThat(s.apiErrors()).isEqualTo(1);
        ApiMetrics.ApiStat dur = s.byApi().stream().filter(a -> a.api().equals("DUR 병용금기")).findFirst().orElseThrow();
        assertThat(dur.calls()).isEqualTo(2);
        assertThat(dur.avgMs()).isEqualTo(2000);
        assertThat(s.hourly()).hasSize(24);
        assertThat(s.hourly().stream().mapToLong(ApiMetrics.HourStat::calls).sum()).isEqualTo(3);
    }

    @Test
    void 상태는_호출이_없으면_대기_절반_이상_실패하면_오류_느리면_지연() {
        assertThat(ApiMetrics.status(0, 0, 0)).isEqualTo("대기");
        assertThat(ApiMetrics.status(4, 2, 400)).isEqualTo("오류");
        assertThat(ApiMetrics.status(2, 0, 6000)).isEqualTo("지연");
        assertThat(ApiMetrics.status(10, 1, 5000)).isEqualTo("정상");
    }
}
