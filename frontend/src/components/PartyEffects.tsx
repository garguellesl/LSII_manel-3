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

const SECRET = 'tecnocampus';

function fireworkStyle(): CSSProperties {
  return {
    left: `${5 + Math.random() * 90}%`,
    top: `${8 + Math.random() * 80}%`,
    '--firework-color': ['#df4384', '#386fe0', '#e6a51a', '#179b77', '#934ee3'][Math.floor(Math.random() * 5)],
    '--firework-delay': `${-Math.random() * 7}s`,
    '--firework-duration': `${4 + Math.random() * 4}s`,
  } as CSSProperties;
}

export function PartyEffects() {
  const lava = useRef<HTMLDivElement>(null);
  const [turbo, setTurbo] = useState(false);
  const [fireworks, setFireworks] = useState(() => Array.from({ length: 6 }, fireworkStyle));

  useEffect(() => {
    let sequence = '';
    let lastKey = 0;
    const keydown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        target?.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]'
        )
      ) {
        sequence = '';
        return;
      }
      if (event.key === 'Escape') {
        sequence = '';
        setTurbo(false);
        return;
      }
      if (event.repeat || event.key === 'Shift') return;
      if (event.key.length !== 1 || !/^[a-z]$/i.test(event.key)) {
        sequence = '';
        return;
      }
      const now = Date.now();
      if (now - lastKey > 2000) sequence = '';
      lastKey = now;
      sequence = (sequence + event.key.toLowerCase()).slice(-SECRET.length);
      if (sequence === SECRET) {
        setTurbo((value) => !value);
        sequence = '';
      }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, []);

  useLayoutEffect(() => {
    if (turbo) document.documentElement.dataset.partyTurbo = 'true';
    else delete document.documentElement.dataset.partyTurbo;
    return () => {
      delete document.documentElement.dataset.partyTurbo;
    };
  }, [turbo]);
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
        {
          duration: turbo ? 300 + Math.random() * 300 : 1500 + Math.random() * 1500,
          easing: 'ease-in-out',
          fill: 'forwards',
        }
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
  }, [turbo]);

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
      <div className="party-fireworks" aria-hidden="true">
        {fireworks.map((style, index) => (
          <div
            key={index}
            className="party-firework"
            style={style}
            onAnimationIteration={(event) => {
              if (event.target !== event.currentTarget) return;
              setFireworks((current) =>
                current.map((item, i) => {
                  if (i !== index) return item;
                  const next = fireworkStyle();
                  return {
                    ...item,
                    left: next.left,
                    top: next.top,
                    '--firework-color': next['--firework-color' as keyof CSSProperties],
                  } as CSSProperties;
                })
              );
            }}
          >
            {Array.from({ length: 12 }, (_, ray) => (
              <span key={ray} style={{ '--ray': `${ray * 30}deg` } as CSSProperties} />
            ))}
          </div>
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
