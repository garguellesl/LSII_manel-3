package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.WatchLaterPage;
import com.tecnocampus.LS2.protube_back.services.ResourceNotFoundException;
import com.tecnocampus.LS2.protube_back.services.WatchLaterService;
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

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class WatchLaterControllerTest {
    private static final String PATH = "/api/users/me/watch-later";

    @Mock WatchLaterService watchLater;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new WatchLaterController(watchLater))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    @Test
    void defaultsToOwnFirstPageAndDisablesCaching() throws Exception {
        var savedAt = LocalDateTime.of(2026, 11, 30, 9, 30);
        when(watchLater.getOwnSaved(3L, 0, 24)).thenReturn(new WatchLaterPage(
                List.of(new WatchLaterPage.Item(17L, "Saved", "/media/thumb.webp", savedAt)), 0, 24, false, 1));

        mvc.perform(get(PATH).principal(() -> "3").param("userId", "9"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.page").value(0)).andExpect(jsonPath("$.size").value(24))
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.hasNext").value(false))
                .andExpect(jsonPath("$.content[0].videoId").value(17))
                .andExpect(jsonPath("$.content[0].videoTitle").value("Saved"))
                .andExpect(jsonPath("$.content[0].thumbnailUrl").value("/media/thumb.webp"));
    }

    @ParameterizedTest
    @CsvSource({"-1,24", "0,0", "0,101", "2147483647,100", "bad,24"})
    void rejectsInvalidPagingBeforeCallingService(String page, String size) throws Exception {
        mvc.perform(get(PATH).principal(() -> "3").param("page", page).param("size", size))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(watchLater);
    }

    @Test
    void savingIsAlwaysScopedToThePrincipalAndReturnsNoContent() throws Exception {
        mvc.perform(put(PATH + "/42").principal(() -> "3"))
                .andExpect(status().isNoContent());
        verify(watchLater).save(3L, 42L);
    }

    @Test
    void savingAnUnknownVideoReturnsNotFound() throws Exception {
        doThrow(new ResourceNotFoundException("Video not found")).when(watchLater).save(3L, 999L);
        mvc.perform(put(PATH + "/999").principal(() -> "3"))
                .andExpect(status().isNotFound());
    }

    @Test
    void repeatingTheSameSaveStillReturnsNoContent() throws Exception {
        mvc.perform(put(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        mvc.perform(put(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        verify(watchLater, times(2)).save(3L, 42L);
    }

    @Test
    void removalIsAlwaysScopedToThePrincipalAndIdempotent() throws Exception {
        mvc.perform(delete(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        mvc.perform(delete(PATH + "/42").principal(() -> "3")).andExpect(status().isNoContent());
        verify(watchLater, times(2)).remove(3L, 42L);
    }
}
