package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.services.SharedVideoReadService;
import com.tecnocampus.LS2.protube_back.services.SharedVideoStorage;
import com.tecnocampus.LS2.protube_back.services.VideoObjectKey;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
@ConditionalOnProperty(name = "pro_tube.shared-storage.enabled", havingValue = "true")
public class SharedVideoMediaController {
    private final SharedVideoReadService media;

    public SharedVideoMediaController(SharedVideoReadService media) {
        this.media = media;
    }

    @RequestMapping(path = "/media/uploads/{id:" + VideoObjectKey.UUID_PATTERN + "}/{file:" + VideoObjectKey.FILE_PATTERN + "}",
            method = {RequestMethod.GET, RequestMethod.HEAD})
    public void read(@PathVariable String id, @PathVariable String file, HttpServletRequest request,
                     HttpServletResponse response) throws IOException {
        String range = request.getHeader("Range");
        if (range != null && (range.length() > 96 || !range.matches("bytes=(?:[0-9]+-[0-9]*|-[0-9]+)"))) {
            range = null; // A single range is sufficient for browser seeking. Ignore unsupported ranges.
        }
        final SharedVideoStorage.Download result;
        try {
            result = media.open(id, file, request.getMethod(), range);
        } catch (IOException error) {
            response.setStatus(503);
            return;
        }
        if (result == null) {
            response.setStatus(404);
            return;
        }
        try (result) {
            response.setStatus(result.status());
            if (result.status() == 404) return;
            response.setHeader("Accept-Ranges", "bytes");
            response.setHeader("Cache-Control", "no-store");
            var connection = result.connection();
            String contentRange = connection.getHeaderField("Content-Range");
            if (contentRange != null) response.setHeader("Content-Range", contentRange);
            if (result.status() == 416) return;
            response.setContentType(file.endsWith(".mp4") ? "video/mp4"
                    : file.endsWith(".png") ? "image/png" : "image/jpeg");
            long length = connection.getContentLengthLong();
            if (length >= 0) response.setContentLengthLong(length);
            if (!"HEAD".equals(request.getMethod())) {
                try (var input = connection.getInputStream()) {
                    input.transferTo(response.getOutputStream());
                }
            }
        }
    }
}
