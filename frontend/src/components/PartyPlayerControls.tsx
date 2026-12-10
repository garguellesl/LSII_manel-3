import { useEffect, useRef, useState, type RefObject } from 'react';
import { t, useLocale } from '../i18n/locale';
import { partyVolumeMessages } from '../utils/partyVolumeMessages';
import { PartyVolumeControl } from './PartyVolumeControl';

const clock = (seconds: number) => {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
};

export function PartyPlayerControls({
  media,
  playing,
  onTogglePlay,
}: {
  media: RefObject<HTMLVideoElement | null>;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  useLocale();
  const messages = partyVolumeMessages();
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenFailed, setFullscreenFailed] = useState(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    const element = media.current!;
    const sync = () => {
      setTime(Number.isFinite(element.currentTime) ? element.currentTime : 0);
      setDuration(Number.isFinite(element.duration) && element.duration > 0 ? element.duration : 0);
    };
    const onFullscreen = () => setFullscreen(document.fullscreenElement === element.parentElement);
    sync();
    element.addEventListener('timeupdate', sync);
    element.addEventListener('durationchange', sync);
    element.addEventListener('loadedmetadata', sync);
    element.addEventListener('emptied', sync);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      active.current = false;
      element.removeEventListener('timeupdate', sync);
      element.removeEventListener('durationchange', sync);
      element.removeEventListener('loadedmetadata', sync);
      element.removeEventListener('emptied', sync);
      document.removeEventListener('fullscreenchange', onFullscreen);
      if (document.fullscreenElement === element.parentElement) void document.exitFullscreen?.().catch(() => {});
    };
  }, [media]);

  const toggleFullscreen = async () => {
    try {
      setFullscreenFailed(false);
      if (document.fullscreenElement === media.current?.parentElement) await document.exitFullscreen();
      else {
        const shell = media.current?.parentElement;
        if (!shell?.requestFullscreen) throw new Error('Fullscreen unavailable');
        await shell.requestFullscreen();
      }
    } catch {
      if (active.current) setFullscreenFailed(true);
    }
  };

  return (
    <div className="party-player-controls">
      <button type="button" onClick={onTogglePlay} aria-label={playing ? t('player.miniPause') : t('player.miniPlay')}>
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
      </button>
      <input
        className="party-player-seek"
        type="range"
        aria-label={messages.seek}
        aria-valuetext={`${clock(time)} / ${clock(duration)}`}
        min="0"
        max={duration || 1}
        step="0.1"
        value={Math.min(time, duration)}
        disabled={!duration}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (media.current && duration && Number.isFinite(next)) {
            media.current.currentTime = Math.max(0, Math.min(next, duration));
            setTime(media.current.currentTime);
          }
        }}
      />
      <span className="party-player-time" aria-hidden="true">
        {clock(time)} / {clock(duration)}
      </span>
      <PartyVolumeControl media={media} />
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        aria-label={fullscreen ? messages.exitFullscreen : messages.fullscreen}
      >
        <span aria-hidden="true">⛶</span>
      </button>
      {fullscreenFailed && (
        <p className="party-player-error" role="alert">
          {messages.fullscreenFailed}
        </p>
      )}
    </div>
  );
}
