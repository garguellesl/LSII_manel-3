package com.tecnocampus.LS2.protube_back.configuration;

import com.tecnocampus.LS2.protube_back.services.GoogleAccountException;
import com.tecnocampus.LS2.protube_back.services.GoogleAccountService;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

import java.util.List;
import java.util.Map;

public class GoogleOidcUserService implements OAuth2UserService<OidcUserRequest, OidcUser> {
    private final OidcUserService delegate;
    private final GoogleAccountService accounts;

    public GoogleOidcUserService(OidcUserService delegate, GoogleAccountService accounts) {
        this.delegate = delegate;
        this.accounts = accounts;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest request) throws OAuth2AuthenticationException {
        OidcUser identity = delegate.loadUser(request);
        try {
            Long id = accounts.authenticate(identity.getSubject(), identity.getEmail(),
                    Boolean.TRUE.equals(identity.getEmailVerified()), identity.getGivenName(),
                    identity.getFamilyName(), identity.getFullName());
            return new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), request.getIdToken(),
                    new OidcUserInfo(Map.of("protube_id", id.toString())), "protube_id");
        } catch (GoogleAccountException exception) {
            throw new OAuth2AuthenticationException(new OAuth2Error(exception.getCode()), exception);
        } catch (RuntimeException exception) {
            throw new OAuth2AuthenticationException(new OAuth2Error("failed"), exception);
        }
    }
}
