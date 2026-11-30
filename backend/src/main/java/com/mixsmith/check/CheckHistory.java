package com.mixsmith.check;

import com.mixsmith.common.BaseEntity;
import com.mixsmith.member.Member;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 판정 기록 (회원만 저장). 응답 전체를 JSON 문자열로 한 칸에 저장한다. */
@Getter
@Entity
@Table(name = "check_history")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CheckHistory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id")
    private Member member;

    @Enumerated(EnumType.STRING)
    @Column(name = "overall_level", nullable = false, length = 10)
    private RiskLevel overallLevel;

    @Column(name = "product_names", nullable = false, length = 500)
    private String productNames;

    @Column(name = "result_text", nullable = false, columnDefinition = "TEXT")
    private String resultText;

    /**
     * 모든 공공 API를 확인했는지. false이고 문제가 없으면 목록에서도 '안전'이 아니라 '일부 확인 불가'로 보여야 한다.
     * 이 칸을 만들기 전에 저장된 기록은 null → resultText(JSON)에서 읽는다 (CheckHistoryService)
     */
    @Column(name = "complete")
    private Boolean complete;

    public static CheckHistory create(Member member, RiskLevel level, boolean complete, String productNames, String resultText) {
        CheckHistory h = new CheckHistory();
        h.member = member;
        h.overallLevel = level;
        h.complete = complete;
        h.productNames = productNames.length() > 500 ? productNames.substring(0, 500) : productNames;
        h.resultText = resultText;
        return h;
    }

    public boolean isOwnedBy(Long memberId) {
        return member.getId().equals(memberId);
    }
}
