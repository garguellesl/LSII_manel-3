import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

const COLORS = ['#f29c9c', '#8fbdf1', '#f3d978', '#8bceac'];
const MAX_BURSTS = 8;
const BURST_DURATION = 900;

interface Burst {
  id: number;
  x: number;
  y: number;
  particles: CSSProperties[];
}

export function PartyEffects() {
  const lava = useRef<HTMLDivElement>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);

  useLayoutEffect(() => {
    document.documentElement.dataset.party = 'true';
    return () => {
      delete document.documentElement.dataset.party;
    };
  }, []);

  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const animations: Animation[] = [];
    const blobs = Array.from(lava.current?.children ?? []);
    const animate = (blob: Element) => {
      if (motion?.matches || !blob.animate) return;
      const animation = blob.animate(
        [
          { transform: getComputedStyle(blob).transform },
          {
            transform: `translate(${Math.random() * 90 - 20}vw, ${Math.random() * 90 - 20}vh) scale(${0.8 + Math.random() * 0.5})`,
          },
        ],
        { duration: 12000 + Math.random() * 8000, easing: 'ease-in-out', fill: 'forwards' }
      );
      animations.push(animation);
      animation.onfinish = () => {
        (blob as HTMLElement).style.transform = getComputedStyle(blob).transform;
        animations.splice(animations.indexOf(animation), 1);
        animation.cancel();
        animate(blob);
      };
    };
    const stop = () => {
      animations.forEach((animation) => {
        animation.onfinish = null;
        animation.cancel();
      });
      animations.length = 0;
    };
    const updateMotion = () => {
      stop();
      blobs.forEach(animate);
    };
    updateMotion();
    motion?.addEventListener?.('change', updateMotion);
    return () => {
      stop();
      motion?.removeEventListener?.('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    let nextId = 0;
    const timers = new Map<number, ReturnType<typeof setTimeout>>();
    const burst = (event: MouseEvent) => {
      // Keyboard activation has no meaningful pointer coordinates.
      if (event.detail === 0) return;
      const id = nextId++;
      const particles = Array.from(
        { length: 20 },
        (_, index) =>
          ({
            '--dx': `${(Math.random() - 0.5) * 210}px`,
            '--dy': `${Math.random() * -180 - 25}px`,
            '--spin': `${Math.random() * 720 - 360}deg`,
            backgroundColor: COLORS[index % COLORS.length],
            borderRadius: index % 3 === 0 ? '50%' : '2px',
          }) as CSSProperties
      );
      setBursts((current) => [
        ...current.slice(-(MAX_BURSTS - 1)),
        { id, x: event.clientX, y: event.clientY, particles },
      ]);
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          setBursts((current) => current.filter((item) => item.id !== id));
        }, BURST_DURATION)
      );
      if (timers.size > MAX_BURSTS) {
        const oldest = timers.keys().next().value!;
        clearTimeout(timers.get(oldest));
        timers.delete(oldest);
      }
    };
    document.addEventListener('click', burst, true);
    return () => {
      document.removeEventListener('click', burst, true);
      timers.forEach(clearTimeout);
    };
  }, []);

  return createPortal(
    <>
      <div className="party-lava" ref={lava} aria-hidden="true">
        {COLORS.map((color, index) => (
          <div
            key={color}
            className="party-lava-blob"
            style={{
              background: color,
              transform: `translate(${(index % 2) * 60 - 20}vw, ${Math.floor(index / 2) * 65 - 25}vh)`,
            }}
          />
        ))}
      </div>
      <div className="party-confetti" aria-hidden="true">
        {bursts.map((item) => (
          <div key={item.id} className="party-burst" style={{ left: item.x, top: item.y }}>
            {item.particles.map((style, index) => (
              <span key={index} style={style} />
            ))}
          </div>
        ))}
      </div>
    </>,
    document.body
  );
}
