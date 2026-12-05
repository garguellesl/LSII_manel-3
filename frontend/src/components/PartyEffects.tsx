import { PartyDancers } from './PartyDancers';
import { PartyChristmas } from './PartyChristmas';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

const COLORS = ['#f29c9c', '#8fbdf1', '#f3d978', '#8bceac'];
const HACK_PALETTES = [
  ['#715079', '#435d83', '#806456', '#426b67'],
  ['#895b60', '#776338', '#594b78', '#4b6269'],
  ['#3f706b', '#4b547e', '#68704c', '#765571'],
];
const MAX_BURSTS = 8;
const BURST_DURATION = 900;

interface Burst {
  id: number;
  x: number;
  y: number;
  particles: CSSProperties[];
}

const SECRET = 'tecnocampus';
const EXTREME_SECRET = 'protube';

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
  const [palette, setPalette] = useState(-1);
  const hackPalette = useCallback(() => setPalette((current) => (current >= 0 ? -1 : 0)), []);
  const [dancers, setDancers] = useState(false);
  useLayoutEffect(() => {
    if (dancers && palette >= 0) document.documentElement.dataset.partyHacked = 'true';
    else delete document.documentElement.dataset.partyHacked;
    return () => {
      delete document.documentElement.dataset.partyHacked;
    };
  }, [dancers, palette]);
  const [christmas, setChristmas] = useState(false);
  const [level, setLevel] = useState<'off' | 'turbo' | 'extreme'>('off');
  const turbo = level !== 'off';
  const extreme = level === 'extreme';
  const extremeRef = useRef(false);
  const particleCount = useRef(20);
  const [fireworks, setFireworks] = useState(() => Array.from({ length: 60 }, fireworkStyle));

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
        setLevel('off');
        setChristmas(false);
        setDancers(false);
        setPalette(-1);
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
      if (sequence.endsWith('jordi')) {
        setPalette(-1);
        setDancers((value) => !value);
        sequence = '';
      } else if (sequence.endsWith('navidad')) {
        setChristmas((value) => !value);
        sequence = '';
      } else if (sequence.endsWith(EXTREME_SECRET)) {
        setLevel((value) => (value === 'extreme' ? 'off' : 'extreme'));
        sequence = '';
      } else if (sequence === SECRET) {
        setLevel((value) => (value === 'turbo' ? 'off' : 'turbo'));
        sequence = '';
      }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, []);

  useLayoutEffect(() => {
    extremeRef.current = extreme;
    particleCount.current = extreme ? 200 : turbo ? 100 : 20;
    if (extreme) document.documentElement.dataset.partyExtreme = 'true';
    else delete document.documentElement.dataset.partyExtreme;
    if (turbo) document.documentElement.dataset.partyTurbo = 'true';
    else delete document.documentElement.dataset.partyTurbo;
    return () => {
      delete document.documentElement.dataset.partyTurbo;
      delete document.documentElement.dataset.partyExtreme;
    };
  }, [turbo, extreme]);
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
          duration: extreme
            ? 120 + Math.random() * 120
            : turbo
              ? 300 + Math.random() * 300
              : 1500 + Math.random() * 1500,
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
  }, [turbo, extreme]);

  useEffect(() => {
    let nextId = 0;
    const timers = new Map<number, ReturnType<typeof setTimeout>>();
    const burst = (event: MouseEvent) => {
      // Keyboard activation has no meaningful pointer coordinates.
      if (event.detail === 0) return;
      const id = nextId++;
      const particles = Array.from(
        { length: particleCount.current },
        (_, index) =>
          ({
            '--dx': `${(Math.random() - 0.5) * (extremeRef.current ? 420 : 210)}px`,
            '--dy': `${Math.random() * -180 - 25}px`,
            '--spin': `${Math.random() * 720 - 360}deg`,
            backgroundColor: extremeRef.current ? `hsl(${Math.random() * 360} 90% 62%)` : COLORS[index % COLORS.length],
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

  useEffect(() => {
    if (!extreme) return;
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const cards = new Map<HTMLElement, Animation | null>();
    let order = 0;
    const color = () => `hsl(${Math.random() * 360} 85% 63%)`;
    const animateCard = (card: HTMLElement) => {
      if (motion?.matches || !card.animate) return;
      const animation = card.animate(
        [card.style.getPropertyValue('--party-card-color'), ...Array.from({ length: 6 }, color)].map(
          (backgroundColor) => ({
            backgroundColor,
          })
        ),
        { duration: 1800 + Math.random() * 600, easing: 'linear', fill: 'forwards' }
      );
      cards.set(card, animation);
      animation.onfinish = () => {
        card.style.setProperty('--party-card-color', getComputedStyle(card).backgroundColor);
        animation.cancel();
        animateCard(card);
      };
    };
    const remove = (card: HTMLElement, animation: Animation | null) => {
      if (animation) {
        animation.onfinish = null;
        animation.cancel();
      }
      card.style.removeProperty('--party-card-color');
      cards.delete(card);
    };
    const sync = () => {
      cards.forEach((animation, card) => {
        if (!card.isConnected) remove(card, animation);
      });
      document.querySelectorAll<HTMLElement>('.App--party .video-card').forEach((card) => {
        if (cards.has(card)) return;
        card.style.setProperty('--party-card-color', `hsl(${(order++ * 137.5 + Math.random() * 35) % 360} 85% 63%)`);
        cards.set(card, null);
        animateCard(card);
      });
    };
    const updateMotion = () => {
      cards.forEach((animation, card) => remove(card, animation));
      sync();
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    motion?.addEventListener?.('change', updateMotion);
    sync();
    return () => {
      observer.disconnect();
      motion?.removeEventListener?.('change', updateMotion);
      cards.forEach((animation, card) => remove(card, animation));
    };
  }, [extreme]);

  return createPortal(
    <>
      <div className="party-lava" ref={lava} aria-hidden="true">
        {(dancers && palette >= 0 ? HACK_PALETTES[palette] : COLORS).map((color, index) => (
          <div
            key={index}
            className="party-lava-blob"
            style={{
              background: color,
              transform: `translate(${(index % 2) * 60 - 20}vw, ${Math.floor(index / 2) * 65 - 25}vh)`,
            }}
          />
        ))}
      </div>
      <div className="party-fireworks" aria-hidden="true">
        {fireworks.slice(0, extreme ? 60 : 6).map((style, index) => (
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
      {christmas && <PartyChristmas />}
      {dancers && <PartyDancers onHack={hackPalette} dark={palette >= 0} />}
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
