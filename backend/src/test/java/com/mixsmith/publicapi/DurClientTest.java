package com.mixsmith.publicapi;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** DUR 성분 기준 응답의 성분 표기 해석 (공공 API를 부르지 않는 단위 테스트) */
class DurClientTest {

    @Test
    void 단일_성분은_주성분만() {
        assertEquals(List.of("Ketorolac"), DurClient.ingredients("Ketorolac", ""));
    }

    /** 실제 응답 표기: MIX에 함께 들어 있어야 하는 성분이 "[코드]영문명(한글명)"으로 "/"로 이어진다 */
    @Test
    void 복합_성분은_MIX의_영문명까지() {
        assertEquals(List.of("Ergotamine", "Anhydrous Caffeine"),
                DurClient.ingredients("Ergotamine", "[D001266]Anhydrous Caffeine(카페인무수물)"));
        assertEquals(List.of("Rifampicin", "Pyrazinamide", "Isoniazid", "Ethambutol"),
                DurClient.ingredients("Rifampicin",
                        "[D000802]Pyrazinamide(피라진아미드)/[D000265]Isoniazid(이소니아지드)/[D001324]Ethambutol(에탐부톨)"));
        assertEquals(List.of("Atorvastatin", "Amlodipine"),
                DurClient.ingredients("Atorvastatin", "[D000152]Amlodipine (암로디핀)"));
    }
}
