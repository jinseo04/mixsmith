package com.mixsmith.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.product.ProductType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CheckHistoryService {

    private final CheckHistoryRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<HistorySummary> list(Long memberId) {
        List<CheckHistory> list = repository.findByMemberIdOrderByIdDesc(memberId);
        // seq: 내 기록 안에서의 순번 (가장 오래된 것이 1). id는 모든 회원이 같이 쓰는 번호라 화면에는 seq를 보여 준다
        return java.util.stream.IntStream.range(0, list.size())
                .mapToObj(i -> {
                    CheckHistory h = list.get(i);
                    JsonNode result = readResult(h);
                    return new HistorySummary(h.getId(), list.size() - i, h.getOverallLevel(), isComplete(h, result),
                            displayNames(h, result), h.getCreatedAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public JsonNode detail(Long id, Long memberId) {
        CheckHistory h = repository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        // 인가 2단계: 로그인했는지(SecurityConfig) + 내 데이터인지(여기)
        if (!h.isOwnedBy(memberId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "본인의 판정 기록만 볼 수 있습니다.");
        }
        try {
            ObjectNode node = (ObjectNode) objectMapper.readTree(h.getResultText());
            node.put("historyId", h.getId());
            node.put("seq", repository.countByMemberIdAndIdLessThanEqual(memberId, h.getId())); // 내 기록 중 몇 번째
            node.put("productNames", displayNames(h, node)); // "타이레놀콜드-에스정 외 1" (약 이름 먼저)
            node.put("createdAt", h.getCreatedAt().toString());
            return node;
        } catch (Exception e) {
            throw new IllegalStateException("저장된 판정 결과를 읽지 못했습니다.", e);
        }
    }

    /**
     * 내 판정 기록 전체 삭제. 지운 개수를 돌려준다.
     * 지울 대상은 주소의 번호가 아니라 로그인 토큰의 회원 번호로만 정하므로 남의 기록은 지울 수 없다
     */
    @Transactional
    public long deleteAll(Long memberId) {
        long count = repository.countByMemberId(memberId);
        repository.deleteByMemberId(memberId);
        return count;
    }

    /** 판정 기록 하나 삭제. 본인 기록만 (남의 기록 id를 넣으면 403, 없는 id는 404) */
    @Transactional
    public void delete(Long id, Long memberId) {
        CheckHistory h = repository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        // 인가 2단계: 로그인했는지(SecurityConfig) + 내 기록인지(여기). 역할만 보면 남의 기록도 지울 수 있다
        if (!h.isOwnedBy(memberId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "본인의 판정 기록만 삭제할 수 있습니다.");
        }
        repository.delete(h);
    }

    /** 저장해 둔 판정 응답(JSON). 읽지 못하면 null */
    private JsonNode readResult(CheckHistory h) {
        try {
            return objectMapper.readTree(h.getResultText());
        } catch (Exception e) {
            return null;
        }
    }

    /** complete 칸이 없던 때 저장된 기록은 저장해 둔 응답 JSON의 complete 값을 쓴다 */
    private static boolean isComplete(CheckHistory h, JsonNode result) {
        if (h.getComplete() != null) {
            return h.getComplete();
        }
        return result == null || result.path("complete").asBoolean(true);
    }

    /**
     * 목록 이름: 저장된 응답의 품목으로 약 → 영양제 → 음식 순서로 다시 만든다.
     * (예전 기록은 담은 순서대로 저장돼 '술 외 1'처럼 나왔으므로 읽을 때 같은 규칙을 적용)
     */
    private static String displayNames(CheckHistory h, JsonNode result) {
        if (result == null || !result.path("products").isArray() || result.path("products").isEmpty()) {
            return h.getProductNames();
        }
        List<HistoryNames.Named> items = new ArrayList<>();
        for (JsonNode p : result.path("products")) {
            try {
                items.add(new HistoryNames.Named(ProductType.valueOf(p.path("type").asText()), p.path("name").asText()));
            } catch (IllegalArgumentException e) {
                return h.getProductNames();
            }
        }
        return HistoryNames.summary(items);
    }

    /** complete=false이고 overallLevel=SAFE면 화면에서 '일부 확인 불가'로 표시한다 */
    public record HistorySummary(Long id, int seq, RiskLevel overallLevel, boolean complete, String productNames,
                                 LocalDateTime createdAt) {
    }
}
