# Scoped execution: extend watch history, Watch Later, playback queue (RF-13)

Implementation request from 2026-11-30. Complements [spec.md](spec.md) RF-13 and [plan.md](plan.md) P13. Reuses the existing `T13.01`-`T13.24` task breakdown from [task.md](task.md) directly — no new local task IDs are introduced, unlike sprint-3's `delete.md` (which used local `D1..D5` IDs because sprint-3 had no pre-existing task breakdown for that slice).

## Requirements

RF-13's acceptance criteria are authoritative and are not amended by this execution:

- **AC1-AC2**: opening without playing creates no history entry; pause/resume/replay within the same opening and mini-player transitions (out of scope here, RF-14) do not duplicate reproductions.
- **AC3**: history is private, paginated, ordered by last playback, one entry per video.
- **AC4**: removing a history entry leaves public reproduction counts unchanged; a later playback makes the video reappear with a new date.
- **AC5-AC7**: Watch Later persists across sessions/devices for the same account; repeated add is idempotent; only the owner can read/modify it.
- **AC8**: the queue preserves order, supports removal/reordering, no duplicate entries.
- **AC9**: ended video advances to the next eligible queue item; a manual play action is available if autoplay is blocked.
- **AC10**: deleted/unavailable videos don't leave broken entries or block the queue.
- **AC11**: an empty queue stops naturally, no loop; only one video plays at a time.

### Possible improvements / out of scope

Explicitly dropped from this execution (not in RF-13/T13.xx, confirmed with the user rather than silently added):

- Resume playback from saved progress ("continue watching"). The `progress_seconds` column/DTO field already exists end-to-end in `WatchHistory`/`WatchHistoryRequest`/`WatchHistoryResponse` but stays unwired — `recordPlay` keeps hardcoding `0`.
- Bulk "clear all" history (only single-entry removal, T13.05, is implemented).
- "Play all" from Watch Later directly into the queue (only manual add-to-queue from the player, T13.17, is implemented).
- An explicit UI toggle to disable auto-advance entirely. Only AC9's manual-play fallback when autoplay is blocked is implemented.

## Concrete pre-code plan

### Watch history removal mechanism and its reader audit

Before implementing removal, every reader of `watch_history`/`WatchHistoryRepository` was grepped across `backend/src` (including raw SQL, not just the JPA repository, since one consumer bypasses it):

