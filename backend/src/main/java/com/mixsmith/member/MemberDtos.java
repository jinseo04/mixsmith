package com.mixsmith.member;

import com.mixsmith.auth.AuthDtos;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** 마이페이지·관리자 회원 관리 요청/응답 모음 */
public final class MemberDtos {

    private MemberDtos() {
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 30) String nickname,
            @Min(value = 1900, message = "출생연도를 확인해 주세요.") @Max(value = 2100, message = "출생연도를 확인해 주세요.")
            Integer birthYear) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MESSAGE) String newPassword) {
    }

    public record WithdrawRequest(@NotBlank String password) {
    }

    /** 마이페이지 위쪽 숫자 (등록 품목 · 판정 기록) */
    public record SummaryResponse(long itemCount, long historyCount, LocalDateTime createdAt) {
    }

    /** 관리자 회원 목록. 회원의 복용 목록·판정 내용은 담지 않는다 (개인정보 보호) */
    public record AdminMemberResponse(Long id, String email, String nickname, String role, MemberStatus status,
                                      LocalDateTime createdAt) {

        public static AdminMemberResponse from(Member m) {
            return new AdminMemberResponse(m.getId(), m.getEmail(), m.getNickname(), m.getRole().name(),
                    m.getStatus(), m.getCreatedAt());
        }
    }

    public record StatusRequest(@NotNull MemberStatus status) {
    }
}
