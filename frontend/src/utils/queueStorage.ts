import type { QueueItem } from '../queueContext';

export const QUEUE_STORAGE_KEY = 'protube.queue';

export type StoredQueue = { ownerId: string | null; items: QueueItem[] };

function isQueueItem(value: unknown): value is QueueItem {
  const item = value as Partial<QueueItem> | null;
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof item.videoId === 'number' &&
    typeof item.title === 'string' &&
    (item.thumbnailUrl === null || typeof item.thumbnailUrl === 'string')
  );
}

const empty: StoredQueue = { ownerId: null, items: [] };

export function readQueue(): StoredQueue {
  try {
    const raw = window.sessionStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StoredQueue> | null;
    const items = Array.isArray(parsed?.items) ? parsed.items.filter(isQueueItem) : [];
    const ownerId = typeof parsed?.ownerId === 'string' ? parsed.ownerId : null;
    return { ownerId, items };
  } catch {
    // Denied/unavailable storage: start empty, in-memory only for this tab.
    return empty;
  }
}

export function writeQueue(state: StoredQueue): void {
  try {
    window.sessionStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The queue still works in memory for the current tab; nothing persists across reload.
  }
}

export function clearQueueStorage(): void {
  try {
    window.sessionStorage.removeItem(QUEUE_STORAGE_KEY);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
