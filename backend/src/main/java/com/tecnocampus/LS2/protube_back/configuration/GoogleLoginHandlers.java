package com.tecnocampus.LS2.protube_back.configuration;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Set;

@Component
public class GoogleLoginHandlers implements AuthenticationSuccessHandler, AuthenticationFailureHandler {
    private final SessionAuthentication sessions;

    public GoogleLoginHandlers(SessionAuthentication sessions) {
        this.sessions = sessions;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                         Authentication authentication) throws IOException {
        try {
            sessions.start(Long.valueOf(authentication.getName()), request, response);
        } catch (RuntimeException exception) {
            clearSession(request);
            response.sendRedirect("/login?oauth=failed");
            return;
        }
        response.sendRedirect("/");
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                         AuthenticationException exception) throws IOException {
        clearSession(request);
        String code = exception instanceof OAuth2AuthenticationException oauth ? oauth.getError().getErrorCode() : "failed";
        if (!Set.of("existing_account", "invalid_identity").contains(code)) code = "failed";
        response.sendRedirect("/login?oauth=" + code);
    }

    private void clearSession(HttpServletRequest request) {
        SecurityContextHolder.clearContext();
        var session = request.getSession(false);
        if (session != null) session.invalidate();
    }
}
