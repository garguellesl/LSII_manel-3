package com.tecnocampus.LS2.protube_back.repositories;

import com.tecnocampus.LS2.protube_back.entities.WatchHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface WatchHistoryRepository extends JpaRepository<WatchHistory, Long> {

    long countByVideoId(Long videoId);

    List<WatchHistory> findByUserIdOrderByWatchedAtDesc(Long userId);

    // One entry per video: the user's most recent view of it, newest first.
    @Query("select w from WatchHistory w where w.user.id = :userId and w.id in "
            + "(select max(h.id) from WatchHistory h where h.user.id = :userId group by h.video.id) "
            + "order by w.watchedAt desc, w.id desc")
    List<WatchHistory> findLatestPerVideo(@Param("userId") Long userId);

    // Paginated sibling of findLatestPerVideo, for the own-history collection endpoint.
    @Query(value = "select w.video.id as videoId, w.video.title as videoTitle, "
            + "w.video.thumbnailPath as thumbnailPath, w.watchedAt as lastPlayedAt "
            + "from WatchHistory w where w.user.id = :userId and w.id in "
            + "(select max(h.id) from WatchHistory h where h.user.id = :userId group by h.video.id) "
            + "order by w.watchedAt desc, w.id desc",
            countQuery = "select count(distinct h.video.id) from WatchHistory h where h.user.id = :userId")
    Page<LatestView> findLatestPerVideoPage(@Param("userId") Long userId, Pageable pageable);

    // Removing a history entry is a real delete: it also withdraws this pair's influence on the
    // viewer's own recommendation ranking (VideoRepository.recommendations reads watch_history
    // directly), which is intentional and documented in specs/sprint-4/watch.md. Public reproduction
    // counts (video_plays) are a separate table and are never touched by this.
    long deleteByUserIdAndVideoId(Long userId, Long videoId);

    interface LatestView {
        Long getVideoId();
        String getVideoTitle();
        String getThumbnailPath();
        LocalDateTime getLastPlayedAt();
    }
}
