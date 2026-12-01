package com.mixsmith.member;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MemberStatusTest {

    @Test
    void 새_회원은_활성이고_정지하면_정지_상태가_된다() {
        Member m = Member.create("a@b.com", "hash", "닉", Role.USER, 1999);
        assertThat(m.getStatus()).isEqualTo(MemberStatus.ACTIVE);
        assertThat(m.isSuspended()).isFalse();

        m.changeStatus(MemberStatus.SUSPENDED);
        assertThat(m.isSuspended()).isTrue();

        m.changeStatus(MemberStatus.ACTIVE);
        assertThat(m.isSuspended()).isFalse();
    }

    @Test
    void 프로필_수정은_닉네임과_출생연도를_바꾼다() {
        Member m = Member.create("a@b.com", "hash", "닉", Role.USER);
        m.updateProfile("  새닉  ", 2000);
        assertThat(m.getNickname()).isEqualTo("새닉");
        assertThat(m.getBirthYear()).isEqualTo(2000);
    }

    @Test
    void 가입하면_약관_개인정보_건강정보_동의_시각이_남는다() {
        Member m = Member.create("a@b.com", "hash", "닉", Role.USER);
        assertThat(m.getTermsAgreedAt()).isNotNull();
        assertThat(m.getPrivacyAgreedAt()).isNotNull();
        assertThat(m.getHealthConsentAt()).isNotNull();
    }
}
