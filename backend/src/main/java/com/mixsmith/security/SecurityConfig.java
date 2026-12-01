package com.mixsmith.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.common.ErrorResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.util.List;

@Configuration
public class SecurityConfig {

    @Value("${app.cors.enabled}")
    private boolean corsEnabled;

    @Value("${app.cors.allowed-origin}")
    private String allowedOrigin;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtProvider jwtProvider, ObjectMapper om) throws Exception {
        http
                .csrf(csrf -> csrf.disable())                 // 쿠키·세션을 안 쓰는 토큰 방식이라 CSRF 대상이 아님
                .httpBasic(b -> b.disable())
                .formLogin(f -> f.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // 서버에 로그인 상태 저장 안 함
                .authorizeHttpRequests(auth -> auth
                        // 공개: 비회원도 검색과 판정은 가능
                        .requestMatchers(HttpMethod.POST, "/api/auth/signup", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/products/**", "/api/food-keywords", "/api/auth/check-email").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/check").permitAll()
                        .requestMatchers("/error").permitAll()
                        // 역할 확인: 관리자만
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        // 나머지는 로그인한 회원 (본인 데이터인지는 서비스에서 한 번 더 확인)
                        .anyRequest().authenticated())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> writeError(res, om, ErrorCode.UNAUTHORIZED))
                        .accessDeniedHandler((req, res, ex) -> writeError(res, om, ErrorCode.FORBIDDEN)))
                .addFilterBefore(new JwtAuthenticationFilter(jwtProvider), UsernamePasswordAuthenticationFilter.class);

        // 포트가 달라(5173 → 8080) 출처가 다르므로 CORS 허용이 필요하다.
        // Security에서 켜야 브라우저의 프리플라이트(OPTIONS) 요청이 인증 검사 전에 처리된다.
        // app.cors.enabled=false 로 실행하면 OPTIONS가 401로 막혀 브라우저에 CORS 에러가 난다 (발표 재현용).
        if (corsEnabled) {
            http.cors(Customizer.withDefaults());
        } else {
            http.cors(c -> c.disable());
        }
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(allowedOrigin));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setMaxAge(3600L); // 프리플라이트 결과를 브라우저가 1시간 기억
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(); // 솔트를 자동으로 붙여 같은 비밀번호도 매번 다른 해시
    }

    private static void writeError(HttpServletResponse res, ObjectMapper om, ErrorCode code) throws IOException {
        res.setStatus(code.getStatus().value());
        res.setContentType("application/json;charset=UTF-8");
        om.writeValue(res.getWriter(), ErrorResponse.of(code));
    }
}
