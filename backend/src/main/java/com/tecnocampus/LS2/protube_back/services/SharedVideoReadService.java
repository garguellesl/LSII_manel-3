package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.repositories.VideoRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;

@Service
@ConditionalOnProperty(name = "pro_tube.shared-storage.enabled", havingValue = "true")
public class SharedVideoReadService {
    private final VideoRepository videos;
    private final SharedVideoStorage storage;

    public SharedVideoReadService(VideoRepository videos, SharedVideoStorage storage) {
        this.videos = videos;
        this.storage = storage;
    }

    public SharedVideoStorage.Download open(String id, String file, String method, String range) throws IOException {
        String key = "uploads/" + id + "/" + file;
        if (!VideoObjectKey.valid(key)) return null;
        String video = VideoObjectKey.video(VideoObjectKey.id(key));
        boolean published = key.equals(video) ? videos.existsByMediaPath(key)
                : videos.existsByMediaPathAndThumbnailPath(video, key);
        return published ? storage.download(key, method, range) : null;
    }
}
