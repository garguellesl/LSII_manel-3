package com.tecnocampus.LS2.protube_back.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@ConditionalOnProperty(name = "pro_tube.shared-storage.enabled", havingValue = "true")
public class SharedVideoStorage {
    public static final long VIDEO_LIMIT = 50_000_000;
    private static final String BUCKET = "/storage/v1/object/protube-media";
    private static final String AUTHENTICATED_BUCKET = "/storage/v1/object/authenticated/protube-media/";
    private static final String EMAIL = "protube-storage@protube.local";
    private static final Pattern POOLER_USER = Pattern.compile("[^.]+\\.([a-z0-9]{20})");

    private final URI project;
    private final String key;
    private final String password;
    private final ObjectMapper json;
    private Token token;

    @Autowired
    public SharedVideoStorage(Environment environment, ObjectMapper json) {
        this(projectUrl(environment.getRequiredProperty("ENV_PROTUBE_DB_USER")),
                environment.getRequiredProperty("SUPABASE_PUBLISHABLE_KEY"),
                environment.getRequiredProperty("SUPABASE_STORAGE_PASSWORD"), json);
    }

    SharedVideoStorage(URI project, String key, String password, ObjectMapper json) {
        if (key.isBlank() || password.isBlank()) {
            throw new IllegalArgumentException("Supabase Storage requires a publishable key and a storage password");
        }
        this.project = project;
        this.key = key;
        this.password = password;
        this.json = json;
    }

    static URI projectUrl(String poolerUser) {
        var match = POOLER_USER.matcher(poolerUser);
        if (!match.matches()) throw new IllegalArgumentException("Supabase Storage requires a Session pooler username (role.project-ref)");
        return URI.create("https://" + match.group(1) + ".supabase.co");
    }

    public void put(String object, Path file, String type) throws IOException {
        requireKey(object);
        var connection = request("POST", BUCKET + "/" + object, Map.of(
                "Content-Type", type, "x-upsert", "false", "Cache-Control", "no-store"), null, file);
        try {
            int status = connection.getResponseCode();
            if (status >= 200 && status < 300) return;
            String error = errorCode(connection);
            if (status == 507 || "StorageQuotaExceeded".equals(error) || "QuotaExceeded".equals(error)) {
                throw new UploadException(507, "Shared storage quota exceeded");
            }
            if (status == 413 || "EntityTooLarge".equals(error) || "PayloadTooLarge".equals(error)) {
                throw new UploadException(413, "File exceeds the shared storage limit");
            }
            throw new IOException("Storage upload failed (HTTP " + status + ")");
        } finally {
            connection.disconnect();
        }
    }

    public void delete(UUID id) throws IOException {
        var files = VideoObjectKey.files(id);
        byte[] body = json.writeValueAsBytes(Map.of("prefixes", files));
        var connection = request("DELETE", BUCKET, Map.of("Content-Type", "application/json"), body, null);
        try {
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) throw new IOException("Storage cleanup failed (HTTP " + status + ")");
        } finally {
            connection.disconnect();
        }
        // Storage can return success for a batch containing objects the account could not remove.
        for (String file : files) {
            try (var result = download(file, "HEAD", null)) {
                if (result.status() != 404) throw new IOException("Shared media remains after cleanup");
            }
        }
    }

    public Download download(String object, String method, String range) throws IOException {
        requireKey(object);
        var connection = request(method, AUTHENTICATED_BUCKET + object, range == null ? Map.of() : Map.of("Range", range),
                null, null);
        try {
            int status = connection.getResponseCode();
            if (status == 404 || (status == 400 && "NoSuchKey".equals(errorCode(connection)))) status = 404;
            if (status != 200 && status != 206 && status != 404 && status != 416) {
                throw new IOException("Storage download failed (HTTP " + status + ")");
            }
            return new Download(connection, status);
        } catch (IOException | RuntimeException error) {
            connection.disconnect();
            throw error;
        }
    }

    private HttpURLConnection request(String method, String path, Map<String, String> headers, byte[] body, Path file)
            throws IOException {
        String bearer = accessToken();
        var connection = send(method, path, headers, body, file, bearer);
        try {
            if (connection.getResponseCode() != 401) return connection;
        } catch (IOException | RuntimeException error) {
            connection.disconnect();
            throw error;
        }
        connection.disconnect();
        invalidate(bearer);
        return send(method, path, headers, body, file, accessToken());
    }

    private synchronized String accessToken() throws IOException {
        if (token != null && Instant.now().isBefore(token.renewAt())) return token.value();
        byte[] body = json.writeValueAsBytes(Map.of("email", EMAIL, "password", password));
        var connection = send("POST", "/auth/v1/token?grant_type=password", Map.of("Content-Type", "application/json"),
                body, null, null);
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Storage account authentication failed");
            JsonNode result;
            try (var input = connection.getInputStream()) {
                result = json.readTree(input.readNBytes(64 * 1024));
            }
            if (result == null) throw new IOException("Storage account returned an empty session");
            String value = result.path("access_token").asText();
            long seconds = result.path("expires_in").asLong();
            if (value.isBlank() || seconds <= 0) throw new IOException("Storage account returned an invalid session");
            token = new Token(value, Instant.now().plusSeconds(Math.max(1, seconds - 30)));
            return value;
        } catch (com.fasterxml.jackson.core.JsonProcessingException error) {
            throw new IOException("Storage account returned an invalid session");
        } finally {
            connection.disconnect();
        }
    }

    private synchronized void invalidate(String bearer) {
        if (token != null && token.value().equals(bearer)) token = null;
    }

    private HttpURLConnection send(String method, String path, Map<String, String> headers, byte[] body, Path file,
                                   String bearer) throws IOException {
        var connection = (HttpURLConnection) project.resolve(path).toURL().openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(10_000);
        connection.setReadTimeout(60_000);
        connection.setRequestMethod(method);
        connection.setRequestProperty("apikey", key);
        if (bearer != null) connection.setRequestProperty("Authorization", "Bearer " + bearer);
        headers.forEach(connection::setRequestProperty);
        try {
            if (body != null || file != null) {
                connection.setDoOutput(true);
                connection.setFixedLengthStreamingMode(file == null ? body.length : Files.size(file));
                try (var out = connection.getOutputStream()) {
                    if (file != null) Files.copy(file, out);
                    else out.write(body);
                }
            }
            return connection;
        } catch (IOException | RuntimeException error) {
            connection.disconnect();
            throw error;
        }
    }

    private String errorCode(HttpURLConnection connection) {
        try (var stream = connection.getErrorStream()) {
            if (stream == null) return "";
            JsonNode node = json.readTree(stream.readNBytes(4096));
            return node == null ? "" : node.path("code").asText(node.path("error").asText());
        } catch (IOException ignored) {
            return "";
        }
    }

    private static void requireKey(String object) {
        if (!VideoObjectKey.valid(object)) throw new IllegalArgumentException("Invalid video object key");
    }

    private record Token(String value, Instant renewAt) {}

    public record Download(HttpURLConnection connection, int status) implements AutoCloseable {
        @Override
        public void close() {
            connection.disconnect();
        }
    }
}
