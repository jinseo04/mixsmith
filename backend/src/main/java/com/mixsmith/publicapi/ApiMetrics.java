package com.mixsmith.publicapi;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * 관리자 '호출 현황'용 집계. 오늘 하루치를 메모리에만 센다 (서버를 재시작하면 0부터, 날짜가 바뀌면 새로 시작).
 * DB에 남기지 않는 이유: 과제 범위에서는 오늘의 흐름만 보여 주면 충분하고, 호출마다 INSERT가 나가지 않게 하려고.
 * 빈(Bean)이 아니라 정적 메서드로 둔 이유: PublicApiHttp 생성자를 바꾸지 않고 어디서든 한 줄로 기록하려고.
 */
public final class ApiMetrics {

    /** 평균 응답이 이 값(ms) 이상이면 '지연' */
    static final long SLOW_MS = 3000;

    private static LocalDate day = LocalDate.now();
    private static int checkRequests;
    private static final Map<String, long[]> BY_API = new TreeMap<>(); // [호출, 오류, 응답시간 합(ms)]
    private static final long[][] HOURLY = new long[24][2];            // [호출, 오류]

    private ApiMetrics() {
    }

    /** 공공 API를 한 번 부른 결과를 기록한다 */
    public static synchronized void record(String api, long elapsedMs, boolean ok) {
        rollOver();
        long[] s = BY_API.computeIfAbsent(api, k -> new long[3]);
        s[0]++;
        s[2] += elapsedMs;
        int hour = LocalDateTime.now().getHour();
        HOURLY[hour][0]++;
        if (!ok) {
            s[1]++;
            HOURLY[hour][1]++;
        }
    }

    /** POST /api/check 요청 1건 */
    public static synchronized void checkRequested() {
        rollOver();
        checkRequests++;
    }

    public static synchronized Snapshot snapshot() {
        rollOver();
        List<ApiStat> apis = new ArrayList<>();
        long calls = 0;
        long errors = 0;
        for (Map.Entry<String, long[]> e : BY_API.entrySet()) {
            long[] s = e.getValue();
            calls += s[0];
            errors += s[1];
            apis.add(new ApiStat(e.getKey(), s[0], s[1], s[0] == 0 ? 0 : s[2] / s[0], status(s[0], s[1], s[2])));
        }
        List<HourStat> hours = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
            hours.add(new HourStat(h, HOURLY[h][0], HOURLY[h][1]));
        }
        return new Snapshot(day.toString(), checkRequests, calls, errors, apis, hours);
    }

    /** 호출이 없으면 '대기', 절반 이상 실패하면 '오류', 평균이 느리면 '지연', 아니면 '정상' */
    static String status(long calls, long errors, long totalMs) {
        if (calls == 0) {
            return "대기";
        }
        if (errors * 2 >= calls) {
            return "오류";
        }
        if (totalMs / calls >= SLOW_MS) {
            return "지연";
        }
        return "정상";
    }

    /** 테스트에서 값을 비우는 용도 */
    static synchronized void reset() {
        day = LocalDate.now();
        checkRequests = 0;
        BY_API.clear();
        for (long[] h : HOURLY) {
            h[0] = 0;
            h[1] = 0;
        }
    }

    private static void rollOver() {
        if (!day.equals(LocalDate.now())) {
            reset();
        }
    }

    public record ApiStat(String api, long calls, long errors, long avgMs, String status) {
    }

    public record HourStat(int hour, long calls, long errors) {
    }

    public record Snapshot(String date, int checkRequests, long apiCalls, long apiErrors, List<ApiStat> byApi,
                           List<HourStat> hourly) {
    }
}
