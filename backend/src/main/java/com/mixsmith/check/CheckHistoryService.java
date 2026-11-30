package com.mixsmith.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CheckHistoryService {

    private final CheckHistoryRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<HistorySummary> list(Long memberId) {
        return repository.findByMemberIdOrderByIdDesc(memberId).stream()
                .map(h -> new HistorySummary(h.getId(), h.getOverallLevel(), h.getProductNames(), h.getCreatedAt()))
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
            node.put("createdAt", h.getCreatedAt().toString());
            return node;
        } catch (Exception e) {
            throw new IllegalStateException("저장된 판정 결과를 읽지 못했습니다.", e);
        }
    }

    public record HistorySummary(Long id, RiskLevel overallLevel, String productNames, LocalDateTime createdAt) {
    }
}
