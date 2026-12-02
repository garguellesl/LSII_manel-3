package com.tecnocampus.LS2.protube_back.services;

public class GoogleAccountException extends RuntimeException {
    private final String code;

    public GoogleAccountException(String code) {
        super("Google sign-in could not be completed");
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
