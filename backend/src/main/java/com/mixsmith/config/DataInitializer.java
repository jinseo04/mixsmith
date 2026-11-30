package com.mixsmith.config;

import com.mixsmith.check.RiskLevel;
import com.mixsmith.keyword.FoodKeyword;
import com.mixsmith.keyword.FoodKeywordRepository;
import com.mixsmith.member.Member;
import com.mixsmith.member.MemberRepository;
import com.mixsmith.member.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 서버 시작 시 1회: 관리자 계정과 음식 키워드 초기 데이터.
 * 비밀번호를 BCrypt로 저장해야 해서 data.sql 대신 코드로 넣는다.
 * 키워드 등급·별칭은 팀 합의 전 임시값이다. 출처는 각 약의 e약은요 문장(식약처)이 1차 근거.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final String SOURCE = "https://nedrug.mfds.go.kr";

    private final MemberRepository memberRepository;
    private final FoodKeywordRepository foodKeywordRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        if (!memberRepository.existsByEmail(adminEmail)) {
            memberRepository.save(Member.create(adminEmail, passwordEncoder.encode(adminPassword), "관리자", Role.ADMIN));
            log.info("관리자 계정 생성: {}", adminEmail);
        }
        if (foodKeywordRepository.count() == 0) {
            foodKeywordRepository.save(FoodKeyword.create("술", "알코올,음주,맥주,소주,와인,막걸리",
                    RiskLevel.DANGER, "이 약의 주의사항에 술(음주)이 언급돼 있어요.", SOURCE));
            foodKeywordRepository.save(FoodKeyword.create("자몽", "자몽주스",
                    RiskLevel.CAUTION, "이 약의 주의사항에 자몽이 언급돼 있어요.", SOURCE));
            foodKeywordRepository.save(FoodKeyword.create("우유", "유제품,치즈,요구르트",
                    RiskLevel.CAUTION, "이 약의 주의사항에 우유·유제품이 언급돼 있어요.", SOURCE));
            foodKeywordRepository.save(FoodKeyword.create("카페인", "커피,녹차,홍차,에너지음료,콜라",
                    RiskLevel.CAUTION, "이 약의 주의사항에 카페인이 언급돼 있어요.", SOURCE));
            log.info("음식 키워드 초기 데이터 4건 입력");
        }
    }
}
