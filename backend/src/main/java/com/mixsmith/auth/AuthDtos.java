package com.mixsmith.auth;

import com.mixsmith.member.MemberResponse;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 인증 요청·응답 DTO 모음 */
public final class AuthDtos {

    /** 8~64자, 영문과 숫자를 각각 1개 이상 포함 (회원가입·비밀번호 변경 공통) */
    public static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    public static final String PASSWORD_MESSAGE = "비밀번호는 8~64자이고 영문과 숫자를 포함해야 합니다.";

    private AuthDtos() {
    }

    public record SignupRequest(
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE) String password,
            @NotBlank @Size(max = 30) String nickname,
            @Min(value = 1900, message = "출생연도를 확인해 주세요.") @Max(value = 2100, message = "출생연도를 확인해 주세요.")
            Integer birthYear,
            @AssertTrue(message = "서비스 이용약관에 동의해야 가입할 수 있습니다.") boolean termsAgreed,
            @AssertTrue(message = "개인정보 수집·이용에 동의해야 가입할 수 있습니다.") boolean privacyAgreed,
            @AssertTrue(message = "건강정보 수집에 동의해야 가입할 수 있습니다.") boolean healthConsent) {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
    }

    public record TokenResponse(String accessToken, String tokenType, long expiresIn, MemberResponse member) {
    }

    /** 이메일 중복 확인 결과 */
    public record EmailCheckResponse(boolean available) {
    }
}
