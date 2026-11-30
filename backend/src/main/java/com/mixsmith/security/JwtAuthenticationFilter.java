package com.mixsmith.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * 요청마다 한 번 실행: Authorization: Bearer <토큰> 을 검증해서 SecurityContext에 회원 정보를 넣는다.
 * 토큰이 없거나 틀려도 여기서 막지 않는다. 막는 건 SecurityConfig의 권한 규칙이 한다.
 * (그래서 /api/check 처럼 비회원도 되는 API는 토큰이 없어도 통과)
 */
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            jwtProvider.parse(header.substring(7)).ifPresent(info -> {
                var auth = new UsernamePasswordAuthenticationToken(
                        info.memberId(), // 컨트롤러에서 @AuthenticationPrincipal Long memberId 로 받는다
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + info.role())));
                SecurityContextHolder.getContext().setAuthentication(auth);
            });
        }
        chain.doFilter(request, response);
    }
}
