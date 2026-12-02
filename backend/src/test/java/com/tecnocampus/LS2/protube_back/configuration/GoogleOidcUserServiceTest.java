package com.tecnocampus.LS2.protube_back.configuration;

import com.tecnocampus.LS2.protube_back.services.GoogleAccountException;
import com.tecnocampus.LS2.protube_back.services.GoogleAccountService;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class GoogleOidcUserServiceTest {
    private final OidcUserService delegate = mock(OidcUserService.class);
    private final GoogleAccountService accounts = mock(GoogleAccountService.class);
    private final GoogleOidcUserService service = new GoogleOidcUserService(delegate, accounts);
    private final ClientRegistration client = CommonOAuth2Provider.GOOGLE.getBuilder("google")
            .clientId("test-client").clientSecret("test-secret").build();

    private OidcUserRequest request(boolean verified) {
        Instant now = Instant.now();
        var token = new OidcIdToken("test-token", now, now.plusSeconds(60), Map.of(
                "sub", "google-subject", "email", "new@example.test", "email_verified", verified,
                "given_name", "Ana", "family_name", "Test", "name", "Ana Test"));
        var request = new OidcUserRequest(client, new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER,
                "test-access-token", now, now.plusSeconds(60)), token);
        when(delegate.loadUser(request)).thenReturn(new DefaultOidcUser(List.of(), token));
        return request;
    }

    @Test
    void usesValidatedIdentityAndReturnsLocalNumericPrincipalWithUserRole() {
        var request = request(true);
        when(accounts.authenticate("google-subject", "new@example.test", true, "Ana", "Test", "Ana Test")).thenReturn(42L);
        var principal = service.loadUser(request);
        assertEquals("42", principal.getName());
        assertTrue(principal.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_USER")));
        verify(delegate).loadUser(request);
    }

    @Test
    void preservesExpectedBusinessFailureCodeAndMapsUnknownErrorsSafely() {
        var request = request(false);
        when(accounts.authenticate(anyString(), anyString(), eq(false), anyString(), anyString(), anyString()))
                .thenThrow(new GoogleAccountException("invalid_identity"));
        assertEquals("invalid_identity", assertThrows(OAuth2AuthenticationException.class,
                () -> service.loadUser(request)).getError().getErrorCode());
        doThrow(new IllegalStateException("private failure")).when(accounts)
                .authenticate(anyString(), anyString(), eq(false), anyString(), anyString(), anyString());
        assertEquals("failed", assertThrows(OAuth2AuthenticationException.class,
                () -> service.loadUser(request)).getError().getErrorCode());
    }

    @Test
    void neverProvisionsWhenProviderRejectsTheIdentity() {
        var request = request(true);
        when(delegate.loadUser(request)).thenThrow(new OAuth2AuthenticationException("invalid_token"));
        assertThrows(OAuth2AuthenticationException.class, () -> service.loadUser(request));
        verifyNoInteractions(accounts);
    }
}
