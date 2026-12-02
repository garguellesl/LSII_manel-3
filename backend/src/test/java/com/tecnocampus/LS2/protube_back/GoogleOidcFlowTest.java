package com.tecnocampus.LS2.protube_back;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import com.tecnocampus.LS2.protube_back.entities.UserAccount;
import com.tecnocampus.LS2.protube_back.repositories.UserAccountRepository;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@Import(GoogleOidcFlowTest.Provider.class)
@TestPropertySource(properties = {"pro_tube.google.enabled=true", "pro_tube.google.client-id=flow-client",
        "pro_tube.google.client-secret=flow-secret"})
class GoogleOidcFlowTest extends PostgreSqlIntegrationTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final HttpServer SERVER;
    private static final RSAKey KEY;
    private static String subject;
    private static String email;
    private static String nonce;
    private static boolean verified;
    private static boolean wrongNonce;

    static {
        try {
            KEY = new RSAKeyGenerator(2048).keyID("fixture-key").generate();
            SERVER = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            SERVER.createContext("/keys", exchange -> {
                byte[] body = JSON.writeValueAsBytes(new JWKSet(KEY.toPublicJWK()).toJSONObject());
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, body.length);
                try (var output = exchange.getResponseBody()) { output.write(body); }
            });
            SERVER.createContext("/token", exchange -> {
                try {
                    Instant now = Instant.now();
                    var claims = new JWTClaimsSet.Builder().issuer("https://accounts.google.com")
                            .audience("flow-client").subject(subject).issueTime(Date.from(now))
                            .expirationTime(Date.from(now.plusSeconds(120)))
                            .claim("nonce", wrongNonce ? "wrong" : nonce)
                            .claim("email", email).claim("email_verified", verified)
                            .claim("name", "Google Fixture").build();
                    var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).type(JOSEObjectType.JWT)
                            .keyID(KEY.getKeyID()).build(), claims);
                    jwt.sign(new RSASSASigner(KEY));
                    byte[] body = JSON.writeValueAsBytes(Map.of("access_token", "fixture-access", "token_type", "Bearer",
                            "expires_in", 120, "scope", "openid profile email", "id_token", jwt.serialize()));
                    exchange.getResponseHeaders().set("Content-Type", "application/json");
                    exchange.sendResponseHeaders(200, body.length);
                    try (var output = exchange.getResponseBody()) { output.write(body); }
                } catch (Exception exception) {
                    exchange.sendResponseHeaders(500, -1);
                } finally { exchange.close(); }
            });
            SERVER.createContext("/userinfo", exchange -> {
                byte[] body = JSON.writeValueAsBytes(Map.of("sub", subject, "email", email,
                        "email_verified", verified, "name", "Google Fixture"));
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, body.length);
                try (var output = exchange.getResponseBody()) { output.write(body); }
            });
            SERVER.start();
        } catch (Exception exception) { throw new ExceptionInInitializerError(exception); }
    }

    @TestConfiguration
    static class Provider {
        @Bean @Primary
        ClientRegistrationRepository fixtureRegistrations() {
            String base = "http://127.0.0.1:" + SERVER.getAddress().getPort();
            return new InMemoryClientRegistrationRepository(CommonOAuth2Provider.GOOGLE.getBuilder("google")
                    .clientId("flow-client").clientSecret("flow-secret")
                    .authorizationUri(base + "/authorize").tokenUri(base + "/token")
                    .jwkSetUri(base + "/keys").userInfoUri(base + "/userinfo").build());
        }
    }

    @Autowired MockMvc mvc;
    @Autowired UserAccountRepository users;

    @AfterAll static void stopProvider() { SERVER.stop(0); }

    private void identity(boolean emailVerified, boolean invalidNonce) {
        subject = UUID.randomUUID().toString();
        email = subject + "@example.test";
        verified = emailVerified;
        wrongNonce = invalidNonce;
    }

    private MvcResult login() throws Exception {
        var start = mvc.perform(get("/oauth2/authorization/google")).andExpect(status().is3xxRedirection()).andReturn();
        var query = UriComponentsBuilder.fromUriString(start.getResponse().getRedirectedUrl()).build().getQueryParams();
        nonce = URLDecoder.decode(query.getFirst("nonce"), StandardCharsets.UTF_8);
        String state = URLDecoder.decode(query.getFirst("state"), StandardCharsets.UTF_8);
        return mvc.perform(get("/login/oauth2/code/google").session((MockHttpSession) start.getRequest().getSession())
                .param("state", state).param("code", "fixture-code")).andExpect(status().is3xxRedirection()).andReturn();
    }

    @Test
    void signedCodeFlowCreatesLocalSessionAndReusesAccount() throws Exception {
        identity(true, false);
        var first = login();
        assertEquals("/", first.getResponse().getRedirectedUrl());
        Long id = users.findByGoogleSubject(subject).orElseThrow().getId();
        mvc.perform(get("/api/users/me").session((MockHttpSession) first.getRequest().getSession()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        email = UUID.randomUUID() + "@example.test";
        assertEquals("/", login().getResponse().getRedirectedUrl());
        assertEquals(id, users.findByGoogleSubject(subject).orElseThrow().getId());
    }

    @Test
    void existingLocalEmailIsRejectedWithoutChangingAccount() throws Exception {
        identity(true, false);
        UserAccount original = users.saveAndFlush(new UserAccount(email, UUID.randomUUID().toString(), "Old", "User", "hash"));
        var result = login();
        assertEquals("/login?oauth=existing_account", result.getResponse().getRedirectedUrl());
        assertTrue(users.findByGoogleSubject(subject).isEmpty());
        assertEquals("hash", users.findById(original.getId()).orElseThrow().getPasswordHash());
        assertNull(result.getRequest().getSession(false));
    }

    @Test
    void unverifiedEmailAndInvalidNonceCannotProvisionOrAuthenticate() throws Exception {
        identity(false, false);
        assertEquals("/login?oauth=invalid_identity", login().getResponse().getRedirectedUrl());
        assertTrue(users.findByGoogleSubject(subject).isEmpty());
        identity(true, true);
        assertEquals("/login?oauth=failed", login().getResponse().getRedirectedUrl());
        assertTrue(users.findByGoogleSubject(subject).isEmpty());
    }
}
