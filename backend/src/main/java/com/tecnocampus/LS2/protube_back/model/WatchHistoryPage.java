package com.tecnocampus.LS2.protube_back.model;

import java.time.LocalDateTime;
import java.util.List;

public record WatchHistoryPage(List<Item> content, int page, int size, boolean hasNext, long totalElements) {
    public record Item(Long videoId, String videoTitle, String thumbnailUrl, LocalDateTime lastPlayedAt) {}
}
