package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.repositories.DeletedMediaPathRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import java.io.IOException;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "pro_tube.shared-storage.enabled", havingValue = "true")
public class SharedMediaCleanup {
    private static final Logger LOG = LoggerFactory.getLogger(SharedMediaCleanup.class);
    private final DeletedMediaPathRepository deleted;
    private final SharedVideoStorage storage;

    public SharedMediaCleanup(DeletedMediaPathRepository deleted, SharedVideoStorage storage) {
        this.deleted = deleted;
        this.storage = storage;
    }

    @Scheduled(fixedDelay = 15_000, initialDelay = 15_000)
    public void deletePending() {
        for (String key : deleted.pendingSharedDeletes()) {
            try {
                storage.delete(VideoObjectKey.id(key));
                // Idempotent when multiple deployments process the same permanent object key.
                deleted.deleteById(key);
            } catch (IOException error) {
                LOG.warn("Shared media cleanup will retry after a storage failure");
                return;
            }
        }
    }
}
