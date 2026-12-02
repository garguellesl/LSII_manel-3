package com.tecnocampus.LS2.protube_back.controller;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AuthProvidersControllerTest {
    @Test
    void availabilityContainsOnlyThePublicFlag() throws Exception {
        for (boolean enabled : new boolean[]{true, false}) {
            MockMvcBuilders.standaloneSetup(new AuthProvidersController(enabled)).build()
                    .perform(get("/api/auth/providers")).andExpect(status().isOk())
                    .andExpect(content().json("{\"google\":" + enabled + "}", true));
        }
    }
}