| Reader | Behaviour | Affected by a real row DELETE? |
| --- | --- | --- |
| `VideoService.recordPlay` (`VideoService.java:220-228`) | Writer, inserts a row with `progressSeconds=0` on a counted play. | No — unaffected, still inserts normally. |
| `VideoService.recordWatch` (`VideoService.java:230-236`) | Writer, inserts a row with caller-supplied progress. Currently unwired from the frontend. | No. |
| `VideoService.getWatchHistory` -> `WatchHistoryRepository.findLatestPerVideo` (`VideoService.java:238-247`), exposed as the existing `GET /api/users/{id}/watch-history` and consumed by `ProfilePage`'s "recently watched" carousel | Reads the same table. | **Yes, automatically** — a removed row disappears from this response too, with no code/shape change to that endpoint. Confirmed intentional (see decision below). |
| `WatchHistoryRepository.countByVideoId` / `findByUserIdOrderByWatchedAtDesc` | Declared, never called anywhere in production code. | Dead code, not a concern. |
| **`VideoRepository.recommendations()` native query** (`VideoRepository.java:15-38`) | Reads `watch_history` **directly by raw SQL**, not through the JPA repository: builds a `recent` CTE of the viewer's last 20 `watch_history` rows (`order by watched_at desc, id desc limit 20`), joins their tags into a `preferences` CTE, and uses that to rank recommended videos on *other* videos' pages. Confirmed behaviourally by `RecommendationTest.java:34-43` (a video's tags visibly affect that same viewer's recommendation ranking once a `watch_history` row for it exists). | **Yes** — a removed row is also removed from this viewer's recommendation-ranking signal for that video. |
| `PopularitySearchTest`, `VideoServiceTest`, `PostgreSqlPersistenceTest`, `CatalogueSummaryTest` | Confirm `watch_history` is not used for view-count/popularity search sort (that's `video_plays` only), confirm cascade-on-video-delete, mock-only usage. | No concern. |

**Decision (confirmed with the user, 2026-11-30):** removal is a real `DELETE FROM watch_history WHERE user_id=:userId AND video_id=:videoId` (all rows for that pair; no new column, no `V15`). The side effect on `recommendations()` is **intentional, not accidental**: removing a history entry also removes its influence on that same viewer's own recommendation ranking, which is privacy-respecting and matches user expectation — a video you no longer want remembered shouldn't keep nudging your own recommendations either. Public reproduction counts (`video_plays`) are never touched by this, satisfying AC4 directly. The existing `GET /api/users/{id}/watch-history` (and `ProfilePage`'s carousel built on it) is **not modified in code, query, or response shape** — it automatically reflects a removal because it reads the same table. Test coverage must prove both halves explicitly: (a) a removed entry's tags no longer boost that viewer's `recommendations()` ranking, and (b) `video_plays`/public counts are unchanged.

A new playback after a removal inserts a brand-new row with a fresh `watched_at`, so the video naturally reappears in history (AC4) and regains its (updated) influence on recommendations.

### T13.01 — History last-play projection

One entry per video: the projection groups `watch_history` rows by `video_id` and keeps only the row with the maximum `id` per group, the same `MAX(id) GROUP BY video_id` shape already used by the existing `WatchHistoryRepository.findLatestPerVideo`. Ordering is stable: `watchedAt desc, id desc` (ties on `watchedAt` break by `id desc`), matching the existing index `idx_watch_history_recent (user_id, watched_at DESC, id DESC)` from `V10__recommendation_audience.sql:3` — no new index is needed. The projection is `WatchHistoryPage.Item(Long videoId, String videoTitle, String thumbnailUrl, LocalDateTime lastPlayedAt)` (`backend/src/main/java/com/tecnocampus/LS2/protube_back/model/WatchHistoryPage.java`), named `lastPlayedAt` (not `watchedAt`) to make explicit in the API contract that this is the latest play for that video, not a raw event timestamp.

### Watch Later: migration V14

Corrected per user review — **no composite primary key**. Follows the existing `video_likes`/`creator_subscriptions` precedent (surrogate `id` + `UNIQUE` pair) instead:

```sql
CREATE TABLE watch_later (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    video_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_watch_later_user FOREIGN KEY (user_id) REFERENCES app_users(id),
    CONSTRAINT fk_watch_later_video FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    CONSTRAINT uk_watch_later_user_video UNIQUE (user_id, video_id)
);

CREATE INDEX idx_watch_later_user_created ON watch_later (user_id, created_at DESC, video_id ASC);
```

`user_id` foreign key ON DELETE behaviour check (per user request): of the five existing foreign keys into `app_users` with an explicit precedent, four carry **no `ON DELETE` clause** (implicit `RESTRICT`) — `video_likes.user_id` (`V1__init_schema.sql:54`), `comments.user_id` (`V1:45`), `comment_likes.user_id` (`V4__comment_discussions.sql:14`), `watch_history.user_id` (`V1:64`) — while `creator_subscriptions.subscriber_id`/`creator_id` (`V9__creator_subscriptions.sql:3-4`) are the sole outlier, both `ON DELETE CASCADE`. `creator_subscriptions` is structurally different (both sides of that FK pair reference `app_users`, not a user+video pair), so the controlling precedent for `watch_later.user_id` is the majority pattern: **no `ON DELETE` clause (implicit `RESTRICT`)**, matching `video_likes`/`watch_history` exactly, since `watch_later` is the same shape of table. `watch_later.video_id` is `ON DELETE CASCADE`, matching every other foreign key into `videos.id` (`video_tags`, `comments`, `video_likes`, `video_plays`, `watch_history`) — this alone satisfies AC10 with no extra service code, the same way `VideoService.deleteVideo` relies on cascade-only cleanup today.

Idempotent add: `INSERT INTO watch_later(user_id, video_id) VALUES (:userId, :videoId) ON CONFLICT (user_id, video_id) DO NOTHING`, same native-upsert idiom as `VideoPlayRepository.insertIfAbsent`/`DeletedMediaPathRepository.insertIfAbsent`. A repeat add never touches `created_at` (AC6's "original order timestamp").

`backend/src/test/java/.../PostgreSqlPersistenceTest.java:195`'s hard-coded applied-version list is extended to include `"14"`.

### New endpoints

- `GET /api/users/me/watch-history?page=&size=` / `DELETE /api/users/me/watch-history/{videoId}` — new paginated own-history read and idempotent removal. The existing `GET /api/users/{id}/watch-history` is untouched.
- `GET /api/users/me/watch-later?page=&size=` / `PUT /api/users/me/watch-later/{videoId}` (404 unknown video) / `DELETE /api/users/me/watch-later/{videoId}` (idempotent) — Watch Later collection and writes.
- `GET /api/videos/{id}/watch-later` -> `{ "saved": boolean }` — per-video state check for the player's control, mirroring the existing `GET /api/videos/{id}/reaction` precedent. Added because the originally proposed `/api/users/me/watch-later/{videoId}` path only carries PUT/DELETE in `plan.md`'s contract table, not a per-video GET. No field is added to the public `VideoDetail`; anonymous users get no Watch Later button and make no call to this endpoint.

All four endpoints rely on the existing authenticated catch-all (`SecurityConfig.java:66`) and CSRF filter chain — no `SecurityConfig` change.

### Queue: identity-aware persistence (corrected)

The queue persists `{ ownerId, items }` together under `sessionStorage` key `protube.queue`. `ownerId` is either `` `authenticated:${userId}` `` or `'anonymous'`, and is only compared once `useAuth()` has resolved to one of those two states — a transient "checking session" status never touches the stored queue, so **a plain reload that resolves back to the same identity keeps the queue intact**. The stored `ownerId` is only cleared (queue reset to empty, storage wiped) when the resolved identity is known and differs from the stored one — this covers both "switch account" (different authenticated id) and "logout" (authenticated -> anonymous) with the same check. A storage read/write failure degrades to in-memory-only operation without throwing.

### Blocked-autoplay / skip-unavailable state cleanup (corrected)

`location.state.autoAdvance` (set when the player navigates to the next queue item) is consumed once — to decide whether to attempt `media.play()` explicitly and to auto-skip a `notFound` result — and then cleared via `navigate(pathname, { replace: true, state: {} })`, mirroring the existing flash-message clearing pattern in `App.tsx`. Without this, reloading a video that later became unavailable would re-trigger the skip logic indefinitely instead of showing the normal 404 state.

## Tasks of this execution

Using the existing task IDs from [task.md](task.md) directly:

- [x] T13.01 — Define history last-play projection.
- [x] T13.02 — Implement own paginated history query.
- [x] T13.03 — Design history hiding independently of playback events.
- [x] T13.04 — Add history hiding persistence.
- [x] T13.05 — Implement history removal service/controller.
- [x] T13.06 — Render full history list.
- [x] T13.07 — Test removal followed by a new playback.
- [ ] T13.08 — Write Watch Later relationship migration.
- [ ] T13.09 — Implement Watch Later add operation.
- [ ] T13.10 — Implement Watch Later remove operation.
- [ ] T13.11 — Implement own Watch Later paginated query.
- [ ] T13.12 — Add Watch Later controller DTO mappings.
- [ ] T13.13 — Add Watch Later client methods.
- [ ] T13.14 — Render save/remove control.
- [ ] T13.15 — Render Watch Later collection.
- [ ] T13.16 — Test Watch Later restart persistence.
- [ ] T13.17 — Implement queue add/remove reducer actions.
- [ ] T13.18 — Implement queue reorder/clear reducer actions.
- [ ] T13.19 — Add tab-session queue persistence.
- [ ] T13.20 — Clear queue on identity changes.
- [ ] T13.21 — Render queue list with keyboard move controls.
- [ ] T13.22 — Connect ended event to next queue item.
- [ ] T13.23 — Handle unavailable next item and blocked autoplay.
- [ ] T13.24 — Test history/queue mini-player identity continuity.

No sprint-wide tasks are marked complete by this document. No acceptance criterion is relaxed.

## Evidence

Local validation, Europe/Madrid. Branch `feature/watch-later-queue`. No commit/PR/remote CI until each task is reviewed by the user.

| Scope | Check run | Result |
| --- | --- | --- |
| T13.01 | Java 21 (JetBrains Runtime 21.0.4, bundled with IntelliJ IDEA 2024.2.3), Maven 3 (same IDE bundle, offline): `mvn -o clean compile` in `backend/` | BUILD SUCCESS. New `model/WatchHistoryPage.java` (projection DTO, see "T13.01" design note above) compiles cleanly against the existing codebase; no other files touched yet. `mvn clean verify` (full test suite) is deferred until T13.02 actually wires this projection into a repository query, per the one-task-at-a-time rule — compiling the new, still-unused DTO is the only real check this slice has. |
| T13.02 | Java 21 (JBR 21.0.4, IntelliJ-bundled), Maven 3 (same bundle, offline), PostgreSQL via Testcontainers (Docker Desktop 29.8.0): `mvn -o clean verify` in `backend/` | BUILD SUCCESS, 240 tests, 0 failures/errors, 1 pre-existing skip (Windows symlinks), JaCoCo thresholds met. `WatchHistoryRepository.findLatestPerVideoPage` (new) + `WatchHistoryService.getOwnHistory` wired and unit-tested in `WatchHistoryServiceTest.mapsProjectionFieldsAndPreservesPagination` (2/2 pass) and exercised end-to-end via `GET /api/users/me/watch-history` in `WatchHistoryControllerTest` (8/8 pass, included in the same run) |
| T13.03 | Java 21 (JBR 21.0.4), Maven 3 (IntelliJ bundle, offline), PostgreSQL via Testcontainers (Docker Desktop 29.8.0): `mvn -o clean verify` in `backend/` | BUILD SUCCESS, 243 tests, 0 failures/errors, 1 pre-existing skip, JaCoCo thresholds met. The design decision ("Watch history removal mechanism and its reader audit" above) is now also proven by code, not only argued in prose: `RecommendationTest.removingAHistoryEntryWithdrawsItsInfluenceOnRecommendationsButLeavesPublicPlayCountsUnchanged` (new, 2/2 pass in that class) asserts both halves explicitly — after `WatchHistoryService.removeFromHistory`, (a) that video's tags no longer boost this viewer's `VideoRepository.recommendations()` ranking (first result reverts to the shared-tag video), and (b) `video_plays`'s row count for that video is byte-for-byte unchanged (3 inserted plays, same 3 after removal) |
| T13.04 | Same `mvn -o clean verify` run as T13.02/T13.03 | `PostgreSqlPersistenceTest.historyRemovalSurvivesRestartAndANewPlayAfterwardsRestoresTheEntry` (part of the 7/7 passing in that class): records a watch, removes it, asserts it is gone from `WatchHistoryService.getOwnHistory` within the same context, then starts a **second, independent** Spring application context (`dev` -> `prod`, real Postgres container, not an in-process reset) and confirms the removal is still absent — proving it is a real committed delete, not in-memory state — and that the existing untouched `VideoService.getWatchHistory` (the legacy endpoint behind `ProfilePage`'s carousel) reflects it too. A new `recordWatch` call in that second context restores the entry with a fresh `lastPlayedAt`, proving AC4's "reappears after a new play". Ownership at the DB level is proven separately by the new `WatchHistoryServiceIntegrationTest.removingOwnHistoryEntryNeverAffectsAnotherUsersEntryForTheSameVideo` (1/1 pass): two different users watch the *same* video, user A removes their entry, and user B's entry for that same `video_id` is confirmed still present and unaffected — proving the delete is scoped by `(user_id, video_id)` together, not by `video_id` alone |
| T13.05 | Same `mvn -o clean verify` run | `WatchHistoryController.remove`/`WatchHistoryService.removeFromHistory` derive the target user exclusively from `Principal` — there is no path or query parameter carrying an owner id anywhere in this endpoint, so no other account's history can ever be targeted. `WatchHistoryControllerTest.removalIsAlwaysScopedToThePrincipalAndReturnsNoContent` and `.repeatingRemovalStillReturnsNoContent` (idempotent repeat, 204 both times) pass. End-to-end security, mirroring `SessionSecurityTest`'s existing style, is proven by the new `SessionSecurityTest.ownWatchHistoryCollectionRequiresSessionForReadsAndSessionPlusCsrfForRemoval` (part of 21/21 passing in that class, was 20): anonymous `GET /api/users/me/watch-history` -> 401; anonymous `DELETE .../watch-history/{id}` with a valid CSRF token but no signed-in session -> 401 (proves authentication, not CSRF, gates this path first); authenticated session without the CSRF header -> 403 `CSRF_INVALID`; authenticated + CSRF -> 204, repeatable. Nit fix applied in this same batch: the duplicated `"/media/" + path.replace(...)` thumbnail-URL logic in `WatchHistoryService` and `LikedVideosService` is now a single shared `MediaUrls.thumbnail(String)` helper (`services/MediaUrls.java`, new); `LikedVideosServiceTest` (1/1, unchanged expectations) confirms the refactor is behavior-preserving |
| T13.06 | Node 24/npm 11 in `frontend/`: `npm run test -- --coverage --watchAll=false --ci`, `npm run lint`, `npm run build` | All pass: 48 suites, 373 tests, 1 snapshot, 0 failures; 75% global coverage gate met (JSON/HTML reporters only, no console table, but the configured `coverageThreshold` makes Jest exit non-zero on a miss and it exited 0); lint clean; `tsc -b && vite build` clean. `HistoryPage.tsx` rewritten against the new paginated `/users/me/watch-history` endpoint (dropped the now-redundant client-side `uniqueByVideo`, confirmed unused elsewhere by grep before removing it): pagination via the existing `Pagination` component, a per-entry "Eliminar del historial" button using the existing `ConfirmDialog` (same focus-return-to-trigger-button-on-cancel / focus-heading-on-success pattern as `ProfilePage`'s own video-delete flow), loading/empty/error+retry states preserved. `VideoCard` gained a small optional `actions` slot (backward-compatible, existing callers unaffected) so the remove button renders without duplicating the card's own markup. New `useWatchHistory` hook mirrors `useLikedVideos` exactly. New/updated tests: `HistoryPage.test.tsx` (8 cases: loading, anonymous redirect, paginated render, empty, error+retry, remove+refresh+focus, cancel+focus-return, remove failure+inline error), `VideoCard.test.tsx` (+1 case for `actions`), `userClient.test.ts` (+3 cases: paginated fetch with array-date normalization, CSRF-protected removal, failure passthrough) |
| T13.07 | Same backend `mvn -o clean verify` run as T13.02-T13.05 (243 tests, 0 failures/errors) | "Counter is unchanged by removal and new playback restores the entry" is already proven by two tests from the same batch, not duplicated here: `RecommendationTest.removingAHistoryEntryWithdrawsItsInfluenceOnRecommendationsButLeavesPublicPlayCountsUnchanged` proves the public `video_plays` counter is byte-for-byte unchanged by a removal, and `PostgreSqlPersistenceTest.historyRemovalSurvivesRestartAndANewPlayAfterwardsRestoresTheEntry` proves a new playback after a removal restores the entry (across a real context restart, not just in-memory) |
| T13.08 | *(pending)* | *(pending)* |
| T13.09 | *(pending)* | *(pending)* |
| T13.10 | *(pending)* | *(pending)* |
| T13.11 | *(pending)* | *(pending)* |
| T13.12 | *(pending)* | *(pending)* |
| T13.13 | *(pending)* | *(pending)* |
| T13.14 | *(pending)* | *(pending)* |
| T13.15 | *(pending)* | *(pending)* |
| T13.16 | *(pending)* | *(pending)* |
| T13.17 | *(pending)* | *(pending)* |
| T13.18 | *(pending)* | *(pending)* |
| T13.19 | *(pending)* | *(pending)* |
| T13.20 | *(pending)* | *(pending)* |
| T13.21 | *(pending)* | *(pending)* |
| T13.22 | *(pending)* | *(pending)* |
| T13.23 | *(pending)* | *(pending)* |
| T13.24 | *(pending)* | *(pending)* |

Decisions/limits: history removal intentionally affects this viewer's own recommendation ranking (documented above); Watch Later uses a surrogate PK, not composite; the queue survives a plain reload and only resets on a confirmed identity change. Scope limited to T13.01-T13.24 as listed; resume-from-progress, bulk clear-all, play-all-from-Watch-Later, and an auto-advance-off toggle are deliberately deferred (see "Possible improvements / out of scope" above). No commit/push/PR/CI of this execution until the user reviews each task's diff.
