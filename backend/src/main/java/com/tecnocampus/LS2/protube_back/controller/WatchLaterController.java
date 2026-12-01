package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.WatchLaterPage;
import com.tecnocampus.LS2.protube_back.services.WatchLaterService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@RestController
public class WatchLaterController {
    private final WatchLaterService watchLater;

    public WatchLaterController(WatchLaterService watchLater) {
        this.watchLater = watchLater;
    }

    @GetMapping("/api/users/me/watch-later")
    public ResponseEntity<WatchLaterPage> list(
            Principal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Expected page >= 0, size between 1 and 100 and a supported offset");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(watchLater.getOwnSaved(Long.valueOf(principal.getName()), page, size));
    }

    @PutMapping("/api/users/me/watch-later/{videoId}")
    public ResponseEntity<Void> save(@PathVariable Long videoId, Principal principal) {
        watchLater.save(Long.valueOf(principal.getName()), videoId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/users/me/watch-later/{videoId}")
    public ResponseEntity<Void> remove(@PathVariable Long videoId, Principal principal) {
        watchLater.remove(Long.valueOf(principal.getName()), videoId);
        return ResponseEntity.noContent().build();
    }
}
