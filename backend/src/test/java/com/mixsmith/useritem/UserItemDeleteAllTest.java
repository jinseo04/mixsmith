package com.mixsmith.useritem;

import com.mixsmith.check.CheckService;
import com.mixsmith.member.MemberRepository;
import com.mixsmith.product.ProductService;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** 내 복용 목록 비우기: 로그인한 본인 목록만 지운다 (DB 없이 저장소를 가짜로 바꿔 확인) */
class UserItemDeleteAllTest {

    private final UserItemRepository repository = mock(UserItemRepository.class);
    private final UserItemService service = new UserItemService(repository, mock(MemberRepository.class),
            mock(ProductService.class), mock(CheckService.class));

    @Test
    void 목록_비우기는_본인_목록만_지우고_개수를_돌려준다() {
        when(repository.countByMemberId(7L)).thenReturn(4L);

        long deleted = service.deleteAll(7L);

        assertThat(deleted).isEqualTo(4L);
        verify(repository, times(1)).deleteByMemberId(7L);
        verify(repository, times(1)).deleteByMemberId(anyLong()); // 다른 회원 번호로는 부르지 않음
    }
}
