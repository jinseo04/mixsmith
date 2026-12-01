package com.mixsmith.useritem;

import com.mixsmith.check.CheckDtos.CheckResponse;
import com.mixsmith.useritem.UserItemService.AddRequest;
import com.mixsmith.useritem.UserItemService.UpdateRequest;
import com.mixsmith.useritem.UserItemService.UserItemResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 내 복용 목록 (USER). 회원 id는 요청 값이 아니라 토큰에서 꺼낸다 → 남의 id로 요청할 수 없다. */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/me/items")
public class UserItemController {

    private final UserItemService service;

    @GetMapping
    public List<UserItemResponse> list(@AuthenticationPrincipal Long memberId) {
        return service.list(memberId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserItemResponse add(@AuthenticationPrincipal Long memberId, @Valid @RequestBody AddRequest req) {
        return service.add(memberId, req);
    }

    /** 용량·복용 시간·메모 수정 (본인 항목만) */
    @PatchMapping("/{id}")
    public UserItemResponse update(@AuthenticationPrincipal Long memberId, @PathVariable Long id,
                                   @Valid @RequestBody UpdateRequest req) {
        return service.update(memberId, id, req);
    }

    /** 내 복용 목록 비우기 (로그인한 본인 것만). 지운 개수를 돌려준다 */
    @DeleteMapping
    public java.util.Map<String, Long> deleteAll(@AuthenticationPrincipal Long memberId) {
        return java.util.Map.of("deleted", service.deleteAll(memberId));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Long memberId, @PathVariable Long id) {
        service.delete(memberId, id);
    }

    @PostMapping("/check")
    public CheckResponse checkAll(@AuthenticationPrincipal Long memberId) {
        return service.checkAll(memberId);
    }
}
