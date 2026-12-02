import { partyText, partyMessage } from '../i18n/locale';
import { localizeMessage, t, useLocale, plural, formatNumber, categoryLabel } from '../i18n/locale';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useVideo } from '../useVideo';
import type { VideoDetail } from '../useVideo';
import { toMediaUrl } from '../utils/media';
import { useAuth } from '../auth/AuthContext';
import { VideoTagEditor } from './VideoTagEditor';
import { Recommendations } from './Recommendations';
import { CommentSection } from './CommentSection';
import { ConfirmDialog } from './ConfirmDialog';
import { UserAvatar } from './UserAvatar';
import { CreatorSubscription } from './CreatorSubscription';
import { videoClient } from '../utils/videoClient';
import { watchLaterClient } from '../utils/watchLaterClient';
import axios from 'axios';
import { mutate } from '../apiClient';
import { getEnv } from '../utils/Env';
import { PartyVideoGate } from './PartyVideoGate';
import { usePlayback } from '../playbackContext';
import { useQueue } from '../queueContext';
import { QueuePanel } from './QueuePanel';

type NavigationState = { autoAdvance?: boolean } | null;

export function VideoPlayerPage() {
  useLocale();
  const { id } = useParams();
  const { loading, message, value } = useVideo(id);
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { advance } = useQueue();
  const autoAdvance = Boolean((location.state as NavigationState)?.autoAdvance);

  useEffect(() => {
    if (loading !== 'notFound' || !autoAdvance) return;
    // Consume the flag immediately: a later reload of this same missing video must show the
    // normal 404 instead of re-triggering a skip.
    navigate(location.pathname, { replace: true, state: {} });
    const next = advance();
    if (next) navigate(`/videos/${next.videoId}`, { state: { autoAdvance: true } });
  }, [loading, autoAdvance, location.pathname, navigate, advance]);

  return (
    <PartyVideoGate>
      <main className="video-player-page">
        <Link to="/" className="back-link" aria-label={t('player.backToVideos')} title={t('player.backToVideos')}>
          <span aria-hidden="true">←</span>
        </Link>
        {loading === 'loading' && <PlayerSkeleton />}
        {loading === 'notFound' && !autoAdvance && (
          <p className="video-player-status" role="alert">
            {' '}
            {t('player.videoNotFound')}{' '}
          </p>
        )}
        {loading === 'error' && (
          <div className="video-player-status" role="alert">
            <h3>{t('catalogue.error')}</h3> <p>{localizeMessage(message)}</p>
          </div>
        )}
        {loading === 'success' && value && (
          <VideoPlayer
            key={value.id}
            video={value}
            editable={auth.status === 'authenticated' && auth.user?.accountName === value.user}
          />
        )}
      </main>
    </PartyVideoGate>
  );
}

function PlayerSkeleton() {
  useLocale();
  return (
    <div className="video-player-skeleton" role="status" aria-busy="true">
      <span className="video-player-skeleton-media" aria-hidden="true" />
      <span className="video-player-skeleton-line" aria-hidden="true" />
      <span className="video-player-skeleton-line video-player-skeleton-line--short" aria-hidden="true" />
      <span className="video-player-skeleton-label">{t('player.loadingVideo')}</span>
    </div>
  );
}

