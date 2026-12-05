import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './partyDancers.css';

export function PartyDancers({ onHack, dark }: { onHack: () => void; dark: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const [lightBubble, setLightBubble] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [celebrating, setCelebrating] = useState(false);
  const activeRef = useRef<number | null>(null);
  const travel = useRef(new Map<HTMLElement, Animation>());
  const resume = useRef<() => void>(() => {});
  const program = (index: number) => {
    if (activeRef.current !== null) return;
    activeRef.current = index;
    setLightBubble(dark);
    const runner = layer.current?.querySelectorAll<HTMLElement>('.party-dancer')[index];
    if (runner) {
      const bounds = runner.getBoundingClientRect();
      setOrigin({
        x: ((bounds.x + bounds.width / 2) / window.innerWidth) * 100,
        y: ((bounds.y + bounds.height / 2) / window.innerHeight) * 100,
      });
    }
    travel.current.forEach((animation) => animation.pause());
    setActive(index);
  };
  useEffect(() => {
    if (active === null) return;
    const inflate = setTimeout(() => setBubble(true), 1500);
    const hack = setTimeout(() => {
      onHack();
      setCelebrating(true);
    }, 2500);
    const finish = setTimeout(() => {
      activeRef.current = null;
      resume.current();
      setBubble(false);
      setActive(null);
      setCelebrating(false);
    }, 3500);
    return () => {
      clearTimeout(inflate);
      clearTimeout(hack);
      clearTimeout(finish);
    };
  }, [active, onHack]);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const runners = Array.from(layer.current?.querySelectorAll<HTMLElement>('.party-dancer') ?? []);
    const animations = travel.current;
    let disposed = false;
    const stop = () => {
      animations.forEach((animation) => {
        animation.onfinish = null;
        animation.cancel();
      });
      animations.clear();
    };
    const run = (runner: HTMLElement) => {
      if (activeRef.current !== null || disposed || motion?.matches || !runner.animate || !runner.offsetWidth) return;
      const animation = runner.animate(
        [
          { transform: getComputedStyle(runner).transform },
          {
            transform: `translate(${Math.random() * Math.max(0, window.innerWidth - runner.offsetWidth)}px, ${Math.random() * Math.max(0, window.innerHeight - runner.offsetHeight)}px)`,
          },
        ],
        { duration: 2400 + Math.random() * 2600, easing: 'ease-in-out', fill: 'forwards' }
      );
      animations.set(runner, animation);
      animation.onfinish = () => {
        runner.style.transform = getComputedStyle(runner).transform;
        animation.cancel();
        animations.delete(runner);
        run(runner);
      };
    };
    const restart = () => {
      stop();
      runners.forEach((runner, index) => {
        const x = (index % 2 ? 0.88 : 0.04) * Math.max(0, window.innerWidth - runner.offsetWidth);
        const y = (index < 2 ? 0.68 : 0.12) * Math.max(0, window.innerHeight - runner.offsetHeight);
        runner.style.transform = `translate(${x}px, ${y}px)`;
        run(runner);
      });
    };
    resume.current = () => {
      runners.forEach((runner) => {
        const animation = animations.get(runner);
        if (animation) animation.play();
        else run(runner);
      });
    };
    restart();
    motion?.addEventListener?.('change', restart);
    window.addEventListener('resize', restart);
    return () => {
      disposed = true;
      resume.current = () => {};
      stop();
      motion?.removeEventListener?.('change', restart);
      window.removeEventListener('resize', restart);
    };
  }, []);

  return (
    <div ref={layer} className="party-dancers">
      {['#742f92', '#187eaa', '#cf4468', '#227958'].map((shirt, index) => (
        <button
          type="button"
          className={`party-dancer${active !== null ? ' party-dancer--coding' : ''}${active !== null && celebrating ? ' party-dancer--success' : ''}`}
          key={shirt}
          aria-label={`Jordi ${index + 1}`}
          aria-busy={active !== null}
          aria-disabled={active !== null}
          onClick={() => program(index)}
          style={{ '--dance-delay': `${index * -0.17}s` } as CSSProperties}
        >
          <svg className="party-dancer-body" viewBox="0 0 160 240" focusable="false" aria-hidden="true">
            <ellipse cx="80" cy="231" rx="41" ry="6" fill="#25203b" opacity=".18" />
            <g className="party-dancer-leg party-dancer-leg--left">
              <path d="M65 173 L60 201 L46 222" fill="none" stroke="#25314e" strokeWidth="18" strokeLinecap="round" />
              <path d="M46 222 L32 225" stroke="#f9f7ff" strokeWidth="13" strokeLinecap="round" />
            </g>
            <g className="party-dancer-leg party-dancer-leg--right">
              <path d="M94 173 L102 198 L111 222" fill="none" stroke="#25314e" strokeWidth="18" strokeLinecap="round" />
              <path d="M111 222 L125 225" stroke="#f9f7ff" strokeWidth="13" strokeLinecap="round" />
            </g>
            <g className="party-dancer-arm party-dancer-arm--left">
              <path d="M47 120 L25 138 L15 115" fill="none" stroke="#e9b08d" strokeWidth="13" strokeLinecap="round" />
              <circle cx="15" cy="112" r="9" fill="#efbc99" />
            </g>
            <g className="party-dancer-arm party-dancer-arm--right">
              <path
                d="M113 120 L137 133 L148 107"
                fill="none"
                stroke="#e9b08d"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <circle cx="148" cy="105" r="9" fill="#efbc99" />
            </g>
            <path
              d="M59 102 L40 111 L31 131 L49 139 L52 181 Q80 193 108 181 L111 139 L129 131 L120 111 L101 102 Z"
              fill={shirt}
              stroke="#fff"
              strokeWidth="2"
            />
            <path d="M69 94 L69 108 Q80 119 92 108 L92 94" fill="#efbc99" />
            <rect x="53" y="132" width="54" height="30" rx="5" fill="white" />
            <image href="/party/jordi/logo-one.png" x="56" y="135" width="24" height="24" />
            <image href="/party/jordi/logo-two.png" x="81" y="135" width="24" height="24" />
            <image className="party-dancer-face" href="/party/jordi/face.png" x="27" y="0" width="110" height="110" />
            {active !== null && (
              <g className="party-laptop">
                <path d="M47 125 L49 169 L111 169 L113 125 Z" fill="#20293f" stroke="#b9d1e8" strokeWidth="3" />
                <rect x="53" y="132" width="54" height="30" rx="2" fill="#0a1729" />
                <g className="party-laptop-code" fill="none" stroke="#6cf0bc" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M58 139 H73 M78 139 H94 M58 146 H87 M65 153 H99" />
                </g>
                <path d="M48 169 L35 183 Q80 192 125 183 L112 169 Z" fill="#a5b8d2" stroke="#e8f4ff" strokeWidth="2" />
                <path d="M55 173 H104 M50 178 H110" stroke="#556b8c" strokeWidth="2" />
                <ellipse
                  className="party-typing-hand party-typing-hand--left"
                  cx="59"
                  cy="174"
                  rx="9"
                  ry="5"
                  fill="#efbc99"
                />
                <ellipse
                  className="party-typing-hand party-typing-hand--right"
                  cx="99"
                  cy="174"
                  rx="9"
                  ry="5"
                  fill="#efbc99"
                />
                <g
                  className="party-floating-code"
                  fill="#173f36"
                  stroke="white"
                  strokeWidth=".5"
                  fontSize="16"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  <text x="8" y="100">
                    {'</>'}
                  </text>
                  <text x="119" y="90">
                    {'{ }'}
                  </text>
                </g>
              </g>
            )}
            {active !== null && (
              <g
                className="party-angry"
                fill="none"
                stroke="#e54858"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M107 -18 L107 -10 L99 -10 M119 -18 L119 -10 L127 -10 M107 2 L107 -4 L99 -4 M119 2 L119 -4 L127 -4" />
                <path
                  className="party-angry-steam"
                  d="M30 7 Q19 -1 28 -12 M139 17 Q151 8 142 -3"
                  stroke="#fff1e9"
                  strokeWidth="4"
                />
              </g>
            )}
          </svg>
        </button>
      ))}
      {bubble && (
        <div
          className={`party-hack-bubble${lightBubble ? ' party-hack-bubble--light' : ''}${celebrating ? ' party-hack-bubble--pop' : ''}`}
          aria-hidden="true"
          style={{ left: `${origin.x}vw`, top: `${origin.y}vh` }}
        />
      )}
    </div>
  );
}
