package com.tecnocampus.LS2.protube_back.services;

import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

public final class VideoObjectKey {
    public static final String UUID_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    public static final String FILE_PATTERN = "video\\.mp4|thumbnail\\.(?:jpg|png)";
    private static final Pattern KEY = Pattern.compile("uploads/(" + UUID_PATTERN + ")/(" + FILE_PATTERN + ")");

    private VideoObjectKey() {}

    public static boolean valid(String key) {
        return key != null && KEY.matcher(key).matches();
    }

    public static String video(UUID id) {
        return "uploads/" + id + "/video.mp4";
    }

    public static List<String> files(UUID id) {
        return List.of(video(id), "uploads/" + id + "/thumbnail.jpg", "uploads/" + id + "/thumbnail.png");
    }

    public static UUID id(String key) {
        var match = KEY.matcher(key);
        if (!match.matches()) throw new IllegalArgumentException("Invalid video object key");
        return UUID.fromString(match.group(1));
    }
}
