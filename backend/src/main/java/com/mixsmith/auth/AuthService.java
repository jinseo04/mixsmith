package com.mixsmith.auth;

import com.mixsmith.auth.AuthDtos.LoginRequest;
import com.mixsmith.auth.AuthDtos.SignupRequest;
import com.mixsmith.auth.AuthDtos.TokenResponse;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.member.Member;
import com.mixsmith.member.MemberRepository;
import com.mixsmith.member.MemberResponse;
import com.mixsmith.member.Role;
import com.mixsmith.security.JwtProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;

    @Transactional
    public MemberResponse signup(SignupRequest req) {
        if (memberRepository.existsByEmail(req.email())) {
            throw new ApiException(ErrorCode.DUPLICATE, "이미 가입된 이메일입니다.");
        }
        Member saved = memberRepository.save(
                Member.create(req.email(), passwordEncoder.encode(req.password()), req.nickname(), Role.USER,
                        req.birthYear()));
        return MemberResponse.from(saved);
    }

    /** 가입 화면의 '중복 확인' 버튼용. 공개 API라 가입 여부만 알려 준다 */
    @Transactional(readOnly = true)
    public boolean isEmailAvailable(String email) {
        return !memberRepository.existsByEmail(email.trim());
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest req) {
        // 이메일이 없는지, 비밀번호가 틀렸는지 구분해서 알려주지 않는다 (계정 존재 여부 노출 방지)
        Member m = memberRepository.findByEmail(req.email())
                .filter(found -> passwordEncoder.matches(req.password(), found.getPassword()))
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다."));
        // 비밀번호가 맞은 뒤에만 정지 여부를 알려 준다 (남이 이메일로 정지 여부를 알아내지 못하게)
        if (m.isSuspended()) {
            throw new ApiException(ErrorCode.FORBIDDEN, "정지된 계정이에요. 관리자에게 문의해 주세요.");
        }
        String token = jwtProvider.createToken(m.getId(), m.getRole().name());
        return new TokenResponse(token, "Bearer", jwtProvider.getExpirationSeconds(), MemberResponse.from(m));
    }
}
