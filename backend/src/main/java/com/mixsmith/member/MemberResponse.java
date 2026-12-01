package com.mixsmith.member;

import java.time.LocalDateTime;

/** 응답에는 엔티티를 그대로 내보내지 않는다 (비밀번호 해시 노출 방지) */
public record MemberResponse(Long id, String email, String nickname, String role, Integer birthYear,
                             LocalDateTime createdAt) {

    public static MemberResponse from(Member m) {
        return new MemberResponse(m.getId(), m.getEmail(), m.getNickname(), m.getRole().name(),
                m.getBirthYear(), m.getCreatedAt());
    }
}
