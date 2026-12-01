package com.mixsmith.useritem;

import com.mixsmith.common.BaseEntity;
import com.mixsmith.member.Member;
import com.mixsmith.product.Product;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 내 복용 목록 (회원 전용) */
@Getter
@Entity
@Table(name = "user_item",
        uniqueConstraints = @UniqueConstraint(columnNames = {"member_id", "product_id"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserItem extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id")
    private Member member;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(length = 50)
    private String memo;

    /** 1회 용량. 예: "1정", "2캡슐", "1잔" */
    @Column(length = 30)
    private String dose;

    /** 복용 시간. 예: "아침", "식후", "저녁" (알림 시각이 아니라 메모 성격의 구분) */
    @Column(length = 20)
    private String timing;

    public static UserItem create(Member member, Product product, String memo) {
        return create(member, product, memo, null, null);
    }

    public static UserItem create(Member member, Product product, String memo, String dose, String timing) {
        UserItem u = new UserItem();
        u.member = member;
        u.product = product;
        u.memo = memo;
        u.dose = blankToNull(dose);
        u.timing = blankToNull(timing);
        return u;
    }

    /** 수정 화면에서 용량·복용 시간·메모를 바꾼다 (변경 감지로 UPDATE) */
    public void update(String dose, String timing, String memo) {
        this.dose = blankToNull(dose);
        this.timing = blankToNull(timing);
        this.memo = blankToNull(memo);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    public boolean isOwnedBy(Long memberId) {
        return member.getId().equals(memberId);
    }
}
