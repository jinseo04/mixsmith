package com.mixsmith.keyword;

import com.mixsmith.check.RiskLevel;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.keyword.FoodKeywordDtos.FoodKeywordRequest;
import com.mixsmith.keyword.FoodKeywordDtos.FoodKeywordResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FoodKeywordService {

    private final FoodKeywordRepository repository;

    @Transactional(readOnly = true)
    public List<FoodKeywordResponse> list() {
        return repository.findAll(Sort.by("keyword")).stream().map(FoodKeywordResponse::from).toList();
    }

    @Transactional
    public FoodKeywordResponse create(FoodKeywordRequest req) {
        validateLevel(req.level());
        if (repository.existsByKeyword(req.keyword().trim())) {
            throw new ApiException(ErrorCode.DUPLICATE, "이미 있는 키워드입니다.");
        }
        FoodKeyword saved = repository.save(FoodKeyword.create(
                req.keyword(), req.aliases(), req.level(), req.description(), req.sourceUrl(), req.linkedIngredient()));
        return FoodKeywordResponse.from(saved);
    }

    @Transactional
    public FoodKeywordResponse update(Long id, FoodKeywordRequest req) {
        validateLevel(req.level());
        FoodKeyword k = repository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (!k.getKeyword().equals(req.keyword().trim()) && repository.existsByKeyword(req.keyword().trim())) {
            throw new ApiException(ErrorCode.DUPLICATE, "이미 있는 키워드입니다.");
        }
        k.update(req.keyword(), req.aliases(), req.level(), req.description(), req.sourceUrl(), req.linkedIngredient()); // 변경 감지로 UPDATE
        return FoodKeywordResponse.from(k);
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        repository.deleteById(id);
    }

    private static void validateLevel(RiskLevel level) {
        if (level == RiskLevel.SAFE) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "키워드 등급은 DANGER 또는 CAUTION만 가능합니다.");
        }
    }
}
