import { useState, type CSSProperties } from 'react';
import './partyChristmas.css';

const LIGHTS = [
  [110, 125],
  [85, 180],
  [135, 205],
  [60, 245],
  [110, 265],
  [160, 280],
  [45, 325],
  [90, 345],
  [140, 340],
  [180, 370],
  [30, 405],
  [75, 420],
  [125, 405],
  [165, 435],
  [195, 445],
];
const LIGHT_COLORS = ['#fff0a0', '#ff6b95', '#82e8ff', '#ffd24a'];

function ChristmasTree({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={`party-christmas-tree party-christmas-tree--${side}`} aria-hidden="true">
      <svg viewBox="0 0 220 510" focusable="false">
        <ellipse cx="110" cy="490" rx="105" ry="13" fill="#fff" opacity=".55" />
        <path d="M94 430h32v60H94z" fill="#87502d" />
        <path d="M110 65 55 185h30L30 295h38L4 460q106 35 212 0l-64-165h38l-55-110h30Z" fill="#18784b" />
        <path d="M110 65v413q62 0 106-18l-64-165h38l-55-110h30Z" fill="#11653d" />
        <path
          d="m63 180 47-100 47 100m-115 108 37-77m-57 238 41-110"
          fill="none"
          stroke="#d7f5e1"
          strokeWidth="6"
          strokeLinecap="round"
          opacity=".7"
        />
        <path
          d="M75 170q22 30 66 35M55 260q45 45 110 40M30 365q65 50 157 50"
          fill="none"
          stroke="#fbd47b"
          strokeWidth="4"
        />
        <path
          className="party-tree-star"
          d="m110 20 9 23 25 1-19 16 6 25-21-14-21 14 6-25-19-16 25-1Z"
          fill="#ffe47d"
        />
        {LIGHTS.map(([cx, cy], index) => (
          <g key={index} className="party-tree-light" style={{ '--light-delay': `${-index * 0.27}s` } as CSSProperties}>
            <circle cx={cx} cy={cy} r="11" fill={LIGHT_COLORS[index % 4]} opacity=".16" />
            <circle cx={cx} cy={cy} r="5" fill={LIGHT_COLORS[index % 4]} />
            <circle cx={cx - 1} cy={cy - 1} r="1.5" fill="#fff" />
          </g>
        ))}
        <rect x="26" y="465" width="40" height="30" rx="4" fill="#e35469" />
        <path d="M46 465v30m-20-15h40" stroke="#ffe49b" strokeWidth="5" />
        <rect x="145" y="460" width="43" height="35" rx="4" fill="#6aa6db" />
        <path d="M165 460v35m-20-18h43" stroke="#fff0c1" strokeWidth="5" />
      </svg>
    </div>
  );
}

function ChristmasGnome({ index }: { index: number }) {
  return (
    <div
      className={`party-gnome party-gnome--${index}`}
      style={{ '--gnome-delay': `${-index * 0.31}s`, '--hat': index % 2 ? '#287952' : '#c93750' } as CSSProperties}
    >
      <svg viewBox="0 0 120 180" focusable="false">
        <ellipse cx="60" cy="172" rx="43" ry="6" fill="#3e3449" opacity=".16" />
        <g className="party-gnome-dancer">
          <path className="party-gnome-left-foot" d="M45 145q-27 4-24 19 24 6 33-9Z" fill="#47344f" />
          <path className="party-gnome-right-foot" d="M75 145q27 4 24 19-24 6-33-9Z" fill="#47344f" />
          <path d="M33 95q-18 25-9 58 36 14 72 0 9-33-9-58Z" fill="var(--hat)" />
          <g className="party-gnome-left-arm">
            <path d="m34 103-18 20-8-12" fill="none" stroke="var(--hat)" strokeWidth="13" strokeLinecap="round" />
            <circle cx="8" cy="108" r="8" fill="#eeb797" />
          </g>
          <g className="party-gnome-right-arm">
            <path d="m86 103 18 20 8-12" fill="none" stroke="var(--hat)" strokeWidth="13" strokeLinecap="round" />
            <circle cx="112" cy="108" r="8" fill="#eeb797" />
          </g>
          <path d="M30 84q-5 53 30 72 35-19 30-72Z" fill="#fff8e9" />
          <path d="m44 112 7 28m13-28-3 32m17-35-9 28" stroke="#e1d7cf" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 89q10-47 34-71 14-13 34-4-25 8-22 24l30 51Z" fill="var(--hat)" />
          <path d="M25 87q35-9 70 0" fill="none" stroke="#fff8e9" strokeWidth="12" strokeLinecap="round" />
          <circle cx="87" cy="15" r="9" fill="#fff8e9" />
          <ellipse cx="60" cy="96" rx="14" ry="11" fill="#efb799" />
          <ellipse cx="56" cy="93" rx="4" ry="3" fill="#ffdbc1" />
          <path d="m45 54 4-6m27 15 3-5" stroke="#ffe4a0" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

export function PartyChristmas() {
  const [flakes] = useState(() =>
    Array.from(
      { length: 240 },
      () =>
        ({
          left: `${Math.random() * 100}%`,
          '--snow-size': `${3 + Math.random() * 5}px`,
          '--snow-duration': `${5 + Math.random() * 7}s`,
          '--snow-delay': `${-Math.random() * 12}s`,
          '--snow-drift': `${Math.random() * 120 - 60}px`,
          '--snow-rest': `${Math.random() * 100}vh`,
        }) as CSSProperties
    )
  );
  return (
    <>
      <ChristmasTree side="left" />
      <ChristmasTree side="right" />
      <div className="party-christmas-gnomes" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <ChristmasGnome key={index} index={index} />
        ))}
      </div>
      <div className="party-snow" aria-hidden="true">
        {flakes.map((style, index) => (
          <span key={index} style={style} />
        ))}
      </div>
    </>
  );
}
