package com.mixsmith;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching               // @Cacheable 사용 (DUR 조회 결과를 메모리에 저장)
@ConfigurationPropertiesScan // PublicApiProperties 등록
public class MixsmithApplication {

    public static void main(String[] args) {
        SpringApplication.run(MixsmithApplication.class, args);
    }
}
