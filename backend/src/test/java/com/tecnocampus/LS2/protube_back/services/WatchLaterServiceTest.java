package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.WatchLaterPage;
import com.tecnocampus.LS2.protube_back.repositories.VideoRepository;
import com.tecnocampus.LS2.protube_back.repositories.WatchLaterRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WatchLaterServiceTest {
    @Test
    void mapsProjectionFieldsAndPreservesPagination() {
        var repo = mock(WatchLaterRepository.class);
        var videos = mock(VideoRepository.class);
        var withImage = mock(WatchLaterRepository.SavedView.class);
        var withoutImage = mock(WatchLaterRepository.SavedView.class);
        var page = PageRequest.of(1, 2);
        var savedAt = LocalDateTime.of(2026, 11, 30, 12, 0);
        when(withImage.getVideoId()).thenReturn(4L);
        when(withImage.getVideoTitle()).thenReturn("Four");
        when(withImage.getThumbnailPath()).thenReturn("a\\thumb.webp");
        when(withImage.getSavedAt()).thenReturn(savedAt);
        when(withoutImage.getVideoId()).thenReturn(7L);
        when(withoutImage.getVideoTitle()).thenReturn("Seven");
        when(withoutImage.getSavedAt()).thenReturn(savedAt.minusDays(1));
        when(repo.findSaved(3L, page)).thenReturn(new PageImpl<>(List.of(withImage, withoutImage), page, 5));

        var expected = new WatchLaterPage(List.of(
                new WatchLaterPage.Item(4L, "Four", "/media/a/thumb.webp", savedAt),
                new WatchLaterPage.Item(7L, "Seven", null, savedAt.minusDays(1))), 1, 2, true, 5);
        assertEquals(expected, new WatchLaterService(repo, videos).getOwnSaved(3L, 1, 2));
    }

    @Test
    void savingAnUnknownVideoFailsBeforeTouchingTheWatchLaterTable() {
        var repo = mock(WatchLaterRepository.class);
        var videos = mock(VideoRepository.class);
        when(videos.existsById(99L)).thenReturn(false);
        assertThrows(ResourceNotFoundException.class, () -> new WatchLaterService(repo, videos).save(3L, 99L));
        verify(repo, never()).insertIfAbsent(3L, 99L);
    }

    @Test
    void savingAKnownVideoDelegatesToTheIdempotentInsert() {
        var repo = mock(WatchLaterRepository.class);
        var videos = mock(VideoRepository.class);
        when(videos.existsById(7L)).thenReturn(true);
        new WatchLaterService(repo, videos).save(3L, 7L);
        verify(repo).insertIfAbsent(3L, 7L);
    }

    @Test
    void removalDelegatesToTheIdempotentRepositoryDelete() {
        var repo = mock(WatchLaterRepository.class);
        var videos = mock(VideoRepository.class);
        new WatchLaterService(repo, videos).remove(3L, 7L);
        verify(repo).deleteByVideoIdAndUserId(7L, 3L);
    }

    @Test
    void stateCheckDelegatesToTheRepository() {
        var repo = mock(WatchLaterRepository.class);
        var videos = mock(VideoRepository.class);
        when(repo.existsByVideoIdAndUserId(7L, 3L)).thenReturn(true);
        assertEquals(true, new WatchLaterService(repo, videos).isSaved(3L, 7L));
    }
}
