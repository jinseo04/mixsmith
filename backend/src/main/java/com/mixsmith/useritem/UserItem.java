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

    public static UserItem create(Member member, Product product, String memo) {
        UserItem u = new UserItem();
        u.member = member;
        u.product = product;
        u.memo = memo;
        return u;
    }

    public boolean isOwnedBy(Long memberId) {
        return member.getId().equals(memberId);
    }
}
