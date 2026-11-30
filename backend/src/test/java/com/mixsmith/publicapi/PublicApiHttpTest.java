package com.mixsmith.publicapi;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** 공공 API마다 다른 items 모양을 같은 목록으로 읽는지 */
class PublicApiHttpTest {

    private final ObjectMapper om = new ObjectMapper();

    @Test
    void items_모양이_달라도_행만_꺼냄() throws Exception {
        String[] shapes = {
                "[{\"A\":\"1\"},{\"A\":\"2\"}]",                         // 배열
                "{\"item\":[{\"A\":\"1\"},{\"A\":\"2\"}]}",              // {item: [...]}
                "[{\"item\":{\"A\":\"1\"}},{\"item\":{\"A\":\"2\"}}]",   // [{item: {...}}] (DUR 성분정보)
        };
        for (String s : shapes) {
            var rows = PublicApiHttp.rowsOf(om.readTree(s));
            assertEquals(2, rows.size(), s);
            assertEquals("2", rows.get(1).path("A").asText(), s);
        }
        assertEquals("1", PublicApiHttp.rowsOf(om.readTree("{\"item\":{\"A\":\"1\"}}")).get(0).path("A").asText());
    }
}
