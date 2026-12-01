package com.mixsmith.check;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.member.Member;
import com.mixsmith.member.Role;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.times;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** 판정 기록 삭제: 인가 2단계 중 '내 기록인지' 확인 (DB 없이 저장소를 가짜로 바꿔 확인) */
class CheckHistoryDeleteTest {

    private final CheckHistoryRepository repository = mock(CheckHistoryRepository.class);
    private final CheckHistoryService service = new CheckHistoryService(repository, new ObjectMapper());

    private static CheckHistory historyOf(long ownerId) {
        Member owner = Member.create("owner@test.com", "encoded", "주인", Role.USER);
        ReflectionTestUtils.setField(owner, "id", ownerId);
        return CheckHistory.create(owner, RiskLevel.SAFE, true, "타이레놀 외 1", "{}");
    }

    @Test
    void 본인_기록은_삭제된다() {
        CheckHistory h = historyOf(1L);
        when(repository.findById(10L)).thenReturn(Optional.of(h));

        service.delete(10L, 1L);

        verify(repository).delete(h);
    }

    @Test
    void 남의_기록은_403이고_지우지_않는다() {
        when(repository.findById(10L)).thenReturn(Optional.of(historyOf(1L)));

        assertThatThrownBy(() -> service.delete(10L, 2L))
                .isInstanceOf(ApiException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.FORBIDDEN);
        verify(repository, never()).delete(any());
    }

    @Test
    void 없는_기록은_404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(99L, 1L))
                .isInstanceOf(ApiException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.NOT_FOUND);
        verify(repository, never()).delete(any());
    }

    @Test
    void 전체_삭제는_로그인한_본인_기록만_지우고_개수를_돌려준다() {
        when(repository.countByMemberId(1L)).thenReturn(3L);

        long deleted = service.deleteAll(1L);

        assertThat(deleted).isEqualTo(3L);
        verify(repository, times(1)).deleteByMemberId(1L);
        verify(repository, times(1)).deleteByMemberId(anyLong()); // 다른 회원 번호로는 부르지 않음
    }
}
