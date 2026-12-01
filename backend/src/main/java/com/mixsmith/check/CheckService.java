package com.mixsmith.check;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mixsmith.check.CheckDtos.CheckResponse;
import com.mixsmith.check.CheckDtos.Issue;
import com.mixsmith.check.CheckDtos.ItemRef;
import com.mixsmith.check.CheckDtos.ProductResult;
import com.mixsmith.check.CheckDtos.Warning;
import com.mixsmith.check.CheckEngine.Ing;
import com.mixsmith.check.CheckEngine.Item;
import com.mixsmith.check.CheckEngine.KeywordRule;
import com.mixsmith.check.CheckEngine.TabooRule;
import com.mixsmith.common.ApiException;
import com.mixsmith.common.ErrorCode;
import com.mixsmith.keyword.FoodKeywordRepository;
import com.mixsmith.member.MemberRepository;
import com.mixsmith.product.Ingredient;
import com.mixsmith.product.Product;
import com.mixsmith.product.ProductService;
import com.mixsmith.product.ProductType;
import com.mixsmith.publicapi.ApiMetrics;
import com.mixsmith.publicapi.DurClient;
import com.mixsmith.publicapi.DurClient.EfficacyRow;
import com.mixsmith.publicapi.PublicApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * POST /api/check 처리 순서
 * 1) 품목 확보(DB → 없으면 공공 API)  2) 약의 주의 문장·DUR 조회  3) CheckEngine으로 판정
 * 4) 전체 등급 계산  5) 회원이면 기록 저장
 * 공공 API가 일부 실패해도 예외로 끝내지 않고 warnings에 적어 200으로 응답한다.
 */
@Service
@RequiredArgsConstructor
public class CheckService {

    private final ProductService productService;
    private final DurClient durClient;
    private final FoodKeywordRepository foodKeywordRepository;
    private final CheckHistoryRepository checkHistoryRepository;
    private final MemberRepository memberRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public CheckResponse check(List<ItemRef> refs, Long memberId) {
        ApiMetrics.checkRequested(); // 관리자 호출 현황의 '오늘 판정 요청'
        Set<String> unique = refs.stream().map(r -> r.type() + ":" + r.externalId()).collect(Collectors.toSet());
        if (unique.size() != refs.size()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "같은 품목이 두 번 담겼습니다.");
        }
        List<Warning> warnings = new ArrayList<>();

        // 1) 품목 확보
        List<Product> products = new ArrayList<>();
        for (ItemRef ref : refs) {
            try {
                products.add(productService.ensure(ref.type(), ref.externalId()));
            } catch (PublicApiException e) {
                warnings.add(new Warning(e.getApi(), ref.externalId() + " 품목 정보를 가져오지 못했어요."));
            }
        }
        // 많이 찾는 이름 추천용: 판정에 쓰인 품목의 횟수를 센다 (변경 감지로 자동 UPDATE)
        products.forEach(Product::increaseCheckCount);

        List<Product> drugs = products.stream().filter(p -> p.getType() == ProductType.DRUG).toList();
        boolean hasFood = products.stream().anyMatch(p -> p.getType() == ProductType.FOOD);

        // 2-1) 음식이 있을 때만 약의 주의 문장(e약은요)이 필요
        if (hasFood) {
            for (Product d : drugs) {
                try {
                    productService.ensureInteractionText(d);
                } catch (PublicApiException e) {
                    warnings.add(new Warning(e.getApi(), d.getName() + "의 주의 문장을 확인하지 못했어요."));
                }
            }
        }

        // 2-2) 약이 2개 이상일 때만 DUR 조회 (비교할 짝이 있어야 의미가 있음)
        List<TabooRule> taboo = List.of();
        Map<String, Set<String>> efficacy = new HashMap<>();
        if (drugs.size() >= 2) {
            taboo = loadTaboo(warnings);
            for (Product d : drugs) {
                loadEfficacy(d, efficacy, warnings);
            }
        }

        // 3) 판정
        List<Item> items = products.stream().map(CheckService::toItem).toList();
        List<KeywordRule> keywords = hasFood
                ? foodKeywordRepository.findAll().stream()
                    .map(k -> new KeywordRule(k.getKeyword(), k.terms(), k.getLevel(), k.getDescription(), k.getSourceUrl()))
                    .toList()
                : List.of();
        List<Issue> issues = CheckEngine.run(items, taboo, efficacy, keywords);

        // 4) 응답
        List<ProductResult> productResults = products.stream()
                .map(p -> new ProductResult(p.getType(), p.getExternalId(), p.getName(),
                        p.ingredientList().stream().map(Ingredient::displayName).toList()))
                .toList();
        CheckResponse response = new CheckResponse(CheckEngine.overall(issues), warnings.isEmpty(), null,
                issues, productResults, warnings, CheckEngine.notCompared(items.stream().map(Item::type).toList()));

        // 5) 회원이면 기록 저장 (비회원은 저장하지 않음)
        if (memberId != null && !products.isEmpty()) {
            String names = HistoryNames.summary(products.stream()
                    .map(p -> new HistoryNames.Named(p.getType(), p.getName())).toList()); // 약 이름이 먼저
            CheckHistory saved = checkHistoryRepository.save(CheckHistory.create(
                    memberRepository.getReferenceById(memberId), response.overallLevel(), response.complete(), names, toJson(response)));
            response = response.withHistoryId(saved.getId());
        }
        return response;
    }

    /** 식약처 병용금기 성분 쌍 전체 (처음 한 번만 공공 API를 부르고 이후엔 캐시) */
    private List<TabooRule> loadTaboo(List<Warning> warnings) {
        try {
            DurClient.TabooResult r = durClient.tabooAll();
            if (r.truncated()) {
                warnings.add(new Warning("DUR 병용금기", "병용금기 목록이 예상보다 많아 앞부분만 확인했어요."));
            }
            return r.rows().stream()
                    .map(row -> new TabooRule(row.ingredients(), row.mixtureIngredients(), row.prohibitContent()))
                    .toList();
        } catch (PublicApiException e) {
            warnings.add(new Warning(e.getApi(), "병용금기를 확인하지 못했어요."));
            return List.of();
        }
    }

    private void loadEfficacy(Product d, Map<String, Set<String>> efficacy, List<Warning> warnings) {
        try {
            List<EfficacyRow> rows = durClient.efficacy(d.getExternalId(), d.getName());
            Set<String> groups = new HashSet<>();
            for (EfficacyRow row : rows) {
                if (!row.effectName().isBlank()) {
                    groups.add(row.effectName());
                }
                // DUR의 한글명·성분코드·효능군을 성분 테이블에 채워 둔다
                String std = IngredientNormalizer.normalize(row.ingrEngName());
                d.ingredientList().stream().filter(i -> i.getStdName().equals(std)).findFirst()
                        .ifPresent(i -> i.fillDurInfo(row.ingrCode(), i.getNameKo() == null ? row.ingrName() : null, row.effectName()));
            }
            efficacy.put(d.getExternalId(), groups);
        } catch (PublicApiException e) {
            warnings.add(new Warning(e.getApi(), d.getName() + "의 효능군을 확인하지 못했어요."));
        }
    }

    private static Item toItem(Product p) {
        List<Ing> ings = p.ingredientList().stream().map(i -> new Ing(i.getStdName(), i.displayName())).toList();
        return new Item(p.getType(), p.getExternalId(), p.getName(), ings, p.getInteractionText());
    }

    private String toJson(CheckResponse response) {
        try {
            return objectMapper.writeValueAsString(response);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("판정 결과를 저장하지 못했습니다.", e);
        }
    }
}
