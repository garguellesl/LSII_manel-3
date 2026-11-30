package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.CreateVideoRequest;
import com.tecnocampus.LS2.protube_back.model.RegisterRequest;
import com.tecnocampus.LS2.protube_back.model.WatchHistoryRequest;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;

@Transactional
class WatchHistoryServiceIntegrationTest extends PostgreSqlIntegrationTest {

    @Autowired
    UserService userService;

    @Autowired
    VideoService videoService;

    @Autowired
    WatchHistoryService history;

    @Test
    void removingOwnHistoryEntryNeverAffectsAnotherUsersEntryForTheSameVideo() {
        Long ownerAndVideoOwner = userService.register(new RegisterRequest(
                "history-owner@example.test", "history-owner", "History", "Owner", "password123")).id();
        Long videoId = videoService.createVideo(new CreateVideoRequest(
                "Shared video", "", "shared-history.mp4", null, 0, ownerAndVideoOwner, java.util.List.of())).id();

        Long viewerA = userService.register(new RegisterRequest(
                "history-viewer-a@example.test", "history-viewer-a", "Viewer", "A", "password123")).id();
        Long viewerB = userService.register(new RegisterRequest(
                "history-viewer-b@example.test", "history-viewer-b", "Viewer", "B", "password123")).id();

        videoService.recordWatch(videoId, new WatchHistoryRequest(viewerA, 1));
        videoService.recordWatch(videoId, new WatchHistoryRequest(viewerB, 1));

        assertEquals(1, history.getOwnHistory(viewerA, 0, 24).content().size());
        assertEquals(1, history.getOwnHistory(viewerB, 0, 24).content().size());

        history.removeFromHistory(viewerA, videoId);

        assertEquals(0, history.getOwnHistory(viewerA, 0, 24).content().size());
        // B's own entry for the very same video is untouched by A's removal.
        var remaining = history.getOwnHistory(viewerB, 0, 24).content();
        assertEquals(1, remaining.size());
        assertEquals(videoId, remaining.getFirst().videoId());
    }
}
