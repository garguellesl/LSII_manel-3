package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.AuthProviders;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthProvidersController {
    private final boolean googleEnabled;

    public AuthProvidersController(@Value("${pro_tube.google.enabled:false}") boolean googleEnabled) {
        this.googleEnabled = googleEnabled;
    }

    @GetMapping("/api/auth/providers")
    public AuthProviders providers() {
        return new AuthProviders(googleEnabled);
    }
}
