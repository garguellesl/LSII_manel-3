package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.WatchLaterPage;
import com.tecnocampus.LS2.protube_back.repositories.VideoRepository;
import com.tecnocampus.LS2.protube_back.repositories.WatchLaterRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WatchLaterService {
    private final WatchLaterRepository watchLater;
    private final VideoRepository videos;

    public WatchLaterService(WatchLaterRepository watchLater, VideoRepository videos) {
        this.watchLater = watchLater;
        this.videos = videos;
    }

    @Transactional(readOnly = true)
    public WatchLaterPage getOwnSaved(Long userId, int page, int size) {
        var result = watchLater.findSaved(userId, PageRequest.of(page, size)).map(this::toItem);
        return new WatchLaterPage(result.getContent(), result.getNumber(), result.getSize(),
                result.hasNext(), result.getTotalElements());
    }

    // Idempotent: a repeat add keeps the original row (and its created_at) untouched.
    @Transactional
    public void save(Long userId, Long videoId) {
        if (!videos.existsById(videoId)) throw new ResourceNotFoundException("Video not found");
        watchLater.insertIfAbsent(userId, videoId);
    }

    // Idempotent: removing an unknown or already-removed pair deletes zero rows, never an error.
    @Transactional
    public void remove(Long userId, Long videoId) {
        watchLater.deleteByVideoIdAndUserId(videoId, userId);
    }

    @Transactional(readOnly = true)
    public boolean isSaved(Long userId, Long videoId) {
        return watchLater.existsByVideoIdAndUserId(videoId, userId);
    }

    private WatchLaterPage.Item toItem(WatchLaterRepository.SavedView view) {
        return new WatchLaterPage.Item(view.getVideoId(), view.getVideoTitle(),
                MediaUrls.thumbnail(view.getThumbnailPath()), view.getSavedAt());
    }
}
