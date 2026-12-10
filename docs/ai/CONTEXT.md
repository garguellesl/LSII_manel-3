# Protube implementation map

## Volumen de fiesta (2026-12-10)

Cambio local en feature/catapulta sobre 477c76f: PlaybackProvider conserva el vídeo persistente y monta PartyPlayerControls solo en fiesta, recuperando controles nativos al salir. PartyVolumeControl añade botón 48px y catapulta SVG blanca con bola: carga 0–100% en 5s, brazo hasta 75°, volumen real durante la carga y vuelo de 650ms al soltar. Cada carga empieza de cero. Teclado, cancelaciones, cambio vídeo/modo/interludio y movimiento reducido; panel con porcentaje y frase breve traducida. El interludio mantiene controles nativos. Build/lint y 542 pruebas pasan; apariencia revisada en Chrome escritorio/móvil emulado. Sin despliegue o merge. [Handoff y límites](tasks/party-catapult.md).

Last source inspection: 2026-10-14. Baseline: `d0dec434da33c0be5ffb8b7d7dca5add07ec80b8` on `feature/DBImplementation`.
This describes that branch, not a claim that its changes are merged into `main`. Tests were read, not executed, for this snapshot.

PostgreSQL/configuration update: 2026-10-21, baseline `ca778b2` plus local changes on `feature/DBpostreSQL`. The persistence/build sections below reflect that update, not a claim of merge or staging deployment. See [task evidence](../../specs/sprint-2/task.md#ejecución-acotada-postgresql-2026-10-21) for executed checks; unchanged feature descriptions retain the original baseline.

Authentication/profile update: 2026-10-28, baseline `24b8dcf` plus local changes on `feature/session-auth-profile`. The account/security/UI sections below reflect this verified local change, without claiming merge, remote CI or staging. See [authentication evidence](../../specs/sprint-2/task.md#ejecución-de-autenticación-y-perfil-2026-10-28).

Use this map to find relevant files. Confirm facts against the current checkout, especially when this baseline is not in its history. Update affected sections when implementation changes; include a date and source/commit reference. Never turn this file into a list of live reservations or a session transcript.

## Where to look

Backend Java paths below are relative to `backend/src/main/java/com/tecnocampus/LS2/protube_back/`.

| Area | Source of truth | Current behavior |
| --- | --- | --- |
| HTTP API | `controller/`, `model/` | DTOs with Jakarta validation; `ApiExceptionHandler` maps validation, missing resources, duplicates, and invalid credentials. |
| Accounts | `services/UserService.java`, `configuration/SecurityConfig.java`, `configuration/SessionAuthentication.java` | BCrypt registration with automatic login, email login/logout, server cookie sessions, CSRF, own profile and owner checks. No global admin role. |
| Videos and interactions | `services/VideoService.java`, `services/CommentService.java` | VideoService: catalog/detail, metadata, video likes, history and owner metrics. CommentService: discussions, replies, owner-only edits/soft deletion and comment likes. Video comment counts exclude deleted rows. Shared hotspot: coordinate edits by method and contract. |
| Persistence | `entities/`, `repositories/`, `backend/src/main/resources/db/migration/` | Users, videos, tags, comments, video likes and history. V1 creates schema; V2 expands descriptions to TEXT; V3 remembers tag initialization; V4 adds comment parents/soft deletion and unique comment likes, preserving old comments as roots. |
| Startup/media | `AppStartupRunner.java`, `services/VideoImportService.java`, `configuration/MvcConfig.java` | Imports complete JSON/MP4/WebP triples if enabled; serves files under `/media/**`. Import creates/reuses a configured demo owner; a legacy synthetic owner is converted while retaining ID/video associations. Identity collisions fail without overwriting accounts. |
| Frontend routes | `frontend/src/App.tsx`, `frontend/src/main.tsx` | `/` catalog, `/videos/:id` player, `/register`, `/login`, protected `/profile`, fallback not-found page. Account menu is top-right. Search requests paginated title/description matches plus optional exact tag filters from the backend (24 per page); selected tags use OR with more matched filters first. |
| Frontend API/media | `frontend/src/useAllVideos.ts`, `frontend/src/useVideo.ts`, `frontend/src/utils/Env.ts`, `frontend/src/utils/media.ts`, `frontend/src/utils/userClient.ts`, `frontend/src/useProfileActivity.ts` | Paginated catalog hook and Axios detail hook; profile activity reads own `/users/{id}/analytics` and `/watch-history`; `utils/authClient.ts`/`components/AuthProvider.tsx`; explicit loading/anonymous/authenticated/error states. Relative API/media URLs use the Vite dev proxy and the same production origin. |
| UI | `frontend/src/components/`, `frontend/src/App.css` | Search bar with tag selector, numbered Google-style pagination (`Pagination`, `utils/pagination.ts`: first/last page, window of 5, gaps, previous/next, result range), retry, linked video cards and player. Login/register split card with password visibility toggle; profile with avatar initials, account details, channel totals and recent history (2026-11-03, `feature/user-pages-pagination-ui`). `VideoGrid` and `TestLink*` are examples, not the catalog's primary data path. |
| Verification | `backend/src/test/`, `frontend/src/**/__tests__/`, `frontend/jest.config.cjs`, `backend/pom.xml` | Spring integration tests use isolated PostgreSQL Testcontainers; restart test checks dev/prod against one database. Controller mocks and Jest/Testing Library mocks remain. See task evidence for executed checks. |
| CI/build | `.github/workflows/main.yml`, `backend/pom.xml`, `frontend/package.json` | Frontend build/tests/lint and backend verification. Maven prod build bundles frontend assets into the jar. |
| Local development startup | `.run/Protube [DEV - ALL].run.xml`, `.run/database [DEV].run.xml`, backend/npm run configurations | Compound launches frontend on 5174 and backend on 8080. Backend first runs the npm `db:up` task, which waits for PostgreSQL health through Compose. Docker Desktop and local connection/media settings are required. |
| Video preparation | `tooling/videoGrabber/main.py` | Uses yt-dlp/ffmpeg/ffprobe to produce sample media and metadata. Requires a local `vars` module; do not execute recreate mode casually. |

## API map

These are implemented routes at the baseline, not a guarantee of authorization or complete UI integration. Inspect controller and DTO definitions for exact fields/status codes.

| Route | Methods | Frontend integration at baseline |
| --- | --- | --- |
| `/api/auth/register`, `/api/auth/login` | POST | Forms with automatic session establishment. |
| `/api/auth/csrf`, `/api/auth/logout` | GET csrf, POST logout | Central auth client; CSRF token rotates after authentication. |
| `/api/users/me` | GET | Own read-only profile, restore/revalidate session, no caller-selected ID. |
| `/api/videos` | GET, POST | GET used by catalog; POST registers metadata, not a multipart upload. |
| `/api/videos/{id}` | GET, PATCH | Public player with tags; owners add/remove tags through PATCH. Title/description editor not wired. |
| `/api/videos/{id}/comments` | GET, POST | Public reading and authenticated publishing/replies via CommentSection in the player. Flat list with parentId, public author, permissions and own like state. |
| `/api/comments/{id}` | PATCH, DELETE | Own editing and soft deletion; deleted text becomes Comment deleted and replies remain. Repeated owner delete is 204. |
| `/api/comments/{id}/likes` | POST, DELETE | Authenticated idempotent like/unlike. Deleted comments reject both mutations with 409. |
| `/api/videos/{id}/likes` | POST, DELETE | Not wired. |
| `/api/videos/{id}/watch-history` | POST | Not wired. |
| `/api/users/{id}/watch-history`, `/api/users/{id}/analytics` | GET | Own profile page (read-only summary). |

## Creator subscriptions

SCRUM-48 adds session-scoped subscription state and a private paginated collection under `/api/users`, public creator detail and video pages under `/api/creators`, and Flyway V9. The account menu and the creator identity on a video link to the new screens. [SCRUM-48 handoff](tasks/scrum-48.md).

## Configuration and known gaps

- Comments update (2026-11-12, working tree from `9ff56a4` on `feature/sprint3-comments-replies-likes`): RF-4 implemented through CommentService/CommentsController, V4, commentClient/useComments and CommentSection. Per-comment row locks serialize edits/deletion/likes and creation of replies against their parent; composite FK prevents cross-video parents. The client normalizes MVC LocalDateTime arrays, renders plain text, orders siblings by creation/ID, bounds indentation and collapses branches. Author display currently uses accountName and the existing initials avatar; editable profile remains RF-3. Session rechecks retain drafts with actions disabled; changing identity/video discards old state. Evidence and scope: [RF-4 tasks](../../specs/sprint-3/tasks.md#ejecución-rf-4-2026-11-12). This describes local implementation, not remote CI, merge or staging.

- Tag selector update (2026-11-11, working tree from ce8889a on feature/tags-search-and-fixes): supersedes the partial tag matching and free-text TagSearch control described below. Public GET `/api/videos/tags` returns distinct names associated with videos, ordered by name, independent of video search. The button beside text search opens alphabetically sorted checkboxes with a local option search, selection count, clear, Escape/focus and outside close; loads on open with retry and cancellation. Selected video tags match exact names case-insensitively; OR ranking by matched selections, text AND tags and pagination remain. No new schema/dependencies for this selector. Frontend build/lint/103 tests and backend clean verify/110 tests/JaCoCo passed locally; no browser visual check, remote CI or deployment. Evidence: [selector tasks](../../specs/sprint-2/task.md#selector-de-etiquetas-2026-11-11).

- Tags update (2026-11-03, working tree from ce8889a on feature/tags-search-and-fixes): GET /api/videos accepts repeated `tag` filters alongside q/page/size. Literal partial case-insensitive OR, ranked by distinct requested filters matched (all matches first), then existing text relevance and ID; text and tags combine with AND. JPA Criteria fragment computes filters/ranking/COUNT and pagination in PostgreSQL; no catalog download. Frontend TagSearch supports adding/removing/clearing filters, page reset and cancellation. Video details isolate tag save state by keyed component, preventing late saves from altering another video. V3 adds tags_initialized: new videos and explicit edits, including empty lists, are initialized; legacy empty videos receive backfill only once, including empty imports. Legacy intentional empties before V3 cannot be distinguished retrospectively. Verification evidence: [RF-3/RF-8 execution](../../specs/sprint-2/task.md#ejecución-de-etiquetas-or-y-correcciones-2026-11-03). No global tag administration, additional video CRUD UI, deployment or large-scale performance claim.

- `application.properties` is authoritative: dev/prod both use PostgreSQL, Flyway and `ddl-auto=validate`. Required connection variables: `ENV_PROTUBE_DB_HOST`, `ENV_PROTUBE_DB`, `ENV_PROTUBE_DB_USER`, `ENV_PROTUBE_DB_PASS`; optional `ENV_PROTUBE_DB_PORT` defaults to 5432. H2 is removed from dependencies/configuration. Tests use isolated PostgreSQL containers and require Docker, without production credentials.
- Repository policy requires an external store supplied by `ENV_PROTUBE_STORE_DIR`. Current code also has a relative `videos` fallback. Preserve this distinction; do not describe the fallback as the intended deployment policy.
- Google OIDC update (2026-12-02, feature/google-oauth-new-accounts from 833a5b3): optional Google login is implemented for new accounts; password accounts are not linked. See [setup](../GOOGLE_LOGIN.md) and [handoff](tasks/google-oauth.md). GoogleAccountService identifies accounts by subject, rejects conflicting emails and resolves concurrent first logins; V15 enforces mutually exclusive Google/password methods without converting existing rows. GoogleOidcUserService delegates token/userinfo validation to Spring Security; handlers establish the existing local-ID session. GET /api/auth/providers exposes only availability. Google is disabled unless ENV_PROTUBE_GOOGLE_ENABLED=true and credentials are configured. SecurityConfig protects private API routes and requires session CSRF for mutations. Sessions expire after 30 inactive minutes and are lost on app restart. Automated checks passed locally; real Google login, deployment and remote CI are not claimed.
- Search update (2026-10-30, working tree from d994fca on fixing-search-on-frontend-to-backend): GET /api/videos accepts q/page/size and returns VideoPage (content/page/size/hasNext/totalElements), default 24, max 100. PostgreSQL filters literal title/description substrings, ranks exact title then title fragment then description, ties by ID. Frontend requests pages with debounce and cancellation; no catalog download/local filter. Follow-up: matching COUNT is computed in PostgreSQL through Page; navigation appears only when totalElements exceeds the response page size, including on the last page of a larger result set. No tags search or million-row latency benchmark. Upload, profile editing, comment replies/likes, video management UI, and the remaining UI flows in `REQUIREMENT.md` must not be assumed complete.
- Docker delivery update (2026-10-28, working tree on 598a781): `compose.yaml` builds/runs the production app with bundled React and PostgreSQL, shared environment-driven local demo defaults, DB/HTTP healthchecks and a retained volume. Dockerfile excludes media; Compose mounts the existing demonstration store read-only or accepts PROTUBE_MEDIA_DIR for an external store. Only Compose enables idempotent startup import in prod. IndexController forwards / and /videos/{id} to React. Local validation is recorded in [delivery tasks](../../specs/001-docker-delivery/tasks.md): Docker build/start, HTTP media/routing, empty store, restart persistence and 36 Maven tests passed; remote CI and merge remain pending. A focused HTTP smoke check is in tooling/docker/smoke_test.py; no complete MVP E2E suite is claimed.
- The Maven wrapper is not tracked. CI generates it and now verifies the production jar with `-Pprod clean verify`; JaCoCo remains configured in the normal build. Production uses `npm ci` and bundles frontend assets. The PostgreSQL driver is runtime-only and Testcontainers is test-only.

## Maintaining context

Delivery update (2026-11-25, baseline 2e3d79c plus feature/docker-supabase-default): compose.yaml is now the standalone Supabase-connected application, using automatic local .env/environment interpolation, TLS and private schema protube. No local database, demo provisioning or startup import is included in the default delivery. compose.local.yaml preserves the previous isolated app/PostgreSQL stack for DEV/CI/E2E; their commands select it explicitly. The optional credential launcher uses the same compose.yaml/.env and imports an old .env.supabase only when .env is missing. The professor creates the deployment once with Compose, then uses Docker Desktop Start/Stop; environment changes require recreation. See [handoff](tasks/compose-supabase-default.md) and [verification](../../specs/003-shared-database/tasks.md). Earlier local-delivery/optional-Supabase descriptions above refer to their historical baselines.

Keep task progress in `docs/ai/tasks/<ticket>.md` and the shared issue/PR. Keep requirements in `REQUIREMENT.md`. Record consequential decisions and their reasons in the task/PR, promoting only durable project rules into `AGENTS.md`. Do not copy credentials, local machine paths, or chat logs into context.


Maven Production follow-up (2026-10-28, same working tree): `.run/Production.run.xml` now uses Maven Exec to launch the complete Compose delivery (`up --build -d --wait`), without manual ENV_PROTUBE variables or a host Spring Boot process. Maven exits when containers are ready; stop with `docker compose stop`. The host `ProtubeBackApplication` run configuration is unchanged. Exact saved command and HTTP smoke verified; see RF-4/T4 in the delivery tasks.

## Authenticated video upload update (2026-11-13)

Local working tree on feature/sprint3-video-upload, based on main 2e862ec. See [scoped verification](../../specs/sprint-3/upload.md); no remote CI, staging or merge claim.

- VideoUploadController handles POST /api/videos multipart (metadata JSON, required MP4, optional JPG/PNG) and legacy JSON registration of existing unmanaged media. VideoUploadService uses server identity, existing tags, categories, transaction commit and generated paths; MediaStorageService keeps durable private manifests in uploads/.pending and recovers on startup. MediaFileValidator verifies contents and inclusive 100/5 MiB limits. V5 adds category/source; historical rows remain LEGACY.
- /upload is protected and reachable from AccountMenu. Login/registration return to it. UploadVideoPage/useUploadOptions/uploadClient offer category/tag loading, validation, progress, processing, retry and success links. Media URL/card/player handle absent thumbnails; detail displays category. Existing video editing, comments and analytics retain their own behavior.
- GET /api/categories is public; existing GET /api/videos/tags remains an array. Detail adds category/source; no new private account fields. JSON registration now rejects absent files and managed upload paths, so E2E fixtures upload the existing sample bytes instead of inventing paths.
- Compose now mounts the writable uploaded_media volume at /media-store and originals read-only at /media-store/imports. Optional ENV_PROTUBE_IMPORT_DIR / pro_tube.import.dir must resolve inside the configured store; startup imports there and MVC falls back there for historical URLs. Without it, dev/prod keep their existing single-store behavior. Backup database, managed volume and original media together. One writer per store.
- Previous statements that upload is absent or Compose can only read apply to the older baseline above. Full RF-8 import provenance/category snapshots, metadata/profile editing and sprint-wide completion are still outside this upload change. MP4 validation is structural without transcoding; thumbnails are limited to 25 megapixels as well as 5 MiB.

## Appearance controls update (2026-11-13)

Party follow-up (2026-11-30): phase 1 and the original interlude are merged through PR #49/#51 (main ab669ac). The reconstructed local revision on feature/party-play-starts follows [004 revised RF-6/7](../../specs/004-party-mode/spec.md): PartyProvider counts the first play of each opening, including autoplay and the prank opened from the catalogue. On the second start, PartyVideoGate immediately displays the separate Rick Roll player on the same page, pausing and retaining the chosen video. Skip/end/error resets the pair and resumes that player without counting it again. Children remain mounted, hidden and inert during the interlude; normal autoplay is suppressed while interrupted. A late resource activates a pending pair without another navigation. Mode/identity reset and exact-title public resource validation remain. No backend/schema/dependency/media changes. Build, 364 frontend tests/coverage and lint pass locally. Browser playback was not repeated after reconstruction because no local backend/media server is running; historical browser evidence above is not new verification. No remote CI, merge or deployment claim for this revision. [Handoff and verification](tasks/party-rick-roll.md).

Local working tree on party--ClairObscur-buttons, based on the committed upload feature 29c7179. No changes to the upload base branch, backend, APIs, database or media. See [spec/plan/verification](../../specs/002-appearance-modes/tasks.md); no remote CI, staging or merge claim.

- App.tsx renders AppearanceControls beside AccountMenu outside Routes, available to guests, session loading/errors and signed-in users. Native dark-mode toggle uses aria-pressed and a visible current-mode label; the native disabled second button reads Modo fiesta · Próximamente.
- index.html loads public/theme-init.js synchronously before the body/React and links public/themes.css. The script reads localStorage protube.theme (dark/light; invalid/missing/denied defaults dark), applying data-theme, data-bs-theme and color-scheme. useTheme/utils/theme.ts keep the root/buttons/preference aligned. Storage failure preserves an in-memory selection for that visit. No system-theme or cross-tab synchronization is introduced.
- public/themes.css centralizes both semantic palettes and Bootstrap/native-control colors. App.css and components/comments.css use these tokens, including interactive/error/success/focus states. UserAvatar retains its stable identity palette through shared CSS variables. No media filters or replacements are applied. Header layout wraps at 320 px; forms and playback remain mounted when toggling. Theme colors change immediately without transitions retaining the old palette; button press transforms remain.
- Party effects, counters, configuration and videos are absent from runtime. The future design in specs/002-appearance-modes defines the seven-color palette/confetti/reduced-motion, account-local cancellation/restoration and the two-normal-completions→interlude rule. It explicitly counts the first ended per normal opening, not page visits; the configurable real Rick Roll resource remains unselected/unverified and must be resolved before implementing that future feature.

## Upload/reactions integration (2026-11-13)

Working tree for feature/sprint3-video-upload combines upload 29c7179 and main 9c67085, without a merge commit or push yet. VideoDetail now preserves dislikesCount/category/source with the 11-argument constructor defaulting to 0/null/LEGACY. VideoService maps LIKE and DISLIKE counts separately and retains upload metadata. Fixtures and regression tests cover the combined contract; evidence in specs/sprint-3/tasks.md I-T1..I-T4.

The canonical merged migration sequence is V5__video_reactions.sql (unchanged from main) then V6__video_upload_metadata.sql (same SQL as the unmerged upload V5). Local databases that already applied the alternative upload V5 need a reviewed history transition before using this integration. A read-only check confirmed that state in the user's development database; no repair, clean, data or schema change was made there. The original appearance working tree, including the user's local VideoDetail edit, is preserved.

## Sprint 2 owner video metadata CRUD (2026-11-15)

On local branch `feature/sprint-2-metadata-feature-expansion-`, Sprint 2 T14/T16/T17/T19 are implemented and verified locally. `DELETE /api/videos/{id}` delegates owner verification and deletion to `VideoService`; the service does not access the media store. JSON registration validates configured-store paths and persists measured media duration. Frontend provides `/videos/new` and `/videos/:id/edit`, with owner controls on video detail. Java 21 `mvn clean verify` passed (163 tests, 1 skipped; JaCoCo gates passed); frontend build/lint/Jest passed (29 suites/184 tests/1 snapshot); isolated Compose Playwright passed 24/24, including metadata CRUD and file preservation. T20 remains external: D3/D4, PR/review/CI and staging evidence are outstanding. See [Sprint 2 task record](../../specs/sprint-2/task.md#cierre-verificado-t14t16t17t19-2026-11-15) and [handoff](tasks/sprint2-video-metadata.md).

## Appearance PR #29 integration (2026-11-13)

party--ClairObscur-buttons now incorporates feature/sprint3-video-upload 77452ef, including reactions/main 9c67085, combined VideoDetail and V5-reactions/V6-upload. Both previous context updates are retained. The appearance change adds themed presentation for video reaction buttons (selected/inactive/hover/focus/pending) without changing their handlers. E2E confirms selection and playback remain intact across theme changes, with 44 px controls at 320 px. Local validation: build/lint, 176 frontend tests and 23 E2E pass; backend tree matches the previously verified integration. PR #29 is the publication target; remote CI status is tracked there. Party mode remains disabled and the local alternative V5 database is not changed.


## Upload file-picker correction (2026-11-17)

Local change on feature/fix-upload-file-picker from main 2984ad5. UploadVideoPage retains the last confirmed user id while AuthProvider revalidates on window focus, following ProfilePage's existing pattern. UploadForm remains mounted with a key by account id; metadata, tag filter and File inputs survive the check for the same account. Its fieldset/submission are disabled during checking. Anonymous/error removes the form and a different id starts a fresh draft. Initial route protection and global AuthProvider behavior are unchanged. No draft persistence across navigation/reload is added. Evidence: specs/sprint-3/tasks.md UP-F1..UP-F3 (233 frontend tests, build/lint and 30 isolated E2E pass); the local running app was updated and checked, without remote publication or database/history changes.


## Fragmented MP4 upload validation (2026-11-17)

Local change from 1208e34 on feature/fix-upload-file-picker. MediaFileValidator now accepts complete fragmented MP4 with zero movie-header duration, deriving timing from track timescales and tfdt/trun with trex/tfhd defaults. Sample-table reads are bounded and run byte ranges must lie in mdat; malformed/incomplete fragments, unknown tracks, missing video samples and arithmetic overflow still return 415. Classic MP4 and upload limits/MIME/auth/storage remain unchanged. This is structural validation, without transcoding or universal codec support. Synthetic unit/HTTP regressions and the user-supplied file in isolated storage passed; Maven verify/coverage and 30 E2E passed. The local running app was updated, its database/history preserved and temporary private media removed. Evidence: specs/sprint-3/tasks.md MP-F1..MP-F3; no remote publication claimed.

## Scoped player accessibility (2026-11-18)

Local change on feature/add_documentacion_sprint-4: reaction controls expose a named group, selected check/underline and pending status; visitor counts use text labels. Video uses playsInline and page-scoped touch/reflow styles. No reaction API or persistence changes. Validation and limits: specs/sprint-4/task.md scoped evidence; frontend build/lint and 234 tests passed, mocked Chromium width matrix passed. Not a merged/released claim.

## Liked videos in the profile (2026-11-22)

`GET /api/users/me/liked-videos` returns the signed-in account's active likes in bounded pages. The profile fetches it when the collection opens. The player sends the existing DELETE request when a selected reaction is pressed again. The repository records dislike-to-like transitions in the existing reaction timestamp. See the [SCRUM-51 handoff](tasks/scrum-51.md) for scope and evidence.

## RF-04 player recommendations

Local feature branch `feat/improve-videoplay-page-buttons-UIX` adds a public, session-aware recommendations endpoint capped at eight. The player measures five rendered description lines and previews the three most-liked comments in portrait. V10 adds audience eligibility with a legacy default of UNCLASSIFIED. [Scope and verification](tasks/rf04-player-recommendations.md).


## Localisation (2026-11-25)

RF-16 uses frontend/src/i18n for es/ca/en, an identity-scoped locale store, a global selector and Intl formatting. Optional registration preferredLanguage is persisted by V11 and returned on private user DTOs. Account/browser manual choice precedes profile language, then Spanish; browser language is not consulted. Subscription screens use the same locale adapter. See [handoff](tasks/language-localisation.md) and [local evidence](../../specs/sprint-4/task.md#rf-16-local-validation); no remote CI/staging verification is implied.
## RF-08 popularity search (2026-11-25)

Local changes on `feat/improve-sorting-video`, baseline `3c266c4`: GET /api/videos accepts sort=relevance/likes/views and audience=ALL/CHILDREN/NOT_CHILDREN. Likes use positive ProTube reactions; views use persisted VideoPlay rows, excluding imported JSON counters and watch history. Explicit popularity ordering precedes SQL pagination with ID ascending ties, exact tag OR/text AND and shared row/count predicates. Existing default relevance and batched summary queries are preserved. V10 audience is read without assigning/changing classifications; ALL includes UNCLASSIFIED. Unknown choices return 400; newest/oldest remain RF-09.

App catalogue controls use q/repeated tag/audience/sort/page in the URL, reset page on criterion changes and restore state on reload/back/forward. useAllVideos includes sort/audience in request identity and cancellation. Local Maven verification, frontend build/lint/tests and four isolated Chromium search flows passed; see [RF-08 evidence and limits](tasks/rf08-search-sorting.md). No shared deployment or merge claim.

User-requested UI refinement: catalogue audience selector offers only All audiences and For children. Tags, audience and sorting controls render only at `/`; other routes retain only the text search controls. Legacy NOT_CHILDREN frontend URLs normalize to ALL; persisted classifications and the backend API are unchanged.

Search bar placement refinement: text search now renders at `/` and numeric `/videos/:id` playback routes; login, register, profile/avatar settings and other routes omit it. Frontend build/lint and 261 tests plus updated-assets Chromium navigation passed; see RF-08 task evidence.

## Modo fiesta, 2026-11-30

Implementación local sobre 0f3b081 en feat/modo-fiesta-on. El control de AppearanceControls activa el catálogo con un único fondo pastel de manchas animadas aleatoriamente, confeti por clic y presentación invertida del buscador. AppRoutes mantiene modo y consulta fiesta en memoria; cambiar de modo vacía la consulta y reinicia la página. PartyEffects monta y limpia portal, animaciones, listeners y temporizadores, con movimiento reducido. Las preferencias normales se recuperan al salir. Esta fase sustituye el anuncio deshabilitado descrito en el histórico de 002. Evidencia en [004-party-mode](../../specs/004-party-mode/tasks.md).


Ampliación de fiesta sobre 24c644f: fondo de 1,5–3 segundos, ocho idiomas temporales (ru/eu/gl/es-x-andaluz/ca/pt/es-AR/en), elección aleatoria al entrar y ca normal al salir. `NormalLocale` conserva es/ca/en para preferencias de cuenta/registro; las actualizaciones de sesión no sustituyen el idioma de fiesta. `partyVideos.ts` configura hasta tres IDs por idioma y `usePartyVideos`/`PartyFeatured` manejan carga, cambio de idioma, 404 y reintento. Arrays aún vacíos: subida admin del MP4 gallego pendiente, excepción autorizada por usuario. Catálogos estáticos completos; revisión lingüística nativa pendiente. Evidencia y límites actualizados en 004-party-mode/tasks.md.


Mejora visual de fiesta (2026-12-01, feature/upgrade-modo-fiesta): PartyEffects añade explosiones CSS de fondo y escucha Tecnocampus fuera de campos editables. Turbo temporal con atributo data-party-turbo, lava 300–600ms y contornos de tarjetas cromáticos. Esc/repetir/salir limpian turbo; movimiento reducido desactiva animación. Tarjetas fiesta usan superficie opaca. Alcance y evidencia en specs/004-party-mode/tasks.md.


Llave adicional ProTube en fiesta: estado extremo temporal en PartyEffects, 200 partículas por clic, 60 emisores de fondo y colores independientes de toda la superficie de cada tarjeta mediante WAAPI. MutationObserver incorpora tarjetas nuevas y cancela las retiradas. Títulos/contadores mantienen fondo claro; movimiento reducido deja colores estáticos. Esc, repetición, salida y cambio a Tecnocampus restauran el nivel correspondiente. Evidencia en spec 004.

Conteo de confeti actualizado: fiesta básica 20, Tecnocampus 100 (x5), ProTube 200 (x10 sobre básica).


Navidad (feature/modo-fiesta-xmas, 2026-12-02): llave navidad fuera de campos editables activa PartyChristmas, decoración independiente compatible con turbo/extremo. Árbol SVG gigante iluminado detrás del contenido, cuatro gnomos laterales bailando (dos en móvil), 80 copos CSS continuos sin crecimiento de nodos. Repetir/Esc/salir limpian; movimiento reducido estático. Evidencia en spec 004.


Decoración navideña ampliada: 240 copos, árboles a izquierda/derecha y gnomos que cruzan el viewport con trayectos/duraciones independientes; cuatro escritorio/dos móvil. Títulos de secciones sobre fondo claro ante los árboles. Movimiento reducido estático.


Rick Roll: corregida integración con los ocho idiomas de fiesta. partyMessages ahora cubre todo Locale; la versión es/ca/en anterior provocaba TypeError al segundo inicio en ru/eu/gl/es-x-andaluz/pt/es-AR. Contador sin cambios, regresión sobre dos pares en todos los idiomas. Evidencia en spec 004/tasks.md.

Jordi (2026-12-04, feat/fiesta-mode-dance): clave Jordi fuera de campos editables en fiesta alterna PartyDancers, cuatro muñecos SVG con foto de perfil y dos logos originales de camiseta (dos móvil). Trayectorias aleatorias WAAPI y baile CSS; no interceptan clics. Repetir/Escape/salir eliminan; movimiento reducido estático. Evidencia y límites en spec 004/tasks.md y tasks/party-dance.md.

Ampliación Jordi RF-16: figuras interactivas (solo botones capturan clics), portátil y tecleo durante 2,5s, explosión/cambio de paleta de lava y reanudación a 3,5s. Una secuencia a la vez; Escape/repetir/salir limpian y restauran paleta base. Accesible por teclado, movimiento reducido sin animación. Evidencia en spec 004/tasks.md.

RF-16 ampliado: clicar un Jordi detiene y pone a todos a programar con símbolos de enfado. Burbuja global (1500–2500ms), estallido cambia lava/base a pastel oscuro; reanudación global a 3500ms. Data-party-hacked temporal preserva contraste de texto expuesto con superficies claras. Sustituye la secuencia individual anterior; evidencia en spec 004/tasks.md.

Jordi: alternancia oscuro/claro original con burbuja clara de retorno; dimensiones x1,30; banner fiesta de ancho completo mantiene logo/modo/idioma arriba izquierda. Modo normal sin cambios. Ver evidencia spec 004/tasks.md.

Destacados de fiesta configurados (2026-12-10): gl 86/82/87, es-AR 98/99/100, ca 89/90, pt 97/96, ru 85/92/91, en 88/103/102. Los 16 IDs verificados por API local. eu/es-x-andaluz pendientes. Sustituye el estado histórico de arrays vacíos; no implica exclusión del catálogo normal. Ver tasks/party-featured-ids.md.

Destacados completados: catalán [89,90,104] y portugués [97,96,105]; terceros IDs confirmados por API local.

Docker local actualizado 2026-12-10 con destacados y selector sin vasco/andaluz; servicio 8080 saludable. Se validaron bundle y 18 IDs.

Modo fiesta disponible ahora en seis idiomas: ruso, gallego, catalán, portugués, argentino e inglés. Vasco/andaluz retirados del selector. Docker local actualizado con 18 IDs y saludable (2026-12-10).

Corrección desplegada: LanguageSelector party ahora contiene ru/gl/ca/pt/es-AR/en (vasco y andaluz removidos de la fuente); PartyFeatured grid centrada. Docker sirve assets index-B5HSUCzl.js/index-vXi8-9fY.css, sin Euskara/Andaluz, IDs presentes; 18 endpoints y contenedor healthy.

Al alternar normal/fiesta se reinician query y filtros (tags, audiencia, orden, página) para mostrar el catálogo recomendado completo. Desplegado en Docker, healthy; backend devuelve 102 vídeos.
