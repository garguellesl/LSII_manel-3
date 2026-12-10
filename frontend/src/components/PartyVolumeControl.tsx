import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { useLocale } from '../i18n/locale';
import { partyVolumeMessages } from '../utils/partyVolumeMessages';
import './partyVolume.css';

type Hold = { since: number; pointerId?: number; key?: string };
type Motion = { phase: 'idle' | 'charging' | 'flying'; power: number; flight: number };
const idle: Motion = { phase: 'idle', power: 0, flight: 0 };
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const landingX = (power: number) => 26 + power * 256;
const loadedPoint = (power: number) => {
  const radians = (power * 75 * Math.PI) / 180;
  return {
    x: 26 + 64 * Math.cos(radians) - 8 * Math.sin(radians),
    y: 104 - 64 * Math.sin(radians) - 8 * Math.cos(radians),
  };
};

export function PartyVolumeControl({ media }: { media: RefObject<HTMLVideoElement | null> }) {
  useLocale();
  const messages = partyVolumeMessages();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const hold = useRef<Hold | null>(null);
  const frame = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [motion, setMotion] = useState<Motion>(idle);
  const reduced = useRef(false);

  const stopFrame = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);
  const cancel = useCallback(() => {
    hold.current = null;
    stopFrame();
    setMotion(idle);
  }, [stopFrame]);
  const apply = (power: number) => {
    const element = media.current;
    if (!element) return;
    element.volume = clamp(power);
    element.muted = false;
    setVolume(element.volume);
    setMuted(false);
  };

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    const sync = () => {
      setVolume(element.volume);
      setMuted(element.muted);
    };
    sync();
    element.addEventListener('volumechange', sync);
    const visibility = () => {
      if (document.hidden) cancel();
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        cancel();
        setOpen(false);
      }
    };
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('pointerdown', outside);
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updateMotion = () => {
      reduced.current = preference?.matches ?? false;
      if (reduced.current && !hold.current) cancel();
    };
    updateMotion();
    preference?.addEventListener('change', updateMotion);
    return () => {
      hold.current = null;
      stopFrame();
      element.removeEventListener('volumechange', sync);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('pointerdown', outside);
      preference?.removeEventListener('change', updateMotion);
    };
  }, [media, cancel, stopFrame]);

  const start = (input: Omit<Hold, 'since'>) => {
    if (hold.current || !media.current) return;
    stopFrame();
    const since = performance.now();
    hold.current = { ...input, since };
    apply(0);
    setMotion({ phase: 'charging', power: 0, flight: 0 });
    const tick = () => {
      if (!hold.current) return;
      const power = clamp((performance.now() - since) / 5000);
      apply(power);
      setMotion({ phase: 'charging', power, flight: 0 });
      frame.current = power < 1 ? requestAnimationFrame(tick) : null;
    };
    frame.current = requestAnimationFrame(tick);
  };
  const release = () => {
    if (!hold.current) return;
    const power = clamp((performance.now() - hold.current.since) / 5000);
    hold.current = null;
    stopFrame();
    apply(power);
    if (reduced.current) {
      setMotion(idle);
      return;
    }
    const since = performance.now();
    setMotion({ phase: 'flying', power, flight: 0 });
    const fly = () => {
      const flight = clamp((performance.now() - since) / 650);
      setMotion(flight < 1 ? { phase: 'flying', power, flight } : idle);
      frame.current = flight < 1 ? requestAnimationFrame(fly) : null;
    };
    frame.current = requestAnimationFrame(fly);
  };
  const close = () => {
    cancel();
    toggle.current?.focus();
    setOpen(false);
  };

  const effective = muted ? 0 : volume;
  const angle =
    motion.phase === 'charging'
      ? motion.power * 75
      : motion.phase === 'flying'
        ? motion.power * 75 * Math.max(0, 1 - motion.flight / 0.18)
        : 0;
  const from = loadedPoint(motion.power);
  const t = motion.flight;
  const ball =
    motion.phase === 'charging'
      ? from
      : motion.phase === 'flying'
        ? {
            x: from.x + (landingX(motion.power) - from.x) * t,
            y: from.y + (132 - from.y) * t - 4 * (36 + motion.power * 30) * t * (1 - t),
          }
        : { x: landingX(effective), y: 132 };

  return (
    <div
      ref={root}
      className="party-volume"
      data-phase={motion.phase}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        if (!hold.current && !root.current?.contains(document.activeElement)) setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          cancel();
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="party-volume-toggle"
        aria-label={messages.volume}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
          <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
          <path
            d={muted || volume === 0 ? 'm16 9 5 6m0-6-5 6' : 'M16 8q5 4 0 8m3-11q8 7 0 14'}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          />
        </svg>
      </button>
      <div id={`${id}-panel`} className="party-volume-panel" hidden={!open}>
        <div className="party-volume-heading">
          <strong>{messages.volume}</strong>
          <output aria-label={messages.volume} aria-live="off">
            {Math.round(effective * 100)}%
          </output>
          <button type="button" onClick={close} aria-label={messages.close}>
            ×
          </button>
        </div>
        <button
          type="button"
          className="party-volume-launch"
          aria-label={messages.charge}
          aria-describedby={`${id}-hint`}
          aria-keyshortcuts="Space Enter ArrowUp ArrowDown ArrowLeft ArrowRight Home End"
          onPointerDown={(event) => {
            if (event.button !== 0 || event.isPrimary === false || hold.current) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture?.(event.pointerId);
            start({ pointerId: event.pointerId });
          }}
          onPointerUp={(event) => {
            if (hold.current && hold.current.key === undefined && hold.current.pointerId === event.pointerId) release();
          }}
          onPointerCancel={cancel}
          onLostPointerCapture={() => {
            if (hold.current) cancel();
          }}
          onBlur={cancel}
          onKeyDown={(event) => {
            if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault();
              if (!event.repeat) start({ key: event.key });
            } else if (['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              cancel();
              const delta = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -0.05 : 0.05;
              apply(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : Math.round((effective + delta) * 100) / 100);
            }
          }}
          onKeyUp={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && hold.current?.key === event.key) {
              event.preventDefault();
              release();
            }
          }}
        >
          <svg viewBox="0 0 308 160" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-arm`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" />
                <stop offset="1" stopColor="#c9d2e3" />
              </linearGradient>
              <radialGradient id={`${id}-ball`} cx="32%" cy="25%" r="75%">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.5" stopColor="#f4f7ff" />
                <stop offset="1" stopColor="#b5c3da" />
              </radialGradient>
              <filter id={`${id}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
              </filter>
            </defs>
            <path d="M26 140H282" stroke="#51617d" strokeWidth="4" strokeLinecap="round" />
            <path d={`M26 140H${landingX(effective)}`} stroke="#f5f7ff" strokeWidth="5" strokeLinecap="round" />
            {[0, 25, 50, 75, 100].map((n) => (
              <g key={n}>
                <path d={`M${landingX(n / 100)} 140v5`} stroke="#aebbd2" />
                <text x={landingX(n / 100)} y="158" textAnchor="middle" fill="#d5dced" fontSize="10">
                  {n}
                </text>
              </g>
            ))}
            <ellipse cx="31" cy="134" rx="29" ry="3" fill="#000" opacity="0.3" />
            <g filter={`url(#${id}-shadow)`}>
              <path d="M7 122h48l4 5H3z" fill={`url(#${id}-arm)`} />
              <path
                d="m12 121 14-26 15 26M19 113h15"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="m8 123 31-4 14 4" fill="none" stroke="#a8b7d0" strokeWidth="1" />
              {[12, 49].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="128" r="6" fill="#172238" stroke="#fff" strokeWidth="2.5" />
                  <circle cx={x} cy="128" r="1.7" fill="#fff" />
                  <path d={`M${x - 3} 125l6 6m0-6-6 6`} stroke="#a8b7d0" strokeWidth="1" />
                </g>
              ))}
            </g>
            <g className="party-volume-arm" transform={`rotate(${-angle} 26 104)`} filter={`url(#${id}-shadow)`}>
              <path d="M17 101h76v7H17a3.5 3.5 0 0 1 0-7Z" fill={`url(#${id}-arm)`} />
              <path d="M33 103h43" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
              <path
                d="M79 96c0 8 4 14 11 14s11-6 11-14"
                fill="#d5deed"
                stroke="#fff"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path d="M20 99v11m4-11v11m4-11v11m4-11v11" stroke="#8394b2" strokeWidth="1.4" />
            </g>
            <circle cx="26" cy="104" r="5.5" fill="#fff" stroke="#8495b1" strokeWidth="1.5" />
            <circle cx="26" cy="104" r="2" fill="#526580" />
            <circle
              className="party-volume-ball"
              cx={ball.x}
              cy={ball.y}
              r="8"
              fill={`url(#${id}-ball)`}
              stroke="#fff"
              strokeWidth="1"
              filter={`url(#${id}-shadow)`}
            />
          </svg>
        </button>
        <div className="party-volume-footer">
          <button
            type="button"
            aria-label={muted ? messages.unmute : messages.mute}
            onClick={() => {
              cancel();
              if (media.current) {
                media.current.muted = !media.current.muted;
                setMuted(media.current.muted);
              }
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
              <path
                d={muted ? 'M16 8q5 4 0 8' : 'm16 9 5 6m0-6-5 6'}
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          </button>
        </div>
        <p id={`${id}-hint`}>{messages.hint}</p>
      </div>
    </div>
  );
}
