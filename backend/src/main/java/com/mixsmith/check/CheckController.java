package com.mixsmith.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.mixsmith.check.CheckDtos.CheckRequest;
import com.mixsmith.check.CheckDtos.CheckResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CheckController {

    private final CheckService checkService;
    private final CheckHistoryService historyService;

    /**
     * 공개. 비회원이면 memberId = null (토큰이 없으면 principal이 'anonymousUser' 문자열이라 Long으로 못 바꿔 null이 된다)
     */
    @PostMapping("/api/check")
    public CheckResponse check(@Valid @RequestBody CheckRequest req, @AuthenticationPrincipal Long memberId) {
        return checkService.check(req.items(), memberId);
    }

    @GetMapping("/api/checks")
    public List<CheckHistoryService.HistorySummary> myHistories(@AuthenticationPrincipal Long memberId) {
        return historyService.list(memberId);
    }

    /** 본인 기록만 (남의 기록 id를 넣으면 403) */
    @GetMapping("/api/checks/{id}")
    public JsonNode historyDetail(@PathVariable Long id, @AuthenticationPrincipal Long memberId) {
        return historyService.detail(id, memberId);
    }

    /** 내 판정 기록 전체 삭제 (로그인한 본인 것만). 지운 개수를 돌려준다 */
    @DeleteMapping("/api/checks")
    public java.util.Map<String, Long> deleteAllHistories(@AuthenticationPrincipal Long memberId) {
        return java.util.Map.of("deleted", historyService.deleteAll(memberId));
    }

    /** 본인 기록만 삭제 (남의 기록 id를 넣으면 403). 성공하면 204 */
    @DeleteMapping("/api/checks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHistory(@PathVariable Long id, @AuthenticationPrincipal Long memberId) {
        historyService.delete(id, memberId);
    }
}
