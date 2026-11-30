package com.mixsmith.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;

/**
 * JWT 발급과 검증.
 * 토큰 = 헤더.페이로드.서명 — 페이로드에 회원 id(sub)와 역할(role)을 넣고, 서버만 아는 비밀키로 HMAC-SHA256 서명한다.
 * 페이로드는 암호화가 아니라 Base64 인코딩이라 누구나 읽을 수 있으므로 비밀번호 같은 정보는 넣지 않는다.
 */
@Component
public class JwtProvider {

    private final SecretKey key;
    @Getter
    private final long expirationSeconds;

    public JwtProvider(@Value("${jwt.secret}") String secret,
                       @Value("${jwt.expiration-seconds}") long expirationSeconds) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)); // 32바이트 이상 필요
        this.expirationSeconds = expirationSeconds;
    }

    public String createToken(Long memberId, String role) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(memberId))
                .claim("role", role)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationSeconds * 1000))
                .signWith(key)
                .compact();
    }

    /** 서명이 맞고 만료되지 않았으면 회원 정보, 아니면 빈 값 */
    public Optional<AuthInfo> parse(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return Optional.of(new AuthInfo(Long.valueOf(claims.getSubject()), claims.get("role", String.class)));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public record AuthInfo(Long memberId, String role) {
    }
}
