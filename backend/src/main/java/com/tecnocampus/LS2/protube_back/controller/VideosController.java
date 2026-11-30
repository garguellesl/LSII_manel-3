package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.LikeResponse;
import com.tecnocampus.LS2.protube_back.model.PlayRequest;
import com.tecnocampus.LS2.protube_back.model.UpdateVideoRequest;
import com.tecnocampus.LS2.protube_back.model.VideoDetail;
import com.tecnocampus.LS2.protube_back.model.VideoPage;
import com.tecnocampus.LS2.protube_back.model.WatchHistoryRequest;
import com.tecnocampus.LS2.protube_back.model.WatchHistoryResponse;
import com.tecnocampus.LS2.protube_back.model.WatchLaterStateResponse;
import com.tecnocampus.LS2.protube_back.services.VideoService;
import com.tecnocampus.LS2.protube_back.services.WatchLaterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.tecnocampus.LS2.protube_back.model.RecommendedVideo;
import java.util.List;
import java.security.Principal;

@RestController
@RequestMapping("/api/videos")
public class VideosController {

    private final VideoService videoService;
    private final WatchLaterService watchLaterService;

    public VideosController(VideoService videoService, WatchLaterService watchLaterService) {
        this.videoService = videoService;
        this.watchLaterService = watchLaterService;
    }

    @GetMapping("")
    public ResponseEntity<VideoPage> getVideos(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) List<String> tag,
            @RequestParam(defaultValue = "relevance") String sort,
            @RequestParam(defaultValue = "ALL") String audience,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE || q.length() > 500) {
            throw new IllegalArgumentException("Expected page >= 0, size between 1 and 100, and q at most 500 characters");
        }
        if (!List.of("relevance", "likes", "views").contains(sort)
                || !List.of("ALL", "CHILDREN", "NOT_CHILDREN").contains(audience)) {
            throw new IllegalArgumentException("Expected sort relevance/likes/views and audience ALL/CHILDREN/NOT_CHILDREN");
        }
        return ResponseEntity.ok(videoService.getVideos(q, tag == null ? List.of() : tag, page, size, sort, audience));
    }

    @GetMapping("/{id}/recommendations")
    public ResponseEntity<List<RecommendedVideo>> recommendations(
            @PathVariable Long id, @RequestParam(defaultValue = "ALL") String audience, Principal principal) {
        Long actor = principal == null ? null : Long.valueOf(principal.getName());
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .body(videoService.recommendations(id, actor, audience));
    }

    @GetMapping("/tags")
    public ResponseEntity<List<String>> getAvailableTags() {
        return ResponseEntity.ok(videoService.getAvailableTags());
    }

    @GetMapping("/{id}")
    public ResponseEntity<VideoDetail> getVideo(@PathVariable Long id) {
        return videoService.getVideo(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}")
    public ResponseEntity<VideoDetail> updateVideo(
            @PathVariable Long id,
            @Valid @RequestBody UpdateVideoRequest request, Principal principal
    ) {
        return ResponseEntity.ok(videoService.updateVideo(id, request, Long.valueOf(principal.getName())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVideo(@PathVariable Long id, Principal principal) {
        videoService.deleteVideo(id, Long.valueOf(principal.getName()));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/likes")
    public ResponseEntity<LikeResponse> likeVideo(
            @PathVariable Long id,
            Principal principal
    ) {
        return ResponseEntity.ok(videoService.likeVideo(id, Long.valueOf(principal.getName())));
    }

    @DeleteMapping("/{id}/likes")
    public ResponseEntity<LikeResponse> unlikeVideo(
            @PathVariable Long id,
            Principal principal
    ) {
        return ResponseEntity.ok(videoService.unlikeVideo(id, Long.valueOf(principal.getName())));
    }

    @GetMapping("/{id}/reaction")
    public ResponseEntity<LikeResponse> getReaction(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(videoService.getReaction(id, Long.valueOf(principal.getName())));
    }

    // Per-video state check for the player's save/remove control. Collection-level reads/writes
    // live under /api/users/me/watch-later (WatchLaterController); this mirrors /reaction's shape.
    @GetMapping("/{id}/watch-later")
    public ResponseEntity<WatchLaterStateResponse> getWatchLaterState(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(new WatchLaterStateResponse(
                watchLaterService.isSaved(Long.valueOf(principal.getName()), id)));
    }
    @PostMapping("/{id}/dislikes")
    public ResponseEntity<LikeResponse> dislikeVideo(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(videoService.dislikeVideo(id, Long.valueOf(principal.getName())));
    }
    @DeleteMapping("/{id}/dislikes")
    public ResponseEntity<LikeResponse> undislikeVideo(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(videoService.undislikeVideo(id, Long.valueOf(principal.getName())));
    }

    @PostMapping("/{id}/plays")
    public ResponseEntity<Void> recordPlay(
            @PathVariable Long id,
            @Valid @RequestBody PlayRequest request, Principal principal
    ) {
        videoService.recordPlay(id, request.playId(), principal == null ? null : Long.valueOf(principal.getName()));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/watch-history")
    public ResponseEntity<WatchHistoryResponse> recordWatch(
            @PathVariable Long id,
            @Valid @RequestBody WatchHistoryRequest request, Principal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(videoService.recordWatch(id, new WatchHistoryRequest(Long.valueOf(principal.getName()), request.progressSeconds())));
    }
}
