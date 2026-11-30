package com.mixsmith.keyword;

import com.mixsmith.keyword.FoodKeywordDtos.FoodKeywordRequest;
import com.mixsmith.keyword.FoodKeywordDtos.FoodKeywordResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class FoodKeywordController {

    private final FoodKeywordService service;

    /** 공개: 음식 빠른 선택용 */
    @GetMapping("/api/food-keywords")
    public List<FoodKeywordResponse> publicList() {
        return service.list();
    }

    // ---- 이하 ADMIN (SecurityConfig의 /api/admin/** 규칙) ----

    @GetMapping("/api/admin/food-keywords")
    public List<FoodKeywordResponse> adminList() {
        return service.list();
    }

    @PostMapping("/api/admin/food-keywords")
    @ResponseStatus(HttpStatus.CREATED)
    public FoodKeywordResponse create(@Valid @RequestBody FoodKeywordRequest req) {
        return service.create(req);
    }

    @PutMapping("/api/admin/food-keywords/{id}")
    public FoodKeywordResponse update(@PathVariable Long id, @Valid @RequestBody FoodKeywordRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/api/admin/food-keywords/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
