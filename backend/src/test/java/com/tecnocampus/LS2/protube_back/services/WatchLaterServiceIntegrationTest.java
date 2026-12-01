package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.entities.WatchLater;
import com.tecnocampus.LS2.protube_back.model.CreateVideoRequest;
import com.tecnocampus.LS2.protube_back.model.RegisterRequest;
import com.tecnocampus.LS2.protube_back.repositories.UserAccountRepository;
import com.tecnocampus.LS2.protube_back.repositories.VideoRepository;
import com.tecnocampus.LS2.protube_back.repositories.WatchLaterRepository;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

@Transactional
class WatchLaterServiceIntegrationTest extends PostgreSqlIntegrationTest {

    @Autowired
    UserService userService;

    @Autowired
    VideoService videoService;

    @Autowired
    WatchLaterService watchLater;

    @Autowired
    WatchLaterRepository watchLaterRepository;

    @Autowired
    UserAccountRepository userAccountRepository;

    @Autowired
    VideoRepository videoRepository;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void repeatedAddKeepsASingleRowAndItsOriginalCreatedAt() {
        Long userId = registerUser("watch-later-repeat");
        Long videoId = createVideo(userId, "watch-later-repeat.mp4");

        watchLater.save(userId, videoId);
        LocalDateTime firstCreatedAt = createdAt(userId, videoId);

        watchLater.save(userId, videoId);
        watchLater.save(userId, videoId);

        assertEquals(1L, jdbc.queryForObject(
                "select count(*) from watch_later where user_id=? and video_id=?", Long.class, userId, videoId));
        assertEquals(firstCreatedAt, createdAt(userId, videoId));
    }

    @Test
    void savingAnUnknownVideoThrowsWithoutWritingAnyRow() {
        Long userId = registerUser("watch-later-unknown");
        assertThrows(ResourceNotFoundException.class, () -> watchLater.save(userId, 9999999L));
        assertEquals(0L, jdbc.queryForObject("select count(*) from watch_later where user_id=?", Long.class, userId));
    }

    @Test
    void deletingTheVideoCascadesItsWatchLaterRowButLeavesOtherRowsAlone() {
        Long userId = registerUser("watch-later-cascade");
        Long deleted = createVideo(userId, "watch-later-cascade-deleted.mp4");
        Long kept = createVideo(userId, "watch-later-cascade-kept.mp4");
        watchLater.save(userId, deleted);
        watchLater.save(userId, kept);

        videoService.deleteVideo(deleted, userId);

        assertEquals(0L, jdbc.queryForObject("select count(*) from watch_later where video_id=?", Long.class, deleted));
        assertEquals(1L, jdbc.queryForObject("select count(*) from watch_later where video_id=?", Long.class, kept));
    }

    @Test
    void ownPaginatedQueryOrdersNewestSavedFirstAndIsPrivateToTheOwner() {
        Long owner = registerUser("watch-later-owner");
        Long other = registerUser("watch-later-other");
        Long first = createVideo(owner, "watch-later-order-1.mp4");
        Long second = createVideo(owner, "watch-later-order-2.mp4");
        Long third = createVideo(owner, "watch-later-order-3.mp4");
        watchLater.save(owner, first);
        watchLater.save(owner, second);
        watchLater.save(owner, third);
        watchLater.save(other, first);

        // CURRENT_TIMESTAMP is frozen for the whole transaction in PostgreSQL, so three saves in
        // the same test transaction would otherwise land on the exact same created_at. Force
        // distinct, known save times, the same technique SessionSecurityTest's equivalent
        // liked-videos ordering test uses for the same reason.
        jdbc.update("update watch_later set created_at = timestamp '2026-01-01 00:00:01' where user_id=? and video_id=?",
                owner, first);
        jdbc.update("update watch_later set created_at = timestamp '2026-01-01 00:00:02' where user_id=? and video_id=?",
                owner, second);
        jdbc.update("update watch_later set created_at = timestamp '2026-01-01 00:00:03' where user_id=? and video_id=?",
                owner, third);

        var firstPage = watchLater.getOwnSaved(owner, 0, 2);
        assertEquals(3, firstPage.totalElements());
        assertEquals(List.of(third, second), firstPage.content().stream().map(i -> i.videoId()).toList());
        assertEquals(true, firstPage.hasNext());

        var secondPage = watchLater.getOwnSaved(owner, 1, 2);
        assertEquals(List.of(first), secondPage.content().stream().map(i -> i.videoId()).toList());
        assertEquals(false, secondPage.hasNext());

        // The other account only ever sees its own saved list, regardless of what the owner saved.
        var otherSaved = watchLater.getOwnSaved(other, 0, 24);
        assertEquals(1, otherSaved.totalElements());
        assertEquals(first, otherSaved.content().getFirst().videoId());
    }

    @Test
    void entityMappingRoundTripsAndTheUniqueConstraintAppliesEvenOutsideTheNativeUpsert() {
        Long userId = registerUser("watch-later-entity");
        Long videoId = createVideo(userId, "watch-later-entity.mp4");
        var user = userAccountRepository.findById(userId).orElseThrow();
        var video = videoRepository.findById(videoId).orElseThrow();

        watchLaterRepository.save(new WatchLater(video, user));
        watchLaterRepository.flush();

        WatchLater saved = watchLaterRepository.findAll().stream()
                .filter(w -> w.getUser().getId().equals(userId)).findFirst().orElseThrow();
        assertEquals(videoId, saved.getVideo().getId());
        assertEquals(userId, saved.getUser().getId());
        assertNotNull(saved.getId());
        assertNotNull(saved.getCreatedAt());

        // The UNIQUE(user_id, video_id) constraint is enforced by the schema itself, independent
        // of insertIfAbsent's own ON CONFLICT DO NOTHING guard.
        assertThrows(DataIntegrityViolationException.class, () -> {
            watchLaterRepository.save(new WatchLater(video, user));
            watchLaterRepository.flush();
        });
    }

    private Long registerUser(String name) {
        String unique = name + "-" + UUID.randomUUID();
        return userService.register(new RegisterRequest(
                unique + "@example.test", unique, "First", "Last", "password123")).id();
    }

    private Long createVideo(Long owner, String mediaPath) {
        return videoService.createVideo(new CreateVideoRequest(
                "Title", "", mediaPath + "-" + UUID.randomUUID(), null, 0, owner, List.of())).id();
    }

    private LocalDateTime createdAt(Long userId, Long videoId) {
        return jdbc.queryForObject(
                "select created_at from watch_later where user_id=? and video_id=?",
                LocalDateTime.class, userId, videoId);
    }
}
