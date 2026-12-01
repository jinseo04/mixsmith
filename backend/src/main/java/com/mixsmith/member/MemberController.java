package com.mixsmith.member;

import com.mixsmith.member.MemberDtos.ChangePasswordRequest;
import com.mixsmith.member.MemberDtos.SummaryResponse;
import com.mixsmith.member.MemberDtos.UpdateProfileRequest;
import com.mixsmith.member.MemberDtos.WithdrawRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 마이페이지 (USER). 회원 id는 요청 값이 아니라 토큰에서 꺼낸다 → 남의 정보는 건드릴 수 없다. */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/members")
public class MemberController {

    private final MemberService memberService;

    @GetMapping("/me")
    public MemberResponse me(@AuthenticationPrincipal Long memberId) {
        return memberService.me(memberId);
    }

    /** 닉네임·출생연도 수정 */
    @PatchMapping("/me")
    public MemberResponse updateProfile(@AuthenticationPrincipal Long memberId,
                                        @Valid @RequestBody UpdateProfileRequest req) {
        return memberService.updateProfile(memberId, req);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal Long memberId, @Valid @RequestBody ChangePasswordRequest req) {
        memberService.changePassword(memberId, req);
    }

    /** 등록 품목 수 · 판정 기록 수 · 가입일 */
    @GetMapping("/me/summary")
    public SummaryResponse summary(@AuthenticationPrincipal Long memberId) {
        return memberService.summary(memberId);
    }

    /** 건강정보 동의 철회: 복용 목록과 판정 기록 삭제 */
    @DeleteMapping("/me/health-data")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHealthData(@AuthenticationPrincipal Long memberId) {
        memberService.deleteHealthData(memberId);
    }

    /** 회원 탈퇴. DELETE는 본문을 받지 않는 클라이언트가 많아 POST로 둔다 */
    @PostMapping("/me/withdraw")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@AuthenticationPrincipal Long memberId, @Valid @RequestBody WithdrawRequest req) {
        memberService.withdraw(memberId, req.password());
    }
}
