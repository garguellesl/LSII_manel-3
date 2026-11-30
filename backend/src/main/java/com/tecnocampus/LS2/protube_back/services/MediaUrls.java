package com.tecnocampus.LS2.protube_back.services;

final class MediaUrls {
    private MediaUrls() {
    }

    static String thumbnail(String path) {
        return path == null || path.isBlank() ? null : "/media/" + path.replace('\\', '/');
    }
}
