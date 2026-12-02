import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import './partyFan.css';

const DURATION = 1800;

// Party-mode gag shown when a subscription is cancelled: a small fan blows a decorative cursor
// away from the button. A web page cannot move the visitor's real pointer, so only this overlay
// moves. It ignores pointer events and never blocks the action it accompanies.
export function PartyFan({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  const [drift] = useState(() => ({
    dx: (Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 240),
    dy: (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 180),
  }));

  useEffect(() => {
    const timer = window.setTimeout(onDone, DURATION);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return createPortal(
    <div className="party-fan" aria-hidden="true" style={{ left: x, top: y }}>
      <div className="party-fan-blades" />
      <svg
        className="party-fan-cursor"
        viewBox="0 0 24 24"
        focusable="false"
        style={{ '--fan-dx': `${drift.dx}px`, '--fan-dy': `${drift.dy}px` } as CSSProperties}
      >
        <path d="M5 3l14 8-6 1.5L9.5 19z" />
      </svg>
    </div>,
    document.body
  );
}

export default PartyFan;
