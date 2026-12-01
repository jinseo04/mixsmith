package com.mixsmith.auth;

import com.mixsmith.auth.AuthDtos.EmailCheckResponse;
import com.mixsmith.auth.AuthDtos.LoginRequest;
import com.mixsmith.auth.AuthDtos.SignupRequest;
import com.mixsmith.auth.AuthDtos.TokenResponse;
import com.mixsmith.member.MemberResponse;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public MemberResponse signup(@Valid @RequestBody SignupRequest req) {
        return authService.signup(req);
    }

    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    /** GET /api/auth/check-email?email=a@b.com (공개) → { available: true } */
    @GetMapping("/check-email")
    public EmailCheckResponse checkEmail(@RequestParam String email) {
        if (email.isBlank() || !email.contains("@")) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "이메일 형식을 확인해 주세요.");
        }
        return new EmailCheckResponse(authService.isEmailAvailable(email));
    }
}
