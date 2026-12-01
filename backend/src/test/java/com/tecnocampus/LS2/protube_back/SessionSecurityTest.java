package com.tecnocampus.LS2.protube_back;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tecnocampus.LS2.protube_back.model.CreateVideoRequest;
import com.tecnocampus.LS2.protube_back.model.RegisterRequest;
import com.tecnocampus.LS2.protube_back.model.UserResponse;
import com.tecnocampus.LS2.protube_back.services.UserService;
import com.tecnocampus.LS2.protube_back.services.VideoService;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@Transactional
class SessionSecurityTest extends PostgreSqlIntegrationTest {
    private final MockMvc mvc;
    private final ObjectMapper mapper;
    private final UserService users;
    private final VideoService videos;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Autowired
    SessionSecurityTest(MockMvc mvc, ObjectMapper mapper, UserService users, VideoService videos,
                        org.springframework.jdbc.core.JdbcTemplate jdbc) {
        this.mvc = mvc;
        this.mapper = mapper;
        this.users = users;
        this.videos = videos;
        this.jdbc = jdbc;
    }

    @Test
    void tagAssociationsCanBeCreatedReplacedAndRemovedWithoutDeletingSharedValues() throws Exception {
        UserResponse owner = account();
        Long first = video(owner);
        Long second = video(owner);
        Token token = csrf(login(owner));
        for (Long id : List.of(first, second)) {
            mvc.perform(patch("/api/videos/" + id).session(token.session()).header(token.header(), token.value())
                            .contentType("application/json").content("{\"tags\":[\"Rock\",\" rock \"]}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.tags.length()").value(1))
                    .andExpect(jsonPath("$.tags[0]").value("rock"));
        }
        mvc.perform(patch("/api/videos/" + first).session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content("{\"tags\":[\"pop\"]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.tags[0]").value("pop"));
        mvc.perform(get("/api/videos/" + second)).andExpect(status().isOk())
                .andExpect(jsonPath("$.tags[0]").value("rock"));
        mvc.perform(get("/api/videos").param("tag", "rock", "pop"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(2));
        for (Long id : List.of(first, second)) {
            mvc.perform(patch("/api/videos/" + id).session(token.session()).header(token.header(), token.value())
                            .contentType("application/json").content("{\"tags\":[]}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.tags.length()").value(0));
        }
        assertEquals(1L, jdbc.queryForObject("select count(*) from tags where name = 'rock'", Long.class));
        assertEquals(1L, jdbc.queryForObject("select count(*) from tags where name = 'pop'", Long.class));
    }

    @Test
    void tagWritesRequireOwnerSessionAndCsrfAndRejectInvalidOrMissingVideos() throws Exception {
        UserResponse owner = account();
        Long id = video(owner);
        Token guest = csrf(null);
        mvc.perform(patch("/api/videos/" + id).session(guest.session()).header(guest.header(), guest.value())
                        .contentType("application/json").content("{\"tags\":[\"rock\"]}"))
                .andExpect(status().isUnauthorized());
        Token other = csrf(login(account()));
        mvc.perform(patch("/api/videos/" + id).session(other.session()).header(other.header(), other.value())
                        .contentType("application/json").content("{\"tags\":[\"rock\"]}"))
                .andExpect(status().isForbidden());
        Token token = csrf(login(owner));
        mvc.perform(patch("/api/videos/" + id).session(token.session())
                        .contentType("application/json").content("{\"tags\":[\"rock\"]}"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        mvc.perform(patch("/api/videos/" + id).session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content("{\"tags\":[\"should-not-exist\",\"\"]}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors['tags[1]']").exists());
        assertEquals(0L, jdbc.queryForObject("select count(*) from tags where name = 'should-not-exist'", Long.class));
        mvc.perform(patch("/api/videos/9223372036854775807").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content("{\"tags\":[]}"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/videos/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.tags.length()").value(0));
    }

    @Test
    void availableTagsCanBeReadWithoutAuthentication() throws Exception {
        mvc.perform(get("/api/videos/tags"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        var owner = account();
        videos.createVideo(new CreateVideoRequest("Music", "", "public-tags.mp4", null, 0,
                owner.id(), List.of("reguetton")));
        mvc.perform(get("/api/videos/tags"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0]").value("reguetton"));
        mvc.perform(get("/api/videos").param("q", "ABBA").param("tag", "reguetton"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void tagSearchLimitsApplyAfterIgnoringCaseDuplicatesAndBlanks() throws Exception {
        var tags = java.util.stream.IntStream.range(0, 40).mapToObj(i -> "tag" + i).toList();
        var duplicates = new java.util.ArrayList<>(tags);
        duplicates.addAll(List.of("TAG0", " ", ""));
        mvc.perform(get("/api/videos").param("tag", duplicates.toArray(String[]::new)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        duplicates.add("one-too-many");
        mvc.perform(get("/api/videos").param("tag", duplicates.toArray(String[]::new)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").exists());
        mvc.perform(get("/api/videos").param("tag", "x".repeat(81)))
                .andExpect(status().isBadRequest());
    }

    record Token(MockHttpSession session, String header, String value) {}

    private Token csrf(MockHttpSession session) throws Exception {
        var request = get("/api/auth/csrf");
        if (session != null) request.session(session);
        MvcResult result = mvc.perform(request).andExpect(status().isOk()).andReturn();
        JsonNode json = mapper.readTree(result.getResponse().getContentAsString());
        return new Token((MockHttpSession) result.getRequest().getSession(false),
                json.get("headerName").asText(), json.get("token").asText());
    }

    private UserResponse account() {
        String name = "user-" + UUID.randomUUID();
        return users.register(new RegisterRequest(name + "@example.test", name, "First", "Last", "password123"));
    }

    private MockHttpSession login(UserResponse user) throws Exception {
        Token token = csrf(null);
        mvc.perform(post("/api/auth/login").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "email", user.email(), "password", "password123"))))
                .andExpect(status().isOk());
        return token.session();
    }

    private Long video(UserResponse owner) {
        return videos.createVideo(new CreateVideoRequest("Title", "Description", UUID.randomUUID() + ".mp4",
                null, 1, owner.id(), List.of())).id();
    }

    @Test
    void registrationAuthenticatesChangesSessionIdAndRotatesCsrf() throws Exception {
        Token before = csrf(null);
        String oldId = before.session().getId();
        mvc.perform(post("/api/auth/register").session(before.session()).header(before.header(), before.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "email", "  New@Example.test  ", "accountName", " NewAccount ",
                                "firstName", "New", "lastName", "User", "password", "password123"))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.accountName").value("newaccount"))
                .andExpect(jsonPath("$.password").doesNotExist()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        assertNotEquals(oldId, before.session().getId());
        mvc.perform(get("/api/users/me").session(before.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("new@example.test"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
        mvc.perform(post("/api/auth/logout").session(before.session()).header(before.header(), before.value()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        Token after = csrf(before.session());
        mvc.perform(post("/api/auth/logout").session(after.session()).header(after.header(), after.value()))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("JSESSIONID", 0));
        assertTrue(after.session().isInvalid());
        mvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void loginRestoresIdentityAndProfileCannotSelectAnotherUser() throws Exception {
        UserResponse first = account();
        UserResponse other = account();
        MockHttpSession session = login(first);
        mvc.perform(get("/api/users/me").session(session).param("userId", other.id().toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(first.id()))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/users/me").session(session)).andExpect(status().isOk());
        session.invalidate();
        mvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void invalidCredentialsDoNotAuthenticate() throws Exception {
        UserResponse user = account();
        Token token = csrf(null);
        mvc.perform(post("/api/auth/login").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "email", user.email(), "password", "wrong-password"))))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("Invalid email or password"));
        mvc.perform(get("/api/users/me").session(token.session())).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"short", "ééééééééééééééééééééééééééééééééééééé", ""})
    void rejectsInvalidPasswordsWithoutCreatingAccount(String password) throws Exception {
        Token token = csrf(null);
        mvc.perform(post("/api/auth/register").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "email", "invalid@example.test", "accountName", "invalid", "firstName", "First",
                                "lastName", "Last", "password", password))))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/users/me").session(token.session())).andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsDuplicateEmailAndAccountNameIgnoringCase() throws Exception {
        UserResponse user = account();
        for (Map<String, String> payload : List.of(
                Map.of("email", " " + user.email().toUpperCase() + " ", "accountName", "different"),
                Map.of("email", "different@example.test", "accountName", user.accountName().toUpperCase()))) {
            Token token = csrf(null);
            var request = new java.util.HashMap<>(payload);
            request.putAll(Map.of("firstName", "First", "lastName", "Last", "password", "password123"));
            mvc.perform(post("/api/auth/register").session(token.session()).header(token.header(), token.value())
                            .contentType("application/json").content(mapper.writeValueAsString(request)))
                    .andExpect(status().isConflict());
        }
    }

    @Test
    void csrfAndAuthenticationFailuresAreDistinctAndCorsIsRestricted() throws Exception {
        mvc.perform(post("/api/auth/login").contentType("application/json").content("{}"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        Token guest = csrf(null);
        mvc.perform(post("/api/videos/1/likes").session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
        mvc.perform(options("/api/users/me").header("Origin", "https://untrusted.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
        mvc.perform(options("/api/users/me").header("Origin", "http://localhost:5174")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }

    @Test
    void keepsCatalogDetailAndCommentsPublic() throws Exception {
        Long id = video(account());
        mvc.perform(get("/api/videos")).andExpect(status().isOk());
        mvc.perform(get("/api/videos/" + id)).andExpect(status().isOk());
        mvc.perform(get("/api/videos/" + id + "/comments")).andExpect(status().isOk());
        mvc.perform(get("/media/missing.mp4")).andExpect(status().isNotFound());
    }

    @Test
    void onlyOwnerCanUpdateVideosAndReadPrivateUserData() throws Exception {
        UserResponse owner = account();
        UserResponse other = account();
        Long id = video(owner);
        Token stranger = csrf(login(other));
        mvc.perform(patch("/api/videos/" + id).session(stranger.session()).header(stranger.header(), stranger.value())
                        .contentType("application/json").content("{\"title\":\"Changed\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users/" + owner.id() + "/watch-history").session(stranger.session()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users/" + owner.id() + "/analytics").session(stranger.session()))
                .andExpect(status().isForbidden());
        Token allowed = csrf(login(owner));
        mvc.perform(patch("/api/videos/" + id).session(allowed.session()).header(allowed.header(), allowed.value())
                        .contentType("application/json").content("{\"title\":\"Changed\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Changed"));
        mvc.perform(get("/api/users/" + owner.id() + "/watch-history").session(allowed.session()))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }

    @Test
    void ownProfileEditsRequireSessionAndCsrfAndNeverChangeCredentialsOrOtherAccounts() throws Exception {
        UserResponse actor = account();
        UserResponse other = account();
        Token token = csrf(login(actor));
        Token guest = csrf(null);
        var profile = new org.springframework.mock.web.MockMultipartFile("profile", "", "application/json",
                mapper.writeValueAsBytes(Map.of("displayName", "  Ada L.  ", "description", "Hola",
                        "id", other.id(), "email", "stolen@example.test", "accountName", "stolen")));
        mvc.perform(multipart(org.springframework.http.HttpMethod.PATCH, "/api/users/me").file(profile)
                        .session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart(org.springframework.http.HttpMethod.PATCH, "/api/users/me").file(profile)
                        .session(token.session()))
                .andExpect(status().isForbidden());
        mvc.perform(multipart(org.springframework.http.HttpMethod.PATCH, "/api/users/me").file(profile)
                        .session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(actor.id()))
                .andExpect(jsonPath("$.displayName").value("Ada L.")).andExpect(jsonPath("$.description").value("Hola"))
                .andExpect(jsonPath("$.email").value(actor.email()))
                .andExpect(jsonPath("$.accountName").value(actor.accountName()))
                .andExpect(jsonPath("$.avatarUrl").doesNotExist());
        mvc.perform(get("/api/users/me").session(token.session()))
                .andExpect(jsonPath("$.displayName").value("Ada L."));
        assertNull(jdbc.queryForObject("select display_name from app_users where id=?", String.class, other.id()));

        // The public name follows the account wherever it is represented; a blank name falls back.
        Long id = video(actor);
        mvc.perform(get("/api/videos/" + id)).andExpect(jsonPath("$.author.displayName").value("Ada L."))
                .andExpect(jsonPath("$.author.email").doesNotExist());
        var tooLong = new org.springframework.mock.web.MockMultipartFile("profile", "", "application/json",
                mapper.writeValueAsBytes(Map.of("displayName", "x".repeat(101))));
        mvc.perform(multipart(org.springframework.http.HttpMethod.PATCH, "/api/users/me").file(tooLong)
                        .session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isBadRequest());
        var cleared = new org.springframework.mock.web.MockMultipartFile("profile", "", "application/json",
                mapper.writeValueAsBytes(Map.of("displayName", " ")));
        mvc.perform(multipart(org.springframework.http.HttpMethod.PATCH, "/api/users/me").file(cleared)
                        .session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.displayName").value(actor.accountName()))
                .andExpect(jsonPath("$.description").value("Hola"));
    }

    @Test
    void likedVideosArePrivatePaginatedAndBasedOnCurrentPositiveReactions() throws Exception {
        var actor = account();
        var owner = account();
        var own = csrf(login(actor));
        var other = csrf(login(owner));
        var first = video(owner);
        var second = video(owner);
        var disliked = video(owner);
        var otherLiked = video(owner);
        String path = "/api/users/me/liked-videos";

        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get(path).session(own.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        react(post("/api/videos/" + first + "/likes"), own);
        react(post("/api/videos/" + second + "/likes"), own);
        react(post("/api/videos/" + disliked + "/dislikes"), own);
        react(post("/api/videos/" + otherLiked + "/likes"), other);

        // A tie must fall back to the video ID, including across page boundaries.
        jdbc.update("update video_likes set created_at = timestamp '2020-01-01' where user_id = ?", actor.id());
        mvc.perform(get(path).session(own.session()).param("size", "1").param("userId", owner.id().toString()))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.hasNext").value(true)).andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get(path).session(own.session()).param("page", "1").param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(second))
                .andExpect(jsonPath("$.hasNext").value(false));
        mvc.perform(get(path).session(own.session()).param("page", "2").param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get(path).session(other.session()).param("userId", actor.id().toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(otherLiked));
        mvc.perform(get("/api/users/" + actor.id() + "/liked-videos").session(other.session()))
                .andExpect(status().isNotFound());

        react(post("/api/videos/" + second + "/likes"), own);
        mvc.perform(get(path).session(own.session()))
                .andExpect(jsonPath("$.content[0].id").value(first));
        react(post("/api/videos/" + second + "/dislikes"), own);
        mvc.perform(get(path).session(own.session()))
                .andExpect(jsonPath("$.totalElements").value(1));
        react(post("/api/videos/" + second + "/likes"), own);
        mvc.perform(get(path).session(login(actor)))
                .andExpect(jsonPath("$.content[0].id").value(second))
                .andExpect(jsonPath("$.totalElements").value(2));

        react(delete("/api/videos/" + second + "/likes"), own);
        mvc.perform(get(path).session(own.session()))
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(delete("/api/videos/" + first).session(other.session()).header(other.header(), other.value()))
                .andExpect(status().isNoContent());
        mvc.perform(get(path).session(own.session()))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    private void react(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, Token token)
            throws Exception {
        mvc.perform(request.session(token.session()).header(token.header(), token.value())).andExpect(status().isOk());
    }

    @Test
    void playsArePublicIdempotentPerOpeningAndFeedOnlyTheOwnersAnalytics() throws Exception {
        UserResponse owner = account();
        UserResponse viewer = account();
        Long id = video(owner);
        Token guest = csrf(null);
        Token signedIn = csrf(login(viewer));
        String opening = mapper.writeValueAsString(Map.of("playId", UUID.randomUUID().toString()));
        mvc.perform(post("/api/videos/" + id + "/plays").contentType("application/json").content(opening))
                .andExpect(status().isForbidden());
        for (int attempt = 0; attempt < 2; attempt++) {
            mvc.perform(post("/api/videos/" + id + "/plays").session(guest.session()).header(guest.header(), guest.value())
                            .contentType("application/json").content(opening))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(post("/api/videos/" + id + "/plays").session(signedIn.session())
                        .header(signedIn.header(), signedIn.value()).contentType("application/json")
                        .content(mapper.writeValueAsString(Map.of("playId", UUID.randomUUID().toString()))))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/videos/" + id + "/plays").session(guest.session()).header(guest.header(), guest.value())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/videos/999999/plays").session(guest.session()).header(guest.header(), guest.value())
                        .contentType("application/json").content(opening))
                .andExpect(status().isNotFound());

        mvc.perform(get("/api/videos/" + id)).andExpect(jsonPath("$.viewsCount").value(2));
        mvc.perform(get("/api/users/" + viewer.id() + "/watch-history").session(signedIn.session()))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/users/" + owner.id() + "/analytics").session(signedIn.session()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users/" + viewer.id() + "/analytics").session(signedIn.session()))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        mvc.perform(get("/api/users/" + owner.id() + "/analytics").session(login(owner)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].viewsCount").value(2));
    }

    @Test
    void spoofedOwnerCannotPublishMissingMedia() throws Exception {
        UserResponse actor = account();
        UserResponse other = account();
        Token token = csrf(login(actor));
        mvc.perform(post("/api/videos").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "title", "Owned", "description", "", "mediaPath", "owned.mp4",
                                "ownerUserId", other.id(), "durationSeconds", 0))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("Media file does not exist"));
        assertEquals(0L, jdbc.queryForObject("select count(*) from videos where media_path='owned.mp4'", Long.class));
        // Spoofed multipart ownership is covered by VideoUploadIntegrationTest with a real stored file.
    }

    @Test
    void commentsLikesAndWatchHistoryUseServerIdentityAndEnforceOwnership() throws Exception {
        UserResponse actor = account();
        UserResponse other = account();
        Long id = video(actor);
        Token token = csrf(login(actor));
        Token guest = csrf(null);
        MvcResult result = mvc.perform(post("/api/videos/" + id + "/comments")
                        .session(token.session()).header(token.header(), token.value()).contentType("application/json")
                        .content(mapper.writeValueAsString(Map.of("text", "Mine", "userId", other.id()))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.userId").value(actor.id())).andReturn();
        Long comment = mapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
        Token stranger = csrf(login(other));
        mvc.perform(patch("/api/comments/" + comment).session(stranger.session())
                        .header(stranger.header(), stranger.value()).contentType("application/json").content("{\"text\":\"No\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/comments/" + comment).session(stranger.session()).header(stranger.header(), stranger.value()))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/comments/" + comment).session(token.session())
                        .header(token.header(), token.value()).contentType("application/json").content("{\"text\":\"Edited\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.text").value("Edited"));
        mvc.perform(delete("/api/comments/" + comment).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/comments/" + comment).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/videos/" + id + "/likes").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content("{\"userId\":" + other.id() + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.liked").value(true))
                .andExpect(jsonPath("$.userId").doesNotExist());
        mvc.perform(post("/api/videos/" + id + "/dislikes").session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.disliked").value(true))
                .andExpect(jsonPath("$.likesCount").value(0)).andExpect(jsonPath("$.dislikesCount").value(1));
        mvc.perform(delete("/api/videos/" + id + "/likes").param("userId", other.id().toString())
                        .session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.liked").value(false));
        mvc.perform(post("/api/videos/" + id + "/watch-history").session(token.session()).header(token.header(), token.value())
                        .contentType("application/json").content(mapper.writeValueAsString(Map.of(
                                "userId", other.id(), "progressSeconds", 5))))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/users/" + actor.id() + "/watch-history").session(token.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/users/" + other.id() + "/watch-history").session(stranger.session()))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        mvc.perform(delete("/api/videos/" + id).session(stranger.session())
                        .header(stranger.header(), stranger.value()))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/videos/" + id).session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/videos/" + id).session(token.session()))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/videos/" + id).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
    }

    @Test
    void ownWatchHistoryCollectionRequiresSessionForReadsAndSessionPlusCsrfForRemoval() throws Exception {
        UserResponse owner = account();
        Long id = video(owner);
        String path = "/api/users/me/watch-history";
        Token guest = csrf(null);

        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        // A valid CSRF token alone, without a signed-in session, is still unauthenticated.
        mvc.perform(delete(path + "/" + id).session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized());

        Token token = csrf(login(owner));
        mvc.perform(delete(path + "/" + id).session(token.session()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        mvc.perform(delete(path + "/" + id).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        // Idempotent repeat removal, same session.
        mvc.perform(delete(path + "/" + id).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
    }

    @Test
    void watchLaterRequiresSessionForReadsAndSessionPlusCsrfForWritesAndRejectsAnUnknownVideo() throws Exception {
        UserResponse owner = account();
        Long id = video(owner);
        String collection = "/api/users/me/watch-later";
        String item = collection + "/" + id;
        Token guest = csrf(null);

        mvc.perform(get(collection)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/videos/" + id + "/watch-later")).andExpect(status().isUnauthorized());
        // A valid CSRF token alone, without a signed-in session, is still unauthenticated.
        mvc.perform(put(item).session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(item).session(guest.session()).header(guest.header(), guest.value()))
                .andExpect(status().isUnauthorized());

        Token token = csrf(login(owner));
        mvc.perform(put(item).session(token.session()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        mvc.perform(delete(item).session(token.session()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        mvc.perform(put(item).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/videos/" + id + "/watch-later").session(token.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.saved").value(true));
        mvc.perform(get(collection).session(token.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));

        // Idempotent repeat save, same session.
        mvc.perform(put(item).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        mvc.perform(get(collection).session(token.session()))
                .andExpect(jsonPath("$.totalElements").value(1));

        mvc.perform(delete(item).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/videos/" + id + "/watch-later").session(token.session()))
                .andExpect(jsonPath("$.saved").value(false));
        // Idempotent repeat removal.
        mvc.perform(delete(item).session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNoContent());

        mvc.perform(put(collection + "/9223372036854775807").session(token.session()).header(token.header(), token.value()))
                .andExpect(status().isNotFound());
    }

    @Test
    void discussionsRequireSessionAndCsrfAndNeverTrustLikeIdentity() throws Exception {
        UserResponse author = account();
        UserResponse other = account();
        Long video = video(author);
        Token own = csrf(login(author));
        Token stranger = csrf(login(other));
        Token guest = csrf(null);
        String collection = "/api/videos/" + video + "/comments";
        MvcResult created = mvc.perform(post(collection).session(own.session()).header(own.header(), own.value())
                        .contentType("application/json").content("{\"text\":\"root\"}"))
                .andExpect(status().isCreated()).andReturn();
        long id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();
        String item = "/api/comments/" + id;
        for (var mutation : List.of(post(collection), patch(item), delete(item), post(item + "/likes"), delete(item + "/likes"))) {
            mvc.perform(mutation.session(guest.session()).header(guest.header(), guest.value())
                            .contentType("application/json").content("{\"text\":\"bad\"}"))
                    .andExpect(status().isUnauthorized());
        }
        for (var mutation : List.of(post(collection), patch(item), delete(item), post(item + "/likes"), delete(item + "/likes"))) {
            mvc.perform(mutation.session(own.session()).contentType("application/json").content("{\"text\":\"bad\"}"))
                    .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
        }
        mvc.perform(post(item + "/likes").session(stranger.session()).header(stranger.header(), stranger.value())
                        .contentType("application/json").content("{\"userId\":" + author.id() + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.likesCount").value(1));
        mvc.perform(delete(item + "/likes").session(own.session()).header(own.header(), own.value()).param("userId", other.id().toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.likesCount").value(1));
        mvc.perform(get(collection)).andExpect(status().isOk()).andExpect(jsonPath("$[0].likedByMe").value(false))
                .andExpect(jsonPath("$[0].canEdit").value(false)).andExpect(jsonPath("$[0].author.email").doesNotExist());
        mvc.perform(get(collection).session(stranger.session())).andExpect(jsonPath("$[0].likedByMe").value(true));
        mvc.perform(delete(item).session(own.session()).header(own.header(), own.value())).andExpect(status().isNoContent());
        for (var mutation : List.of(patch(item), post(item + "/likes"), delete(item + "/likes"))) {
            mvc.perform(mutation.session(own.session()).header(own.header(), own.value()).contentType("application/json")
                            .content("{\"text\":\"bad\"}"))
                    .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("COMMENT_DELETED"));
        }
        mvc.perform(post(collection).session(stranger.session()).header(stranger.header(), stranger.value())
                        .contentType("application/json").content("{\"text\":\"reply\",\"parentId\":" + id + "}"))
                .andExpect(status().isConflict());
    }
}
