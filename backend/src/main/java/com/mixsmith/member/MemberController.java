package com.mixsmith.member;

import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/members")
public class MemberController {

    private final MemberRepository memberRepository;

    /** 토큰의 회원 id로 내 정보를 조회 (USER) */
    @GetMapping("/me")
    public MemberResponse me(@AuthenticationPrincipal Long memberId) {
        Member m = memberRepository.findById(memberId)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        return MemberResponse.from(m);
    }
}
