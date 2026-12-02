package com.tecnocampus.LS2.protube_back.configuration;

import com.tecnocampus.LS2.protube_back.services.GoogleAccountService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class GoogleOAuthConfigurationTest {
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(GoogleOAuthConfiguration.class)
            .withBean(GoogleAccountService.class, () -> mock(GoogleAccountService.class));

    @Test
    void disabledDoesNotRequireCredentials() {
        context.run(app -> assertThat(app).hasNotFailed().doesNotHaveBean(ClientRegistrationRepository.class));
    }

    @Test
    void enabledRequiresBothCredentials() {
        context.withPropertyValues("pro_tube.google.enabled=true").run(app -> assertThat(app).hasFailed());
        context.withPropertyValues("pro_tube.google.enabled=true", "pro_tube.google.client-id=id")
                .run(app -> assertThat(app).hasFailed());
    }

    @Test
    void registersGoogleWithoutNetworkDiscoveryAndSupportsExplicitCallback() {
        context.withPropertyValues("pro_tube.google.enabled=true", "pro_tube.google.client-id=id",
                "pro_tube.google.client-secret=secret", "pro_tube.google.redirect-uri=http://localhost:5174/login/oauth2/code/google")
                .run(app -> {
                    assertThat(app).hasNotFailed().hasSingleBean(GoogleOidcUserService.class);
                    var client = app.getBean(ClientRegistrationRepository.class).findByRegistrationId("google");
                    assertThat(client.getScopes()).containsExactlyInAnyOrder("openid", "profile", "email");
                    assertThat(client.getRedirectUri()).isEqualTo("http://localhost:5174/login/oauth2/code/google");
                    assertThat(client.getProviderDetails().getIssuerUri()).isEqualTo("https://accounts.google.com");
                });
    }
}
