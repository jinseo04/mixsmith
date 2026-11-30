package com.mixsmith.publicapi;

import lombok.Getter;

/** 공공 API 호출 실패. 메시지에 인증키가 들어가지 않게 PublicApiHttp에서 가린 뒤 만든다. */
@Getter
public class PublicApiException extends RuntimeException {

    private final String api;

    public PublicApiException(String api, String message) {
        super(message);
        this.api = api;
    }
}
