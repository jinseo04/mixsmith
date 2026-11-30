package com.mixsmith.product;

import com.mixsmith.check.IngredientNormalizer;
import com.mixsmith.check.NutrientDictionary;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.keyword.FoodKeyword;
import com.mixsmith.keyword.FoodKeywordRepository;
import com.mixsmith.product.ProductDtos.ProductDetailResponse;
import com.mixsmith.product.ProductDtos.ProductResponse;
import com.mixsmith.publicapi.DrugClient;
import com.mixsmith.publicapi.DrugClient.DrugItem;
import com.mixsmith.publicapi.FoodClient;
import com.mixsmith.publicapi.PublicApiException;
import com.mixsmith.publicapi.SupplementClient;
import com.mixsmith.publicapi.SupplementClient.SupplementItem;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 품목 확보: DB에 있으면 DB에서, 없으면 공공 API에서 받아 저장한다.
 * 검색 결과도 저장해 두기 때문에, 판정할 때는 대부분 DB에서 바로 꺼낸다.
 */
@Service
@RequiredArgsConstructor
public class ProductService {

    public static final String KEYWORD_PREFIX = "kw:";

    private final ProductRepository productRepository;
    private final IngredientRepository ingredientRepository;
    private final FoodKeywordRepository foodKeywordRepository;
    private final DrugClient drugClient;
    private final SupplementClient supplementClient;
    private final FoodClient foodClient;

    @Transactional
    public List<ProductResponse> search(ProductType type, String q) {
        String query = q == null ? "" : q.trim();
        if (query.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "검색어를 입력해 주세요.");
        }
        List<Product> products = switch (type) {
            case DRUG -> drugClient.searchByName(query).stream().map(this::upsertDrug).toList();
            case SUPPLEMENT -> supplementClient.searchByName(query).stream().map(this::upsertSupplement).toList();
            case FOOD -> foodClient.searchByName(query).stream()
                    .map(f -> upsertSimple(ProductType.FOOD, f.foodCode(), f.name(), f.group())).toList();
        };
        return products.stream().map(ProductResponse::from).toList();
    }

    @Transactional
    public ProductDetailResponse detail(ProductType type, String externalId) {
        Product p = ensure(type, externalId);
        try {
            ensureInteractionText(p);
        } catch (PublicApiException e) {
            // 주의 문장을 못 받아도 성분 정보는 보여준다 (interactionText = null)
        }
        return ProductDetailResponse.from(p);
    }

    /** 검색창 추천: 이름에 q가 들어간 품목 중 판정에 많이 쓰인 이름 (DB만 조회, 공공 API 안 부름) */
    @Transactional(readOnly = true)
    public List<String> popularNames(ProductType type, String q) {
        String query = q == null ? "" : q.trim();
        if (query.length() < 2) {
            return List.of();
        }
        List<PopularNameRanker.Candidate> candidates = productRepository
                .findTop30ByTypeAndNameContainingAndCheckCountGreaterThanOrderByCheckCountDescNameAsc(type, query, 0)
                .stream().map(p -> new PopularNameRanker.Candidate(p.getName(), p.getCheckCount())).toList();
        return PopularNameRanker.rank(candidates, query, 3);
    }

    /**
     * 판정·내 목록 추가에서 쓴다. 공공 API 실패 시 PublicApiException.
     * noRollbackFor: 판정(CheckService)은 이 예외를 잡고 '일부 확인 불가'로 계속 진행한다.
     * 이게 없으면 바깥 트랜잭션이 롤백 전용으로 표시돼 커밋할 때 UnexpectedRollbackException이 난다.
     */
    @Transactional(noRollbackFor = PublicApiException.class)
    public Product ensure(ProductType type, String externalId) {
        return productRepository.findWithIngredients(type, externalId).orElseGet(() -> fetch(type, externalId));
    }

    /** 약의 e약은요 문장이 아직 없으면 불러와 저장 (null = 아직 안 부름) */
    @Transactional(noRollbackFor = PublicApiException.class)
    public void ensureInteractionText(Product p) {
        if (p.getType() == ProductType.DRUG && p.getInteractionText() == null) {
            p.updateInteractionText(drugClient.interactionText(p.getExternalId()));
        }
    }

    private Product fetch(ProductType type, String externalId) {
        return switch (type) {
            case DRUG -> drugClient.findBySeq(externalId).map(this::upsertDrug)
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "품목 번호 " + externalId + "의 약을 찾지 못했습니다."));
            case SUPPLEMENT -> supplementClient.findByReportNo(externalId).map(this::upsertSupplement)
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "신고번호 " + externalId + "의 영양제를 찾지 못했습니다."));
            case FOOD -> fetchFood(externalId);
        };
    }

    /** 음식: 키워드 빠른 선택(kw:3)이면 키워드로 품목을 만들고, 그 외에는 먼저 검색해야 한다 */
    private Product fetchFood(String externalId) {
        if (externalId.startsWith(KEYWORD_PREFIX)) {
            Long id = parseId(externalId.substring(KEYWORD_PREFIX.length()));
            FoodKeyword k = foodKeywordRepository.findById(id)
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "없는 음식 키워드입니다."));
            return upsertSimple(ProductType.FOOD, externalId, k.getKeyword(), "키워드");
        }
        throw new ApiException(ErrorCode.NOT_FOUND, "음식은 검색해서 선택해 주세요.");
    }

    private Product upsertDrug(DrugItem item) {
        Product p = findOrCreate(ProductType.DRUG, item.itemSeq(), item.name(), item.company());
        List<Ingredient> ingredients = IngredientNormalizer.splitDrugIngredients(item.ingredientsRaw()).stream()
                .map(name -> findOrCreateIngredient(name, IngredientKind.DRUG))
                .toList();
        p.syncIngredients(ingredients);
        return p;
    }

    private Product upsertSupplement(SupplementItem item) {
        Product p = findOrCreate(ProductType.SUPPLEMENT, item.reportNo(), item.name(), item.company());
        List<Ingredient> ingredients = NutrientDictionary.extract(item.standardText()).stream()
                .map(name -> findOrCreateIngredient(name, IngredientKind.NUTRIENT))
                .toList();
        p.syncIngredients(ingredients);
        return p;
    }

    private Product upsertSimple(ProductType type, String externalId, String name, String company) {
        return findOrCreate(type, externalId, name, company);
    }

    private Product findOrCreate(ProductType type, String externalId, String name, String company) {
        return productRepository.findWithIngredients(type, externalId)
                .map(p -> {
                    p.updateInfo(name, company);
                    return p;
                })
                .orElseGet(() -> productRepository.save(Product.create(type, externalId, name, company)));
    }

    private Ingredient findOrCreateIngredient(String stdName, IngredientKind kind) {
        return ingredientRepository.findByStdName(stdName)
                .orElseGet(() -> ingredientRepository.save(Ingredient.create(stdName, kind)));
    }

    private static Long parseId(String s) {
        try {
            return Long.valueOf(s);
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "잘못된 음식 키워드 번호입니다.");
        }
    }
}
