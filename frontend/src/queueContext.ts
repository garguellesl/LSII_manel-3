import { createContext, useContext } from 'react';

export type QueueItem = { videoId: number; title: string; thumbnailUrl: string | null };

export type QueueValue = {
  items: QueueItem[];
  add: (item: QueueItem) => void;
  remove: (videoId: number) => void;
  move: (videoId: number, direction: 'up' | 'down') => void;
  clear: () => void;
  // Dequeues the front item and returns it, or null when the queue is already empty.
  advance: () => QueueItem | null;
};

export const QueueContext = createContext<QueueValue>({
  items: [],
  add: () => {},
  remove: () => {},
  move: () => {},
  clear: () => {},
  advance: () => null,
});

export const useQueue = () => useContext(QueueContext);
