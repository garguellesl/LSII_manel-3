package com.tecnocampus.LS2.protube_back.repositories;

import com.tecnocampus.LS2.protube_back.entities.WatchLater;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface WatchLaterRepository extends JpaRepository<WatchLater, Long> {

    // Atomic in PostgreSQL, same idiom as VideoPlayRepository.insertIfAbsent /
    // DeletedMediaPathRepository.insertIfAbsent. A repeat add never touches created_at.
    @Modifying
    @Query(value = "insert into watch_later(user_id, video_id) values (:userId, :videoId) "
            + "on conflict (user_id, video_id) do nothing", nativeQuery = true)
    void insertIfAbsent(@Param("userId") Long userId, @Param("videoId") Long videoId);

    long deleteByVideoIdAndUserId(Long videoId, Long userId);

    boolean existsByVideoIdAndUserId(Long videoId, Long userId);

    @Query(value = "select w.video.id as videoId, w.video.title as videoTitle, "
            + "w.video.thumbnailPath as thumbnailPath, w.createdAt as savedAt "
            + "from WatchLater w where w.user.id = :userId order by w.createdAt desc, w.video.id asc",
            countQuery = "select count(w) from WatchLater w where w.user.id = :userId")
    Page<SavedView> findSaved(@Param("userId") Long userId, Pageable pageable);

    interface SavedView {
        Long getVideoId();
        String getVideoTitle();
        String getThumbnailPath();
        LocalDateTime getSavedAt();
    }
}
