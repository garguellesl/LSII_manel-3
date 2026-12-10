import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { t, useLocale } from '../i18n/locale';
import { useQueue } from '../queueContext';
import { useParty } from '../partyContext';
import { newPlayId, videoClient } from '../utils/videoClient';
import { PlaybackContext } from '../playbackContext';
import { PartyPlayerControls } from './PartyPlayerControls';
import type { OpenOptions, PlaybackMode, PlaybackPip, PlaybackValue, PlaybackVideo } from '../playbackContext';
import './playback.css';

type Opening = {
  videoId: number;
  playId: string;
  state: 'idle' | 'sending' | 'sent';
  // Party generation in which this opening was counted; each opening counts once per generation.
  partyGeneration: number | null;
};
const emptyOpening = (videoId: number): Opening => ({ videoId, playId: '', state: 'idle', partyGeneration: null });
type Rect = { top: number; left: number; width: number; height: number };

/**
 * Owns the single playback instance. The <video> is rendered here, outside the routes, and is
 * never unmounted or moved in the DOM (moving a media element pauses it). Pages only register a
 * slot: while a slot is attached and not minimised the element is positioned over it; otherwise
 * it floats as the mini-player, so internal navigation keeps playing.
 */
export function PlaybackProvider({ children }: { children: ReactNode }) {
  useLocale();
  const navigate = useNavigate();
  const queue = useQueue();
  const party = useParty();
  const interrupted = party.enabled && party.started === 2 && party.video !== null;

  const [video, setVideo] = useState<PlaybackVideo | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [minimised, setMinimised] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [pip, setPip] = useState<PlaybackPip>('inactive');
  const [rect, setRect] = useState<Rect | null>(null);

  const media = useRef<HTMLVideoElement>(null);
  const miniPlayButton = useRef<HTMLButtonElement>(null);
  // Minimise and restore unmount the control that was focused, so focus moves to the control that replaces it.
  const focusRequest = useRef<'mini' | 'page' | null>(null);
  // Mirrors the open video id so open() can detect a repeated open synchronously (StrictMode
  // double effects, restore navigation) without waiting for a render.
  const openedId = useRef<number | null>(null);
  const opening = useRef<Opening>(emptyOpening(0));
  const pendingAutoplay = useRef(false);
  const endedHandled = useRef(false);
  const resumeAfterInterlude = useRef(false);
  const pipSupported = typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled);

  const docked = Boolean(video && slot && !minimised);
  const mode: PlaybackMode = !video ? 'idle' : docked ? 'docked' : 'mini';

  const open = useCallback((next: PlaybackVideo, options: OpenOptions = {}) => {
    if (openedId.current === next.id) return;
    openedId.current = next.id;
    opening.current = emptyOpening(next.id);
    endedHandled.current = false;
    pendingAutoplay.current = Boolean(options.autoplay);
    setAutoplayBlocked(false);
    setMediaFailed(false);
    setVideo(next);
  }, []);

  const restore = useCallback(() => {
    focusRequest.current = 'page';
    setMinimised(false);
  }, []);

  const minimise = useCallback(() => {
    if (!video) return;
    focusRequest.current = 'mini';
    setMinimised(true);
  }, [video]);

  const attachSlot = useCallback((element: HTMLElement | null) => {
    setSlot(element);
    // A page that mounts (opening or restoring) always docks the player.
    if (element) setMinimised(false);
  }, []);

  const close = useCallback(() => {
    const element = media.current;
    element?.pause();
    element?.removeAttribute('src');
    element?.load();
    openedId.current = null;
    opening.current = emptyOpening(0);
    setVideo(null);
    setMinimised(false);
    setPlaying(false);
    setAutoplayBlocked(false);
    setMediaFailed(false);
    // The mini-player's buttons unmount with it; keep focus in a valid place.
    document.getElementById('main-content')?.focus();
  }, []);

  // Keep the element's autoplay consistent with the party hold, as the page used to do.
  useLayoutEffect(() => {
    const element = media.current;
    if (!element) return;
    if (interrupted) {
      resumeAfterInterlude.current = !element.paused;
      element.pause();
    } else if (resumeAfterInterlude.current) {
      resumeAfterInterlude.current = false;
      // Native controls remain available if the browser rejects resuming playback.
      void element.play().catch(() => {});
    }
  }, [interrupted]);

  // Autoplay requested by the queue or by an explicit open, once per new opening.
  useEffect(() => {
    if (!video || !pendingAutoplay.current) return;
    pendingAutoplay.current = false;
    void media.current?.play().catch(() => setAutoplayBlocked(true));
  }, [video]);

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    const onEnter = () => setPip('active');
    const onLeave = () => setPip('inactive');
    element.addEventListener('enterpictureinpicture', onEnter);
    element.addEventListener('leavepictureinpicture', onLeave);
    return () => {
      element.removeEventListener('enterpictureinpicture', onEnter);
      element.removeEventListener('leavepictureinpicture', onLeave);
    };
  }, []);

  useEffect(() => {
    const request = focusRequest.current;
    if (!request) return;
    if (request === 'mini' && mode === 'mini') {
      focusRequest.current = null;
      miniPlayButton.current?.focus();
    } else if (request === 'page' && mode === 'docked') {
      focusRequest.current = null;
      slot?.closest('.video-player')?.querySelector<HTMLElement>('.video-player-title')?.focus();
    }
  }, [mode, slot]);

  // Tracks the slot's position while docked; scrolling and resizing move the fixed element.
  useLayoutEffect(() => {
    if (!docked || !slot) {
      setRect(null);
      return;
    }
    const update = () => {
      const box = slot.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(slot);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [docked, slot]);

  const reportPlay = () => {
    const current = opening.current;
    if (current.state !== 'idle') return;
    if (!current.playId) current.playId = newPlayId();
    current.state = 'sending';
    const { videoId, playId } = current;
    videoClient
      .recordPlay(videoId, playId)
      .then(() => {
        current.state = 'sent';
      })
      .catch(() => {
        current.state = 'idle';
      });
  };

  // Party mode counts each opening once per generation, as the page did when it remounted per video.
  const countParty = () => {
    const current = opening.current;
    if (!party.enabled || current.partyGeneration === party.generation) return;
    current.partyGeneration = party.generation;
    party.start();
  };

  const handleEnded = () => {
    setPlaying(false);
    // A native "ended" can fire twice for one completion: advance the queue at most once.
    if (endedHandled.current) return;
    endedHandled.current = true;
    const next = queue.advance();
    if (next) navigate(`/videos/${next.videoId}`, { state: { autoAdvance: true } });
  };

  const togglePlay = () => {
    const element = media.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => setAutoplayBlocked(true));
    else element.pause();
  };

  const playManually = () => {
    setAutoplayBlocked(false);
    void media.current?.play().catch(() => setAutoplayBlocked(true));
  };

  const retry = () => {
    setMediaFailed(false);
    // Reload the same source: a transient media failure must not need a page reload.
    media.current?.load();
  };

  const togglePip = () => {
    const element = media.current;
    if (!element || !pipSupported) return;
    if (document.pictureInPictureElement === element) {
      void document.exitPictureInPicture().catch(() => setPip('failed'));
      return;
    }
    element
      .requestPictureInPicture()
      .then(() => setPip('active'))
      .catch(() => setPip('failed'));
  };

  const value: PlaybackValue = {
    video,
    mode,
    playing,
    autoplayBlocked,
    mediaFailed,
    pip,
    pipSupported,
    open,
    attachSlot,
    minimise,
    restore,
    togglePlay,
    playManually,
    retry,
    togglePip,
    close,
  };

  const shellClass = [
    'playback-shell',
    mode === 'idle' ? 'playback-shell--idle' : '',
    mode === 'docked' ? (rect && rect.width > 0 ? 'playback-shell--docked' : 'playback-shell--hidden') : '',
    mode === 'mini' ? 'playback-shell--mini' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const shellStyle =
    mode === 'docked' && rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : undefined;

  return (
    <PlaybackContext.Provider value={value}>
      {children}
      <div className={shellClass} style={shellStyle} hidden={interrupted} inert={interrupted}>
        <video
          ref={media}
          className="playback-media"
          controls={!party.enabled}
          playsInline
          autoPlay={!interrupted}
          src={video?.src}
          poster={video?.poster}
          aria-label={video?.title}
          onClick={party.enabled ? togglePlay : undefined}
          onPlay={() => {
            setPlaying(true);
            if (interrupted) media.current?.pause();
            else countParty();
          }}
          onPlaying={() => {
            setPlaying(true);
            reportPlay();
          }}
          onPause={() => setPlaying(false)}
          onEnded={handleEnded}
          onError={() => {
            if (video) setMediaFailed(true);
          }}
        >
          {t('player.yourBrowserDoesNotSupportVideoPlayback')}
        </video>
        {party.enabled && video && !interrupted && (
          <PartyPlayerControls key={video.id} media={media} playing={playing} onTogglePlay={togglePlay} />
        )}
        {mode === 'mini' && video && (
          <div className="playback-mini-bar" role="group" aria-label={t('player.miniPlayer')}>
            <span className="playback-mini-title">{video.title}</span>
            <div className="playback-mini-actions">
              <button
                ref={miniPlayButton}
                type="button"
                onClick={togglePlay}
                aria-label={playing ? t('player.miniPause') : t('player.miniPlay')}
              >
                <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
              </button>
              <Link to={`/videos/${video.id}`} onClick={restore} className="playback-mini-restore">
                {t('player.restorePlayer')}
              </Link>
              {pipSupported && (
                <button type="button" onClick={togglePip}>
                  {pip === 'active' ? t('player.pipExit') : t('player.pipEnter')}
                </button>
              )}
              <button type="button" onClick={close} aria-label={t('player.miniClose')}>
                <span aria-hidden="true">×</span>
              </button>
            </div>
            {pip === 'failed' && (
              <p role="alert" className="playback-mini-error">
                {t('player.pipFailed')}
              </p>
            )}
          </div>
        )}
      </div>
    </PlaybackContext.Provider>
  );
}

export default PlaybackProvider;
