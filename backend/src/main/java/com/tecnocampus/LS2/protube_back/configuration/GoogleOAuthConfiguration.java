package com.tecnocampus.LS2.protube_back.configuration;

import com.tecnocampus.LS2.protube_back.services.GoogleAccountService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;

@Configuration
@ConditionalOnProperty(name = "pro_tube.google.enabled", havingValue = "true")
public class GoogleOAuthConfiguration {
    @Bean
    ClientRegistrationRepository googleClientRegistrations(Environment environment) {
        String id = environment.getProperty("pro_tube.google.client-id", "");
        String secret = environment.getProperty("pro_tube.google.client-secret", "");
        if (id.isBlank() || secret.isBlank()) {
            throw new IllegalStateException("Google login requires ENV_PROTUBE_GOOGLE_CLIENT_ID and ENV_PROTUBE_GOOGLE_CLIENT_SECRET");
        }
        String redirect = environment.getProperty("pro_tube.google.redirect-uri", "");
        if (redirect.isBlank()) redirect = "{baseUrl}/login/oauth2/code/google";
        return new InMemoryClientRegistrationRepository(CommonOAuth2Provider.GOOGLE.getBuilder("google")
                .clientId(id).clientSecret(secret).scope("openid", "profile", "email")
                .redirectUri(redirect)
                .build());
    }

    @Bean
    GoogleOidcUserService googleOidcUsers(GoogleAccountService accounts) {
        return new GoogleOidcUserService(new OidcUserService(), accounts);
    }
}