function VideoPlayer({ video: value, editable }: { video: VideoDetail; editable: boolean }) {
  useLocale();
  const playback = usePlayback();
  const [tags, setTags] = useState(value.tags);
  const auth = useAuth();
  const queue = useQueue();
  const location = useLocation();
  const navigate = useNavigate();
  // Captured once at mount: this component remounts per video (key={value.id} on the parent),
  // so the flag arriving via navigation state is only ever relevant for this one opening.
  const [arrivedViaAutoAdvance] = useState(() => Boolean((location.state as NavigationState)?.autoAdvance));
  const [reaction, setReaction] = useState<'LIKE' | 'DISLIKE' | null>(null);
  const [counts, setCounts] = useState({ likes: value.likesCount ?? 0, dislikes: value.dislikesCount ?? 0 });
  const [saving, setSaving] = useState(false);
  const [reactionError, setReactionError] = useState('');
  const [watchLaterSaved, setWatchLaterSaved] = useState(false);
  // The real state has not loaded yet: the control stays disabled so a click can never send
  // the opposite action of what the server actually has. A failed check still unblocks it
  // (default to "not saved"; save/remove are both idempotent, so a wrong guess self-corrects
  // on the next click) rather than leaving it disabled forever.
  const [watchLaterKnown, setWatchLaterKnown] = useState(false);
  const [watchLaterPending, setWatchLaterPending] = useState(false);
  const [watchLaterError, setWatchLaterError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (auth.status === 'authenticated')
      axios
        .get(`${getEnv().API_BASE_URL}/videos/${value.id}/reaction`, { withCredentials: true })
        .then(({ data }) => setReaction(data.liked ? 'LIKE' : data.disliked ? 'DISLIKE' : null))
        .catch(() => {});
  }, [auth.status, value.id]);
  // Anonymous visitors never see the Watch Later control and never trigger this call.
  useEffect(() => {
    if (auth.status !== 'authenticated') return;
    setWatchLaterKnown(false);
    setWatchLaterError('');
    const request = new AbortController();
    watchLaterClient
      .state(value.id, request.signal)
      .then((data) => {
        setWatchLaterSaved(data.saved);
        setWatchLaterKnown(true);
      })
      .catch(() => {
        if (request.signal.aborted) return;
        // Unblock the control instead of leaving it disabled forever: it defaults to "not
        // saved", and both save/remove are idempotent, so a wrong guess self-corrects on click.
        setWatchLaterKnown(true);
        setWatchLaterError(t('player.couldNotCheckYourWatchLaterStatePleaseTryAgain'));
      });
    return () => request.abort();
  }, [auth.status, value.id]);
  const toggleWatchLater = async () => {
    setWatchLaterPending(true);
    setWatchLaterError('');
    try {
      if (watchLaterSaved) await watchLaterClient.remove(value.id);
      else await watchLaterClient.save(value.id);
      setWatchLaterSaved((current) => !current);
    } catch {
      setWatchLaterError(t('player.couldNotUpdateYourWatchLaterListPleaseTryAgain'));
    } finally {
      setWatchLaterPending(false);
    }
  };
  const { open } = playback;
  useEffect(() => {
    // Consume the flag immediately: reloading this same video must not repeat the autoplay request.
    if (arrivedViaAutoAdvance) navigate(location.pathname, { replace: true, state: {} });
    open(
      { id: value.id, title: value.title, src: toMediaUrl(value.videoUrl), poster: toMediaUrl(value.thumbnailUrl) },
      { autoplay: arrivedViaAutoAdvance }
    );
  }, [
    arrivedViaAutoAdvance,
    location.pathname,
    navigate,
    open,
    value.id,
    value.title,
    value.videoUrl,
    value.thumbnailUrl,
  ]);
  const react = async (kind: 'likes' | 'dislikes') => {
    const targetReaction = kind === 'likes' ? 'LIKE' : 'DISLIKE';
    setSaving(true);
    setReactionError('');
    try {
      const result = await mutate<{ liked: boolean; disliked: boolean; likesCount: number; dislikesCount: number }>(
        `/videos/${value.id}/${kind}`,
        null,
        reaction === targetReaction ? 'delete' : 'post'
      );
      setReaction(result.liked ? 'LIKE' : result.disliked ? 'DISLIKE' : null);
      setCounts({ likes: result.likesCount, dislikes: result.dislikesCount });
    } catch {
      setReactionError(t('player.couldNotUpdateYourReactionPleaseTryAgain'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVideo = () => {
    setDeleting(true);
    setDeleteError('');
    videoClient
      .deleteVideo(value.id)
      .then(() => navigate('/', { state: { flash: 'Vídeo eliminado.' } }))
      .catch(() => setDeleteError('No se ha podido eliminar el vídeo. Inténtalo de nuevo.'))
      .finally(() => setDeleting(false));
  };

  return (
    <article className="video-player">
      <div className="video-player-main">
        <div ref={playback.attachSlot} className="playback-slot">
          {playback.mode === 'mini' && (
            <>
              <p>{t('player.playingInMiniPlayer')}</p>
              <button type="button" onClick={playback.restore}>
                {t('player.restorePlayer')}
              </button>
            </>
          )}
        </div>
        <div className="playback-slot-actions">
          {playback.mode === 'docked' && (
            <button type="button" onClick={playback.minimise}>
              {t('player.minimisePlayer')}
            </button>
          )}
          {playback.pipSupported && playback.mode !== 'idle' && (
            <button type="button" onClick={playback.togglePip}>
              {playback.pip === 'active' ? t('player.pipExit') : t('player.pipEnter')}
            </button>
          )}
        </div>
        {playback.pip === 'failed' && (
          <p role="alert" className="video-pip-error">
            {t('player.pipFailed')}
          </p>
        )}
        {playback.mediaFailed && (
          <div className="video-media-error" role="alert">
            <p>{t('player.thisVideoCouldNotBePlayedTheFileMayBe')}</p>
            <button type="button" onClick={playback.retry}>
              {' '}
              {t('player.retryPlayback')}{' '}
            </button>
          </div>
        )}
        {playback.autoplayBlocked && (
          <div className="video-autoplay-blocked" role="status">
            <p>{t('player.autoplayBlocked')}</p>
            <button type="button" onClick={playback.playManually}>
              {t('player.playManually')}
            </button>
          </div>
        )}
        {/* tabIndex -1: receives focus when the player is restored from the mini-player. */}
        <h1 className="video-player-title" tabIndex={-1}>
          {value.title}
        </h1>
        <VideoMetaRow video={value} />
        {value.user && (
          // The public author carries the editable name and avatar; value.user remains the
          // account name and keeps deciding ownership.
          <p className="video-creator">
            <UserAvatar name={value.user} src={value.author?.avatarUrl} size="small" />
            <span className="video-creator-label">{t('player.uploadedBy')}</span>
            {value.author ? (
              <Link className="video-player-user" to={`/creators/${value.author.id}`}>
                {value.author.displayName || value.user}
              </Link>
            ) : (
              <strong className="video-player-user">{value.user}</strong>
            )}
          </p>
        )}
        {value.author && <CreatorSubscription creatorId={value.author.id} />}
        {editable && (
          <div className="video-owner-actions">
            {/* RF-2 owner editing lives in its own route; this is its entry point. */}
            <Link to={`/videos/${value.id}/edit`}>{partyText('party.editVideoData', 'Editar datos del vídeo')}</Link>
            <button ref={deleteButtonRef} type="button" disabled={deleting} onClick={() => setConfirmDeleteOpen(true)}>
              {partyText('party.deleteVideo', 'Eliminar vídeo')}
            </button>
            <ConfirmDialog
              open={confirmDeleteOpen}
              title={partyText('party.confirmDeleteVideo', '¿Eliminar este vídeo?')}
              description={partyText('party.keepMediaFile', 'El archivo del almacén se conservará.')}
              confirmLabel={partyText('party.delete', 'Eliminar')}
              cancelLabel={partyText('party.cancel', 'Cancelar')}
              busy={deleting}
              busyLabel={partyText('party.deleting', 'Eliminando…')}
              error={partyMessage(deleteError)}
              onConfirm={handleDeleteVideo}
              onCancel={() => {
                setConfirmDeleteOpen(false);
                setDeleteError('');
                deleteButtonRef.current?.focus();
              }}
            />
          </div>
        )}
        <VideoDescription videoId={value.id} text={value.description} />
        <div className="video-reactions" role="group" aria-label={t('catalogue.videoReactions')} aria-busy={saving}>
          {(['likes', 'dislikes'] as const).map((kind) => {
            const label = kind === 'likes' ? t('comments.like') : t('player.dislike');
            const selected = reaction === (kind === 'likes' ? 'LIKE' : 'DISLIKE');
            const icon = <span aria-hidden="true">{kind === 'likes' ? '👍' : '👎'}</span>;
            return (
              <div className="video-reaction-item" key={kind}>
                {auth.status === 'authenticated' ? (
                  <button
                    className="video-reaction-button"
                    type="button"
                    disabled={saving}
                    aria-label={`${label} ${formatNumber(counts[kind])}`}
                    aria-pressed={selected}
                    onClick={() => void react(kind)}
                  >
                    {icon}
                    {selected && (
                      <span className="video-reaction-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                ) : (
                  <Link
                    className="video-reaction-button"
                    to="/login"
                    aria-label={t(kind === 'likes' ? 'player.signInLike' : 'player.signInDislike')}
                  >
                    {icon}
                  </Link>
                )}
                <span className="video-reaction-count">
                  {plural(kind === 'likes' ? 'player.likes' : 'player.dislikes', counts[kind])}
                </span>
              </div>
            );
          })}
          {auth.status !== 'authenticated' && (
            <span className="video-reaction-summary">
              👍 {counts.likes} · 👎 {counts.dislikes}
            </span>
          )}
        </div>
        <p className="video-reaction-status" role="status">
          {saving ? t('player.updatingReaction') : ''}
        </p>
        {reactionError && <p role="alert">{localizeMessage(reactionError)}</p>}
        {auth.status === 'authenticated' && (
          <div className="video-watch-later">
            <button
              type="button"
              disabled={watchLaterPending || !watchLaterKnown}
              aria-pressed={watchLaterSaved}
              aria-label={t('player.addToWatchLater')}
              onClick={() => void toggleWatchLater()}
            >
              {watchLaterSaved ? t('player.removeFromWatchLater') : t('player.addToWatchLater')}
            </button>
            <span className="video-watch-later-status" role="status">
              {watchLaterPending ? t('player.updatingWatchLater') : ''}
            </span>
            {watchLaterError && <p role="alert">{localizeMessage(watchLaterError)}</p>}
          </div>
        )}
        <div className="video-queue-actions">
          <button
            type="button"
            onClick={() => queue.add({ videoId: value.id, title: value.title, thumbnailUrl: value.thumbnailUrl })}
          >
            {t('player.addToQueue')}
          </button>
        </div>
        <VideoTagEditor videoId={value.id} tags={tags} editable={editable} onTagsSaved={setTags} />
      </div>
      <CommentSection videoId={value.id} />
      <QueuePanel />
      <Recommendations videoId={value.id} />
    </article>
  );
}

// Likes and dislikes stay in the reaction controls below, so they are not repeated here.
// The comment count is left out too: it comes from the video detail fetched once on
// load, so it would go stale the moment someone posts in the discussion right below.
function VideoMetaRow({ video }: { video: VideoDetail }) {
  useLocale();
  const items: ReactNode[] = [];
  if (typeof video.viewsCount === 'number')
    items.push(
      <li key="views" className="video-meta-item">
        {plural('player.views', video.viewsCount)}
      </li>
    );
  if (video.category)
    items.push(
      <li key="category" className="video-meta-item video-meta-category">
        {categoryLabel(video.category)}
      </li>
    );
  // Legacy UNCLASSIFIED videos show no audience label (RF-12).
  if (video.audience === 'CHILDREN' || video.audience === 'NOT_CHILDREN')
    items.push(
      <li key="audience" className="video-meta-item video-meta-audience">
        {video.audience === 'CHILDREN' ? t('upload.audienceChildren') : t('upload.audienceNotChildren')}
      </li>
    );
  if (items.length === 0) return null;
  return (
    <ul className="video-meta-row" aria-label={t('player.videoDetails')}>
      {items}
    </ul>
  );
}

function VideoDescription({ videoId, text }: { videoId: number; text: string }) {
  useLocale();
  const [expanded, setExpanded] = useState(false);
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [collapsible, setCollapsible] = useState(false);
  useLayoutEffect(() => {
    const element = paragraph.current;
    if (!element) return;
    const measure = () => {
      const limit = expanded ? Math.ceil(parseFloat(getComputedStyle(element).lineHeight) * 5) : element.clientHeight;
      const overflowing = element.scrollHeight > limit;
      setCollapsible(overflowing);
      if (!overflowing) setExpanded(false);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [text, expanded]);
  if (!text) return null;
  const descriptionId = `video-description-${videoId}`;
  const clamped = !expanded;

  return (
    <div className="video-description">
      <p
        ref={paragraph}
        id={descriptionId}
        className={`video-player-description${clamped ? ' video-player-description--clamped' : ''}`}
      >
        {text}
      </p>
      {collapsible && (
        <button
          type="button"
          className="video-description-toggle"
          aria-expanded={expanded}
          aria-controls={descriptionId}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? t('player.showLess') : t('player.showMore')}
        </button>
      )}
    </div>
  );
}

export default VideoPlayerPage;
