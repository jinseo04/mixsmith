package com.mixsmith.auth;

import com.mixsmith.member.MemberResponse;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 인증 요청·응답 DTO 모음 */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record SignupRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 64, message = "비밀번호는 8~64자입니다.") String password,
            @NotBlank @Size(max = 30) String nickname,
            @AssertTrue(message = "건강정보 수집에 동의해야 가입할 수 있습니다.") boolean healthConsent) {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
    }

    public record TokenResponse(String accessToken, String tokenType, long expiresIn, MemberResponse member) {
    }
}
