import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useLocale } from '../i18n/locale';
import { useParty } from '../partyContext';
import type { PartyVideo } from '../utils/partyVideoClient';
import { toMediaUrl } from '../utils/media';
import { partyMessages } from '../utils/partyMessages';
import './partyInterlude.css';

export function PartyVideoGate({ videoId, children }: { videoId: string | undefined; children: ReactNode }) {
  const party = useParty();
  const location = useLocation();
  const resource = party.enabled && party.completed === 2 && String(party.video?.id) !== videoId ? party.video : null;
  return (
    <Opening key={`${party.generation}:${location.key}`} resource={resource}>
      {children}
    </Opening>
  );
}

function Opening({ resource, children }: { resource: PartyVideo | null; children: ReactNode }) {
  // Decide only on opening: the second completion never interrupts the current video.
  const [interlude, setInterlude] = useState(resource);
  const wasInterlude = useRef(resource !== null);
  const content = useRef<HTMLDivElement>(null);
  const { consume } = useParty();
  const finish = useCallback(() => setInterlude(null), []);
  useEffect(() => {
    if (interlude) consume();
  }, [consume, interlude]);
  useEffect(() => {
    if (wasInterlude.current && !interlude) content.current?.focus();
  }, [interlude]);
  return (
    <div ref={content} tabIndex={-1}>
      {interlude ? <Interlude video={interlude} onFinish={finish} /> : children}
    </div>
  );
}

function Interlude({ video, onFinish }: { video: PartyVideo; onFinish: () => void }) {
  useLocale();
  const messages = partyMessages();
  const media = useRef<HTMLVideoElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const element = media.current!;
    let active = true;
    skip.current?.focus();
    try {
      Promise.resolve(element.play()).catch(() => {
        if (active) setBlocked(true);
      });
    } catch {
      setBlocked(true);
    }
    return () => {
      active = false;
      element.pause();
    };
  }, []);
  const play = () => {
    try {
      Promise.resolve(media.current?.play()).catch(() => setBlocked(true));
    } catch {
      setBlocked(true);
    }
  };
  return (
    <main className="party-interlude" aria-labelledby="party-interlude-title">
      <h1 id="party-interlude-title">{messages.title}</h1>
      <p>{messages.description}</p>
      <video
        ref={media}
        src={toMediaUrl(video.videoUrl)}
        aria-label={video.title}
        controls
        playsInline
        disablePictureInPicture
        onEnded={onFinish}
        onError={onFinish}
        onPlaying={() => setBlocked(false)}
      />
      <div className="party-interlude-actions">
        <button ref={skip} type="button" onClick={onFinish}>
          {messages.skip}
        </button>
        {blocked && (
          <button type="button" onClick={play}>
            {messages.play}
          </button>
        )}
      </div>
      {blocked && <p role="status">{messages.blocked}</p>}
    </main>
  );
}
