package com.mixsmith.member;

import com.mixsmith.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "member")
@NoArgsConstructor(access = AccessLevel.PROTECTED) // JPA용 기본 생성자, 밖에서는 create()로만 생성
public class Member extends BaseEntity {

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false, length = 100)
    private String password; // BCrypt 해시

    @Column(nullable = false, length = 30)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Role role;

    @Column(name = "health_consent_at", nullable = false)
    private LocalDateTime healthConsentAt;

    /** 서비스 이용약관·개인정보 동의 시각. 이 칸이 생기기 전에 가입한 회원은 null */
    @Column(name = "terms_agreed_at")
    private LocalDateTime termsAgreedAt;

    @Column(name = "privacy_agreed_at")
    private LocalDateTime privacyAgreedAt;

    /** 선택 입력. 연령 금기 확인에 쓰려고 받는다 */
    @Column(name = "birth_year")
    private Integer birthYear;

    /**
     * 기본값을 DB에 같이 지정해 둔다. 이미 회원이 있는 테이블에 칸을 추가해도(ddl-auto: update) 기존 회원은 ACTIVE가 된다.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, columnDefinition = "varchar(10) not null default 'ACTIVE'")
    private MemberStatus status = MemberStatus.ACTIVE;

    public static Member create(String email, String encodedPassword, String nickname, Role role) {
        return create(email, encodedPassword, nickname, role, null);
    }

    public static Member create(String email, String encodedPassword, String nickname, Role role, Integer birthYear) {
        Member m = new Member();
        m.email = email;
        m.password = encodedPassword;
        m.nickname = nickname;
        m.role = role;
        m.birthYear = birthYear;
        LocalDateTime now = LocalDateTime.now();
        m.healthConsentAt = now;
        m.termsAgreedAt = now;
        m.privacyAgreedAt = now;
        return m;
    }

    public void updateProfile(String nickname, Integer birthYear) {
        this.nickname = nickname.trim();
        this.birthYear = birthYear;
    }

    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    public void changeStatus(MemberStatus status) {
        this.status = status;
    }

    public boolean isSuspended() {
        return status == MemberStatus.SUSPENDED;
    }
}
