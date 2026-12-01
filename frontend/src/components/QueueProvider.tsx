import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { QueueContext } from '../queueContext';
import type { QueueItem } from '../queueContext';
import { clearQueueStorage, readQueue, writeQueue } from '../utils/queueStorage';
import type { StoredQueue } from '../utils/queueStorage';

export function QueueProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  // null while the session is still being checked: a transient "checking" status is never a
  // known identity change, so it must never clear the queue (unlike PartyProvider, which has
  // no persisted state and can safely reset on every identity change, including transient ones).
  const resolvedIdentity =
    auth.status === 'authenticated' ? `account:${auth.user!.id}` : auth.status === 'anonymous' ? 'anonymous' : null;
  const [state, setState] = useState<StoredQueue>(() => readQueue());

  // Adjust state during render (same technique PartyProvider uses): only clear when the resolved
  // identity is known AND differs from a previously known owner — covers both switching account
  // and logout with the same check. A plain reload that resolves back to the same identity keeps
  // the queue untouched, because state.ownerId already equals resolvedIdentity in that case.
  if (resolvedIdentity !== null && state.ownerId !== null && state.ownerId !== resolvedIdentity) {
    setState({ ownerId: resolvedIdentity, items: [] });
    clearQueueStorage();
  } else if (resolvedIdentity !== null && state.ownerId === null) {
    // First ever use in this tab (nothing stored yet): just stamp the current identity.
    setState((current) => ({ ...current, ownerId: resolvedIdentity }));
  }

  useEffect(() => {
    writeQueue(state);
  }, [state]);

  // Mirrors state.items so `advance` can read/write the latest queue synchronously, not through
  // a render closure: a native "ended" event that fires twice for the same completion (a real
  // browser quirk, not hypothetical) must never dequeue and return the same item twice before
  // React has had a chance to re-render between the two calls.
  const itemsRef = useRef(state.items);
  itemsRef.current = state.items;

  const add = useCallback((item: QueueItem) => {
    setState((current) =>
      current.items.some((existing) => existing.videoId === item.videoId)
        ? current
        : { ...current, items: [...current.items, item] }
    );
  }, []);

  const remove = useCallback((videoId: number) => {
    setState((current) => ({ ...current, items: current.items.filter((item) => item.videoId !== videoId) }));
  }, []);

  const move = useCallback((videoId: number, direction: 'up' | 'down') => {
    setState((current) => {
      const index = current.items.findIndex((item) => item.videoId === videoId);
      if (index === -1) return current;
      const swapWith = direction === 'up' ? index - 1 : index + 1;
      if (swapWith < 0 || swapWith >= current.items.length) return current;
      const items = [...current.items];
      [items[index], items[swapWith]] = [items[swapWith], items[index]];
      return { ...current, items };
    });
  }, []);

  const clear = useCallback(() => {
    setState((current) => ({ ...current, items: [] }));
  }, []);

  const advance = useCallback((): QueueItem | null => {
    const next = itemsRef.current[0] ?? null;
    if (next) {
      // Update the ref synchronously so an immediate second call (before React re-renders and
      // commits the setState below) sees the already-dequeued list and returns the next item.
      itemsRef.current = itemsRef.current.slice(1);
      setState((current) => ({ ...current, items: current.items.slice(1) }));
    }
    return next;
  }, []);

  return (
    <QueueContext.Provider value={{ items: state.items, add, remove, move, clear, advance }}>
      {children}
    </QueueContext.Provider>
  );
}

export default QueueProvider;
