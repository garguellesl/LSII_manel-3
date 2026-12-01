package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.WatchHistoryPage;
import com.tecnocampus.LS2.protube_back.services.WatchHistoryService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@RestController
public class WatchHistoryController {
    private final WatchHistoryService watchHistory;

    public WatchHistoryController(WatchHistoryService watchHistory) {
        this.watchHistory = watchHistory;
    }

    @GetMapping("/api/users/me/watch-history")
    public ResponseEntity<WatchHistoryPage> list(
            Principal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Expected page >= 0, size between 1 and 100 and a supported offset");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(watchHistory.getOwnHistory(Long.valueOf(principal.getName()), page, size));
    }

    @DeleteMapping("/api/users/me/watch-history/{videoId}")
    public ResponseEntity<Void> remove(@PathVariable Long videoId, Principal principal) {
        watchHistory.removeFromHistory(Long.valueOf(principal.getName()), videoId);
        return ResponseEntity.noContent().build();
    }
}
