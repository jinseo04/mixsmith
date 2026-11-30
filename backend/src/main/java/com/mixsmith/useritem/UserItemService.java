package com.mixsmith.useritem;

import com.mixsmith.check.CheckDtos.CheckResponse;
import com.mixsmith.check.CheckDtos.ItemRef;
import com.mixsmith.check.CheckService;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.member.MemberRepository;
import com.mixsmith.product.Product;
import com.mixsmith.product.ProductDtos.ProductResponse;
import com.mixsmith.product.ProductService;
import com.mixsmith.product.ProductType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserItemService {

    private final UserItemRepository userItemRepository;
    private final MemberRepository memberRepository;
    private final ProductService productService;
    private final CheckService checkService;

    @Transactional(readOnly = true)
    public List<UserItemResponse> list(Long memberId) {
        return userItemRepository.findByMemberIdOrderByIdDesc(memberId).stream().map(UserItemResponse::from).toList();
    }

    @Transactional
    public UserItemResponse add(Long memberId, AddRequest req) {
        Product product = productService.ensure(req.type(), req.externalId());
        if (userItemRepository.existsByMemberIdAndProductId(memberId, product.getId())) {
            throw new ApiException(ErrorCode.DUPLICATE, "이미 내 목록에 있는 품목입니다.");
        }
        UserItem saved = userItemRepository.save(
                UserItem.create(memberRepository.getReferenceById(memberId), product, req.memo()));
        return UserItemResponse.from(saved);
    }

    @Transactional
    public void delete(Long memberId, Long itemId) {
        UserItem item = userItemRepository.findById(itemId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        // 역할(USER)만 보면 남의 항목도 지울 수 있다 → 소유자까지 확인
        if (!item.isOwnedBy(memberId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "본인 목록의 항목만 삭제할 수 있습니다.");
        }
        userItemRepository.delete(item);
    }

    @Transactional
    public CheckResponse checkAll(Long memberId) {
        List<ItemRef> refs = userItemRepository.findByMemberIdOrderByIdDesc(memberId).stream()
                .map(u -> new ItemRef(u.getProduct().getType(), u.getProduct().getExternalId()))
                .toList();
        if (refs.size() < 2) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "판정하려면 내 목록에 2개 이상 담아 주세요.");
        }
        if (refs.size() > 10) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "한 번에 10개까지 판정할 수 있어요.");
        }
        return checkService.check(refs, memberId);
    }

    public record AddRequest(@NotNull ProductType type, @NotBlank String externalId, @Size(max = 50) String memo) {
    }

    public record UserItemResponse(Long id, ProductResponse product, String memo, LocalDateTime createdAt) {

        static UserItemResponse from(UserItem u) {
            return new UserItemResponse(u.getId(), ProductResponse.from(u.getProduct()), u.getMemo(), u.getCreatedAt());
        }
    }
}
