package com.mixsmith.member;

import com.mixsmith.check.CheckHistoryRepository;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.member.MemberDtos.AdminMemberResponse;
import com.mixsmith.member.MemberDtos.ChangePasswordRequest;
import com.mixsmith.member.MemberDtos.SummaryResponse;
import com.mixsmith.member.MemberDtos.UpdateProfileRequest;
import com.mixsmith.useritem.UserItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** 마이페이지(본인)와 관리자 회원 관리. 회원 id는 항상 토큰에서 꺼낸 값을 받는다. */
@Service
@RequiredArgsConstructor
public class MemberService {

    private final MemberRepository memberRepository;
    private final UserItemRepository userItemRepository;
    private final CheckHistoryRepository checkHistoryRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public MemberResponse me(Long memberId) {
        return MemberResponse.from(find(memberId));
    }

    @Transactional
    public MemberResponse updateProfile(Long memberId, UpdateProfileRequest req) {
        Member m = find(memberId);
        m.updateProfile(req.nickname(), req.birthYear()); // 변경 감지로 UPDATE
        return MemberResponse.from(m);
    }

    @Transactional
    public void changePassword(Long memberId, ChangePasswordRequest req) {
        Member m = find(memberId);
        if (!passwordEncoder.matches(req.currentPassword(), m.getPassword())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "현재 비밀번호가 맞지 않아요.");
        }
        if (req.currentPassword().equals(req.newPassword())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "새 비밀번호는 현재 비밀번호와 달라야 해요.");
        }
        m.changePassword(passwordEncoder.encode(req.newPassword()));
    }

    @Transactional(readOnly = true)
    public SummaryResponse summary(Long memberId) {
        Member m = find(memberId);
        return new SummaryResponse(userItemRepository.countByMemberId(memberId),
                checkHistoryRepository.countByMemberId(memberId), m.getCreatedAt());
    }

    /** 건강정보 동의 철회: 저장된 복용 목록과 판정 기록을 지운다 (계정은 남는다) */
    @Transactional
    public void deleteHealthData(Long memberId) {
        userItemRepository.deleteByMemberId(memberId);
        checkHistoryRepository.deleteByMemberId(memberId);
    }

    /** 회원 탈퇴: 비밀번호를 한 번 더 확인하고, 복용 목록·기록과 계정을 지운다 */
    @Transactional
    public void withdraw(Long memberId, String password) {
        Member m = find(memberId);
        if (m.getRole() == Role.ADMIN) {
            throw new ApiException(ErrorCode.FORBIDDEN, "관리자 계정은 탈퇴할 수 없어요.");
        }
        if (!passwordEncoder.matches(password, m.getPassword())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "비밀번호가 맞지 않아요.");
        }
        deleteHealthData(memberId);
        memberRepository.delete(m);
    }

    // ---- 관리자 ----

    @Transactional(readOnly = true)
    public List<AdminMemberResponse> adminList(String q, MemberStatus status) {
        String query = q == null ? "" : q.trim();
        return memberRepository.search(query).stream()
                .filter(m -> status == null || m.getStatus() == status)
                .map(AdminMemberResponse::from)
                .toList();
    }

    @Transactional
    public AdminMemberResponse changeStatus(Long targetId, MemberStatus status) {
        Member m = memberRepository.findById(targetId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (m.getRole() == Role.ADMIN) {
            throw new ApiException(ErrorCode.FORBIDDEN, "관리자 계정은 정지할 수 없어요.");
        }
        m.changeStatus(status);
        return AdminMemberResponse.from(m);
    }

    private Member find(Long memberId) {
        return memberRepository.findById(memberId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }
}
