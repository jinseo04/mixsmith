package com.mixsmith.auth;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PasswordRuleTest {

    private static boolean ok(String pw) {
        return pw.matches(AuthDtos.PASSWORD_REGEX);
    }

    @Test
    void 영문과_숫자를_모두_포함한_8자_이상만_통과한다() {
        assertThat(ok("abcd1234")).isTrue();
        assertThat(ok("admin1234!")).isTrue();
        assertThat(ok("Mixsmith2026")).isTrue();
    }

    @Test
    void 짧거나_영문만_또는_숫자만이면_막는다() {
        assertThat(ok("abc123")).isFalse();      // 6자
        assertThat(ok("abcdefgh")).isFalse();    // 숫자 없음
        assertThat(ok("12345678")).isFalse();    // 영문 없음
        assertThat(ok("가나다라마바사아1")).isFalse(); // 영문 없음
    }

    @Test
    void 너무_긴_비밀번호는_막는다() {
        assertThat(ok("a1" + "x".repeat(63))).isFalse(); // 65자
        assertThat(ok("a1" + "x".repeat(62))).isTrue();  // 64자
    }
}
