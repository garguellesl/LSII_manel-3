package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.WatchHistoryPage;
import com.tecnocampus.LS2.protube_back.repositories.WatchHistoryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WatchHistoryServiceTest {
    @Test
    void mapsProjectionFieldsAndPreservesPagination() {
        var history = mock(WatchHistoryRepository.class);
        var withImage = mock(WatchHistoryRepository.LatestView.class);
        var withoutImage = mock(WatchHistoryRepository.LatestView.class);
        var page = PageRequest.of(1, 2);
        var lastPlayed = LocalDateTime.of(2026, 11, 30, 12, 0);
        when(withImage.getVideoId()).thenReturn(4L);
        when(withImage.getVideoTitle()).thenReturn("Four");
        when(withImage.getThumbnailPath()).thenReturn("a\\thumb.webp");
        when(withImage.getLastPlayedAt()).thenReturn(lastPlayed);
        when(withoutImage.getVideoId()).thenReturn(7L);
        when(withoutImage.getVideoTitle()).thenReturn("Seven");
        when(withoutImage.getLastPlayedAt()).thenReturn(lastPlayed.minusDays(1));
        when(history.findLatestPerVideoPage(3L, page))
                .thenReturn(new PageImpl<>(List.of(withImage, withoutImage), page, 5));

        var expected = new WatchHistoryPage(List.of(
                new WatchHistoryPage.Item(4L, "Four", "/media/a/thumb.webp", lastPlayed),
                new WatchHistoryPage.Item(7L, "Seven", null, lastPlayed.minusDays(1))), 1, 2, true, 5);
        assertEquals(expected, new WatchHistoryService(history).getOwnHistory(3L, 1, 2));
    }

    @Test
    void removalDelegatesToIdempotentRepositoryDelete() {
        var history = mock(WatchHistoryRepository.class);
        new WatchHistoryService(history).removeFromHistory(3L, 9L);
        verify(history).deleteByUserIdAndVideoId(3L, 9L);
    }
}
