package com.tecnocampus.LS2.protube_back;

import com.tecnocampus.LS2.protube_back.configuration.GoogleLoginHandlers;
import com.tecnocampus.LS2.protube_back.services.GoogleAccountService;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@TestPropertySource(properties = {"pro_tube.google.enabled=true", "pro_tube.google.client-id=test-client",
        "pro_tube.google.client-secret=test-secret"})
class GoogleLoginSecurityTest extends PostgreSqlIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired GoogleLoginHandlers handlers;
    @Autowired GoogleAccountService accounts;

    @Test
    void publiclyExposesAvailabilityAndStartsOidcWithStateAndNonce() throws Exception {
        mvc.perform(get("/api/auth/providers")).andExpect(status().isOk())
                .andExpect(content().json("{\"google\":true}", true));
        mvc.perform(get("/oauth2/authorization/google"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", containsString("https://accounts.google.com/o/oauth2/v2/auth?")))
                .andExpect(header().string("Location", containsString("state=")))
                .andExpect(header().string("Location", containsString("nonce=")))
                .andExpect(header().string("Location", containsString("redirect_uri=http://localhost/login/oauth2/code/google")));
    }

    @Test
    void invalidCallbackDoesNotAuthenticateOrCreateAccount() throws Exception {
        mvc.perform(get("/login/oauth2/code/google").param("code", "untrusted").param("state", "wrong"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/login?oauth=failed"));
        mvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void successfulGoogleAccountUsesExistingPrivateApisCsrfAndLogout() throws Exception {
        String unique = UUID.randomUUID().toString();
        Long id = accounts.authenticate(unique, unique + "@example.test", true, "Ana", "Test", "Ana Test");
        var request = new MockHttpServletRequest();
        request.getSession();
        String oldId = request.getSession().getId();
        var response = new MockHttpServletResponse();
        try {
            handlers.onAuthenticationSuccess(request, response,
                    UsernamePasswordAuthenticationToken.authenticated(id.toString(), null, List.of()));
            assertEquals("/", response.getRedirectedUrl());
            var session = (MockHttpSession) request.getSession(false);
            assertNotEquals(oldId, session.getId());
            mvc.perform(get("/api/users/me").session(session)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(id)).andExpect(jsonPath("$.passwordHash").doesNotExist())
                    .andExpect(jsonPath("$.googleSubject").doesNotExist());
            mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isForbidden());
            mvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void failuresInvalidateSessionAndUseOnlySafeCodes() throws Exception {
        for (String code : List.of("existing_account", "invalid_identity", "access_denied", "https://evil.test")) {
            var request = new MockHttpServletRequest();
            var session = (MockHttpSession) request.getSession();
            var response = new MockHttpServletResponse();
            handlers.onAuthenticationFailure(request, response, new OAuth2AuthenticationException(new OAuth2Error(code)));
            assertTrue(session.isInvalid());
            String safe = List.of("existing_account", "invalid_identity").contains(code) ? code : "failed";
            assertEquals("/login?oauth=" + safe, response.getRedirectedUrl());
            assertNull(SecurityContextHolder.getContext().getAuthentication());
        }
        var request = new MockHttpServletRequest();
        var response = new MockHttpServletResponse();
        handlers.onAuthenticationSuccess(request, response,
                UsernamePasswordAuthenticationToken.authenticated("invalid-id", null, List.of()));
        assertEquals("/login?oauth=failed", response.getRedirectedUrl());
    }
}
