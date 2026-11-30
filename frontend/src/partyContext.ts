import { createContext, useContext, useRef } from 'react';
import type { PartyVideo } from './utils/partyVideoClient';
import { isPartyVideo } from './utils/partyVideoClient';

type PartyState = {
  enabled: boolean;
  generation: number;
  completed: number;
  video: PartyVideo | null;
  toggle: () => void;
  complete: () => void;
  consume: () => void;
};

export const PartyContext = createContext<PartyState>({
  enabled: false,
  generation: 0,
  completed: 0,
  video: null,
  toggle: () => {},
  complete: () => {},
  consume: () => {},
});

export const useParty = () => useContext(PartyContext);

// This ref belongs to one opening, so duplicate ended/replay cannot advance the pair.
export function usePartyCompletion(video: { title: string }) {
  const party = useParty();
  const completed = useRef<number | null>(null);
  return () => {
    if (!party.enabled || isPartyVideo(video) || completed.current === party.generation) return;
    completed.current = party.generation;
    party.complete();
  };
}
