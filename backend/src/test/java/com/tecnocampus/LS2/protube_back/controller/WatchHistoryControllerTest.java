package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.WatchHistoryPage;
import com.tecnocampus.LS2.protube_back.services.WatchHistoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class WatchHistoryControllerTest {
    private static final String PATH = "/api/users/me/watch-history";

    @Mock WatchHistoryService watchHistory;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new WatchHistoryController(watchHistory))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    @Test
    void defaultsToOwnFirstPageAndDisablesCaching() throws Exception {
        var lastPlayed = LocalDateTime.of(2026, 11, 30, 9, 30);
        when(watchHistory.getOwnHistory(3L, 0, 24)).thenReturn(new WatchHistoryPage(
                List.of(new WatchHistoryPage.Item(17L, "Watched", "/media/thumb.webp", lastPlayed)), 0, 24, false, 1));

        mvc.perform(get(PATH).principal(() -> "3").param("userId", "9"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.page").value(0)).andExpect(jsonPath("$.size").value(24))
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.hasNext").value(false))
                .andExpect(jsonPath("$.content[0].videoId").value(17))
                .andExpect(jsonPath("$.content[0].videoTitle").value("Watched"))
                .andExpect(jsonPath("$.content[0].thumbnailUrl").value("/media/thumb.webp"));
    }

    @ParameterizedTest
    @CsvSource({"-1,24", "0,0", "0,101", "2147483647,100", "bad,24"})
    void rejectsInvalidPagingBeforeCallingService(String page, String size) throws Exception {
        mvc.perform(get(PATH).principal(() -> "3").param("page", page).param("size", size))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(watchHistory);
    }

    @Test
    void removalIsAlwaysScopedToThePrincipalAndReturnsNoContent() throws Exception {
        mvc.perform(delete(PATH + "/42").principal(() -> "3"))
                .andExpect(status().isNoContent());
        verify(watchHistory).removeFromHistory(3L, 42L);
    }

    @Test
    void repeatingRemovalStillReturnsNoContent() throws Exception {
        mvc.perform(delete(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        mvc.perform(delete(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        verify(watchHistory, org.mockito.Mockito.times(2)).removeFromHistory(3L, 42L);
    }
}
