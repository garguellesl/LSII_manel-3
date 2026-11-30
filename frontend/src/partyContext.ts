import { createContext, useContext, useRef } from 'react';
import type { PartyVideo } from './utils/partyVideoClient';

type PartyState = {
  enabled: boolean;
  generation: number;
  started: number;
  video: PartyVideo | null;
  toggle: () => void;
  start: () => void;
  consume: () => void;
};

export const PartyContext = createContext<PartyState>({
  enabled: false,
  generation: 0,
  started: 0,
  video: null,
  toggle: () => {},
  start: () => {},
  consume: () => {},
});

export const useParty = () => useContext(PartyContext);

// Count videos when they start, once per opening, including autoplay.
export function usePartyStart() {
  const party = useParty();
  const started = useRef<number | null>(null);
  return () => {
    if (!party.enabled || started.current === party.generation) return;
    started.current = party.generation;
    party.start();
  };
}
