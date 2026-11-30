package com.mixsmith.common;

import lombok.Getter;

/** 서비스에서 던지면 GlobalExceptionHandler가 공통 오류 형식으로 바꿔 준다 */
@Getter
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;

    public ApiException(ErrorCode errorCode) {
        super(errorCode.getDefaultMessage());
        this.errorCode = errorCode;
    }

    public ApiException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
}
