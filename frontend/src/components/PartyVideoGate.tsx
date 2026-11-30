import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocale } from '../i18n/locale';
import { useParty } from '../partyContext';
import type { PartyVideo } from '../utils/partyVideoClient';
import { toMediaUrl } from '../utils/media';
import { partyMessages } from '../utils/partyMessages';
import './partyInterlude.css';

export function PartyVideoGate({ children }: { children: ReactNode }) {
  const party = useParty();
  const interlude = party.enabled && party.started === 2 ? party.video : null;
  const wasInterlude = useRef(false);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (wasInterlude.current && !interlude) content.current?.focus();
    wasInterlude.current = interlude !== null;
  }, [interlude]);
  return (
    <>
      <div ref={content} tabIndex={-1} hidden={!!interlude} inert={!!interlude}>
        {children}
      </div>
      {interlude && <Interlude video={interlude} onFinish={party.consume} />}
    </>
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
