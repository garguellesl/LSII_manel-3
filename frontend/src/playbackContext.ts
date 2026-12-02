import { createContext, useContext } from 'react';

export type PlaybackVideo = { id: number; title: string; src: string | undefined; poster: string | undefined };
// idle: nothing loaded; docked: shown in the page's slot; mini: floating mini-player.
export type PlaybackMode = 'idle' | 'docked' | 'mini';
export type PlaybackPip = 'inactive' | 'active' | 'failed';
export type OpenOptions = { autoplay?: boolean };

export type PlaybackValue = {
  video: PlaybackVideo | null;
  mode: PlaybackMode;
  playing: boolean;
  autoplayBlocked: boolean;
  mediaFailed: boolean;
  pip: PlaybackPip;
  pipSupported: boolean;
  // Starts a new opening; the same video already open is a no-op (no reload, no new play).
  open: (video: PlaybackVideo, options?: OpenOptions) => void;
  // Page slot registration: the element is docked there while attached and not minimised.
  attachSlot: (element: HTMLElement | null) => void;
  minimise: () => void;
  restore: () => void;
  togglePlay: () => void;
  playManually: () => void;
  retry: () => void;
  togglePip: () => void;
  close: () => void;
};

export const PlaybackContext = createContext<PlaybackValue>({
  video: null,
  mode: 'idle',
  playing: false,
  autoplayBlocked: false,
  mediaFailed: false,
  pip: 'inactive',
  pipSupported: false,
  open: () => {},
  attachSlot: () => {},
  minimise: () => {},
  restore: () => {},
  togglePlay: () => {},
  playManually: () => {},
  retry: () => {},
  togglePip: () => {},
  close: () => {},
});

export const usePlayback = () => useContext(PlaybackContext);
