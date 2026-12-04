package com.tecnocampus.LS2.protube_back.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.tecnocampus.LS2.protube_back.ProtubeBackApplication;
import com.tecnocampus.LS2.protube_back.support.UploadFixtures;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import org.testcontainers.containers.PostgreSQLContainer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.CookieManager;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class SharedVideoProductionTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    @TempDir Path temp;

    @Test
    void publishesFromAAndPlaysFromBWithAnEmptyDiskAndARestrictedDatabaseUser() throws Exception {
        byte[] video = Files.readAllBytes(Path.of("../videos/25.mp4"));
        byte[] thumbnail = UploadFixtures.image("png").getBytes();
        try (var remote = new StorageServer();
             var postgres = new PostgreSQLContainer<>("postgres:16-alpine")) {
            postgres.start();
            Path storeA = Files.createDirectory(temp.resolve("a"));
            Path storeB = Files.createDirectory(temp.resolve("b"));
            var staging = new MediaStorageService(new MockEnvironment().withProperty("pro_tube.store.dir", storeA.toString()));
            UUID interrupted = staging.begin();
            staging.markSharedPublication(interrupted);
            remote.objects.put(VideoObjectKey.video(interrupted), video);
            final JsonNode published;
            try (var a = start(postgres, remote, storeA, false)) {
                assertTrue(remote.objects.isEmpty());
                assertTrue(staging.pendingIds().isEmpty());
                var admin = a.getBean(JdbcTemplate.class);
                createProfessorRole(admin);
                var origin = new Client(a);
                assertEquals(50_000_000, origin.json(origin.call("GET", "/api/categories")).path("videoLimitBytes").asInt());
                origin.register("reader-a");
                remote.failThumbnail.set(true);
                assertEquals(507, origin.upload("Failed upload", video, thumbnail).statusCode());
                assertEquals(0L, admin.queryForObject("select count(*) from videos", Long.class));
                assertTrue(remote.objects.isEmpty());
                assertTrue(a.getBean(MediaStorageService.class).pendingIds().isEmpty());

                remote.failThumbnail.set(false);
                var result = origin.upload("Uploaded from A", video, thumbnail);
                assertEquals(201, result.statusCode(), origin.body(result));
                published = origin.json(result);
                assertEquals(2, remote.objects.size());
                assertTrue(Files.notExists(storeA.resolve(published.path("videoUrl").asText().substring(7))));
            }

            try (var b = start(postgres, remote, storeB, true)) {
                var professor = new Client(b);
                var id = published.path("id").asLong();
                var videoUrl = published.path("videoUrl").asText();
                var imageUrl = published.path("thumbnailUrl").asText();
                assertEquals(id, professor.json(professor.call("GET", "/api/videos")).path("content").get(0).path("id").asLong());
                assertEquals(videoUrl, professor.json(professor.call("GET", "/api/videos/" + id)).path("videoUrl").asText());
                var image = professor.call("GET", imageUrl);
                assertEquals(200, image.statusCode());
                assertArrayEquals(thumbnail, image.body());
                var whole = professor.call("GET", videoUrl);
                assertEquals(200, whole.statusCode());
                assertArrayEquals(video, whole.body());
                var head = professor.call("HEAD", videoUrl);
                assertEquals(200, head.statusCode());
                assertEquals(video.length, head.headers().firstValueAsLong("Content-Length").orElseThrow());
                assertEquals(0, head.body().length);
                var seek = professor.send(professor.request(videoUrl).header("Range", "bytes=521-1023").GET().build());
                assertEquals(206, seek.statusCode());
                assertEquals("bytes 521-1023/" + video.length, seek.headers().firstValue("Content-Range").orElseThrow());
                assertArrayEquals(Arrays.copyOfRange(video, 521, 1024), seek.body());
                var unsatisfiable = professor.send(professor.request(videoUrl).header("Range", "bytes=99999999-").GET().build());
                assertEquals(416, unsatisfiable.statusCode());
                assertEquals("bytes */" + video.length, unsatisfiable.headers().firstValue("Content-Range").orElseThrow());

                if ("1".equals(System.getenv("PROTUBE_VERIFY_SHARED_BROWSER"))) {
                    Path browserLog = temp.resolve("chromium.log");
                    var browser = new ProcessBuilder("node", "../e2e/shared-media-check.mjs", professor.base, videoUrl, imageUrl)
                            .redirectErrorStream(true).redirectOutput(browserLog.toFile()).start();
                    if (!browser.waitFor(50, TimeUnit.SECONDS)) {
                        browser.destroyForcibly();
                        fail("Chromium did not finish in time");
                    }
                    String output = Files.readString(browserLog);
                    assertEquals(0, browser.exitValue(), output);
                    System.out.print(output);
                }

                String orphan = "uploads/" + UUID.randomUUID() + "/video.mp4";
                remote.objects.put(orphan, video);
                assertEquals(404, professor.call("GET", "/media/" + orphan).statusCode());
                professor.register("reader-b");
                byte[] tooLarge = new byte[50_000_001];
                assertEquals(413, professor.upload("Too large", tooLarge, null).statusCode());
                assertEquals(201, professor.upload("Uploaded from B", video, null).statusCode());
                assertEquals(403, professor.change("DELETE", "/api/videos/" + id).statusCode());
                professor.login("reader-a");

                remote.failDelete.set(true);
                assertEquals(204, professor.change("DELETE", "/api/videos/" + id).statusCode());
                var cleanup = b.getBean(SharedMediaCleanup.class);
                cleanup.deletePending();
                assertTrue(remote.objects.containsKey(videoUrl.substring(7)));
                assertEquals(404, professor.call("GET", videoUrl).statusCode());
                remote.failDelete.set(false);
                remote.ignoreDelete.set(true);
                cleanup.deletePending();
                assertTrue(remote.objects.containsKey(videoUrl.substring(7)));
                remote.ignoreDelete.set(false);
                cleanup.deletePending();
                assertFalse(remote.objects.containsKey(videoUrl.substring(7)));
                assertFalse(remote.objects.containsKey(imageUrl.substring(7)));
                assertArrayEquals(video, remote.objects.get(orphan));
            }
        }
    }

    private ServletWebServerApplicationContext start(PostgreSQLContainer<?> db, StorageServer remote,
                                                       Path store, boolean restricted) {
        return (ServletWebServerApplicationContext) new SpringApplicationBuilder(ProtubeBackApplication.class, FakeStorageConfig.class)
                .run("--spring.profiles.active=prod", "--server.port=0",
                        "--spring.datasource.url=" + db.getJdbcUrl() + (db.getJdbcUrl().contains("?") ? "&" : "?") + "currentSchema=protube",
                        "--spring.datasource.username=" + (restricted ? "professor" : db.getUsername()),
                        "--spring.datasource.password=" + (restricted ? "isolated-test-only" : db.getPassword()),
                        "--spring.flyway.default-schema=protube", "--spring.flyway.schemas=protube",
                        "--spring.jpa.properties.hibernate.default_schema=protube",
                        "--pro_tube.store.dir=" + store, "--pro_tube.load_initial_data=false",
                        "--pro_tube.shared-storage.enabled=true", "--ENV_PROTUBE_DB_USER=postgres.abcdefghijklmnopqrst",
                        "--SUPABASE_PUBLISHABLE_KEY=synthetic-key", "--SUPABASE_STORAGE_PASSWORD=synthetic-password",
                        "--test.storage.url=" + remote.url());
    }

    private void createProfessorRole(JdbcTemplate admin) {
        admin.execute("create role professor login password 'isolated-test-only'");
        admin.execute("grant usage on schema protube to professor");
        admin.execute("grant select,insert,update,delete on all tables in schema protube to professor");
        admin.execute("revoke insert,update,delete on protube.flyway_schema_history from professor");
        admin.execute("grant usage,select on all sequences in schema protube to professor");
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class FakeStorageConfig {
        @Bean @Primary
        SharedVideoStorage fakeStorage(Environment env) {
            return new SharedVideoStorage(URI.create(env.getRequiredProperty("test.storage.url")), "synthetic-key",
                    "synthetic-password", JSON);
        }
    }

    private static final class Client {
        private final HttpClient http = HttpClient.newBuilder().cookieHandler(new CookieManager())
                .connectTimeout(Duration.ofSeconds(10)).build();
        private final String base;

        Client(ServletWebServerApplicationContext app) {
            base = "http://127.0.0.1:" + app.getWebServer().getPort();
        }

        HttpRequest.Builder request(String path) {
            return HttpRequest.newBuilder(URI.create(base + path)).timeout(Duration.ofSeconds(30));
        }

        HttpResponse<byte[]> send(HttpRequest r) throws Exception {
            return http.send(r, HttpResponse.BodyHandlers.ofByteArray());
        }

        HttpResponse<byte[]> call(String method, String path) throws Exception {
            return send(request(path).method(method, HttpRequest.BodyPublishers.noBody()).build());
        }

        String body(HttpResponse<byte[]> response) {
            return new String(response.body(), StandardCharsets.UTF_8);
        }

        JsonNode json(HttpResponse<byte[]> response) throws IOException {
            return JSON.readTree(response.body());
        }

        private HttpRequest.Builder mutation(String path) throws Exception {
            var csrf = json(call("GET", "/api/auth/csrf"));
            return request(path).header(csrf.path("headerName").asText(), csrf.path("token").asText());
        }

        void register(String name) throws Exception {
            var result = send(mutation("/api/auth/register").header("Content-Type", "application/json").POST(
                    HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(Map.of("email", name + "@example.test",
                            "accountName", name, "firstName", "Test", "lastName", "Reader", "password", "test-password123")))).build());
            assertEquals(201, result.statusCode(), body(result));
        }

        void login(String name) throws Exception {
            var result = send(mutation("/api/auth/login").header("Content-Type", "application/json").POST(
                    HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(Map.of(
                            "email", name + "@example.test", "password", "test-password123")))).build());
            assertEquals(200, result.statusCode(), body(result));
        }

        HttpResponse<byte[]> change(String method, String path) throws Exception {
            return send(mutation(path).method(method, HttpRequest.BodyPublishers.noBody()).build());
        }

        HttpResponse<byte[]> upload(String title, byte[] video, byte[] image) throws Exception {
            String boundary = "protube-test-" + UUID.randomUUID();
            var out = new ByteArrayOutputStream();
            part(out, boundary, "metadata", null, "application/json",
                    JSON.writeValueAsBytes(Map.of("title", title, "description", "", "category", "Music",
                            "audience", "NOT_CHILDREN")));
            part(out, boundary, "video", "video.mp4", "video/mp4", video);
            if (image != null) part(out, boundary, "thumbnail", "thumbnail.png", "image/png", image);
            out.writeBytes(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return send(mutation("/api/videos").header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(out.toByteArray())).build());
        }

        private void part(ByteArrayOutputStream out, String boundary, String name, String file, String type, byte[] data) {
            String headers = "--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\""
                    + (file == null ? "" : "; filename=\"" + file + "\"") + "\r\nContent-Type: " + type + "\r\n\r\n";
            out.writeBytes(headers.getBytes(StandardCharsets.UTF_8));
            out.writeBytes(data);
            out.writeBytes(new byte[]{13, 10});
        }
    }

    private static final class StorageServer implements AutoCloseable {
        private static final String WRITE = "/storage/v1/object/protube-media";
        private static final String READ = "/storage/v1/object/authenticated/protube-media/";
        private final HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        private final Map<String, byte[]> objects = new ConcurrentHashMap<>();
        private final AtomicBoolean failThumbnail = new AtomicBoolean();
        private final AtomicBoolean failDelete = new AtomicBoolean();
        private final AtomicBoolean ignoreDelete = new AtomicBoolean();

        StorageServer() throws IOException {
            server.createContext("/", this::handle);
            server.start();
        }

        String url() {
            return "http://127.0.0.1:" + server.getAddress().getPort();
        }

        private void handle(HttpExchange exchange) throws IOException {
            try (exchange) {
                String path = exchange.getRequestURI().getPath();
                String method = exchange.getRequestMethod();
                if (path.equals("/auth/v1/token") && "synthetic-key".equals(exchange.getRequestHeaders().getFirst("apikey"))) {
                    var auth = JSON.readTree(exchange.getRequestBody());
                    if ("synthetic-password".equals(auth.path("password").asText())
                            && "protube-storage@protube.local".equals(auth.path("email").asText())) {
                        reply(exchange, 200, "{\"access_token\":\"isolated-token\",\"expires_in\":3600}");
                    } else reply(exchange, 400, "");
                } else if (!"Bearer isolated-token".equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                    reply(exchange, 401, "");
                } else if ("POST".equals(method) && path.startsWith(WRITE + "/")) {
                    String key = path.substring(WRITE.length() + 1);
                    byte[] bytes = exchange.getRequestBody().readAllBytes();
                    if (failThumbnail.get() && key.endsWith(".png")) reply(exchange, 507, "{\"code\":\"StorageQuotaExceeded\"}");
                    else if (!"false".equals(exchange.getRequestHeaders().getFirst("x-upsert"))
                            || objects.putIfAbsent(key, bytes) != null) reply(exchange, 409, "");
                    else reply(exchange, 200, "{}");
                } else if ("DELETE".equals(method) && path.equals(WRITE)) {
                    var body = JSON.readTree(exchange.getRequestBody());
                    if (failDelete.get()) reply(exchange, 503, "");
                    else {
                        if (!ignoreDelete.get()) body.path("prefixes").forEach(key -> objects.remove(key.asText()));
                        reply(exchange, 200, "[]");
                    }
                } else if (path.startsWith(READ)) {
                    serve(exchange, objects.get(path.substring(READ.length())));
                } else {
                    reply(exchange, 404, "");
                }
            }
        }

        private static void serve(HttpExchange exchange, byte[] bytes) throws IOException {
            if (bytes == null) {
                reply(exchange, 404, "");
                return;
            }
            boolean head = "HEAD".equals(exchange.getRequestMethod());
            String range = exchange.getRequestHeaders().getFirst("Range");
            if (head) {
                exchange.getResponseHeaders().set("Content-Length", Integer.toString(bytes.length));
                exchange.sendResponseHeaders(200, -1);
            } else if (range == null) {
                exchange.sendResponseHeaders(200, bytes.length);
                exchange.getResponseBody().write(bytes);
            } else {
                String[] parts = range.substring(6).split("-", -1);
                int start = parts[0].isEmpty() ? Math.max(0, bytes.length - Integer.parseInt(parts[1])) : Integer.parseInt(parts[0]);
                int end = parts[1].isEmpty() || parts[0].isEmpty() ? bytes.length - 1
                        : Math.min(bytes.length - 1, Integer.parseInt(parts[1]));
                if (start > end) {
                    exchange.getResponseHeaders().set("Content-Range", "bytes */" + bytes.length);
                    exchange.sendResponseHeaders(416, -1);
                    return;
                }
                exchange.getResponseHeaders().set("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length);
                exchange.sendResponseHeaders(206, end - start + 1L);
                exchange.getResponseBody().write(bytes, start, end - start + 1);
            }
        }

        private static void reply(HttpExchange exchange, int status, String value) throws IOException {
            byte[] body = value.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, body.length == 0 ? -1 : body.length);
            if (body.length > 0) exchange.getResponseBody().write(body);
        }

        public void close() {
            server.stop(0);
        }
    }
}
