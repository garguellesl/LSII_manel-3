package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.WatchHistoryPage;
import com.tecnocampus.LS2.protube_back.repositories.WatchHistoryRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WatchHistoryService {
    private final WatchHistoryRepository history;

    public WatchHistoryService(WatchHistoryRepository history) {
        this.history = history;
    }

    @Transactional(readOnly = true)
    public WatchHistoryPage getOwnHistory(Long userId, int page, int size) {
        var result = history.findLatestPerVideoPage(userId, PageRequest.of(page, size)).map(this::toItem);
        return new WatchHistoryPage(result.getContent(), result.getNumber(), result.getSize(),
                result.hasNext(), result.getTotalElements());
    }

    // Idempotent: removing an unknown or already-removed pair deletes zero rows, never an error.
    @Transactional
    public void removeFromHistory(Long userId, Long videoId) {
        history.deleteByUserIdAndVideoId(userId, videoId);
    }

    private WatchHistoryPage.Item toItem(WatchHistoryRepository.LatestView view) {
        return new WatchHistoryPage.Item(view.getVideoId(), view.getVideoTitle(),
                MediaUrls.thumbnail(view.getThumbnailPath()), view.getLastPlayedAt());
    }
}
