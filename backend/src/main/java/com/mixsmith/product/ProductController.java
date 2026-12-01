package com.mixsmith.product;

import com.mixsmith.product.ProductDtos.ProductDetailResponse;
import com.mixsmith.product.ProductDtos.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    /** GET /api/products/search?type=DRUG&q=타이레놀 (공개) */
    @GetMapping("/search")
    public List<ProductResponse> search(@RequestParam ProductType type, @RequestParam String q) {
        return productService.search(type, q);
    }

    /** GET /api/products/popular?type=DRUG&q=타이 (공개) → 이름에 '타이'가 들어간 품목 중 판정에 많이 쓰인 이름 최대 3개 */
    @GetMapping("/popular")
    public List<String> popular(@RequestParam ProductType type, @RequestParam String q) {
        return productService.popularNames(type, q);
    }

    /** GET /api/products/DRUG/202106954/taboo (공개) → 이 약과 함께 쓰면 안 되는 성분 이름 */
    @GetMapping("/{type}/{externalId}/taboo")
    public List<String> taboo(@PathVariable ProductType type, @PathVariable String externalId) {
        return productService.tabooPartners(type, externalId);
    }

    /** GET /api/products/DRUG/202106954 (공개) */
    @GetMapping("/{type}/{externalId}")
    public ProductDetailResponse detail(@PathVariable ProductType type, @PathVariable String externalId) {
        return productService.detail(type, externalId);
    }
}
