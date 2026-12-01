package com.mixsmith.member;

import com.mixsmith.member.MemberDtos.AdminMemberResponse;
import com.mixsmith.member.MemberDtos.StatusRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 관리자 회원 관리. /api/admin/** 은 SecurityConfig에서 ADMIN만 허용한다. */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/members")
public class AdminMemberController {

    private final MemberService memberService;

    /** GET /api/admin/members?q=이메일·닉네임&status=ACTIVE */
    @GetMapping
    public List<AdminMemberResponse> list(@RequestParam(required = false) String q,
                                          @RequestParam(required = false) MemberStatus status) {
        return memberService.adminList(q, status);
    }

    /** 정지 / 정지 해제 */
    @PatchMapping("/{id}/status")
    public AdminMemberResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return memberService.changeStatus(id, req.status());
    }
}
