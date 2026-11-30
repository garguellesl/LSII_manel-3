import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { PartyContext } from '../partyContext';
import { partyVideoClient } from '../utils/partyVideoClient';
import type { PartyVideo } from '../utils/partyVideoClient';

type Session = { enabled: boolean; generation: number; completed: number; video: PartyVideo | null };
const empty = (generation: number, enabled = false): Session => ({ enabled, generation, completed: 0, video: null });

export function PartyProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const confirmedIdentity =
    auth.status === 'authenticated' ? String(auth.user!.id) : auth.status === 'anonymous' ? 'guest' : null;
  const [identity, setIdentity] = useState('guest');
  const [session, setSession] = useState<Session>(() => empty(0));
  // Reset before children commit; loading/error during a session recheck is not a new identity.
  if (confirmedIdentity !== null && confirmedIdentity !== identity) {
    setIdentity(confirmedIdentity);
    setSession(empty(session.generation + 1));
  }
  const { enabled, generation } = session;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    partyVideoClient.find(controller.signal).then(
      (video) => {
        if (!controller.signal.aborted)
          setSession((current) => (current.generation === generation ? { ...current, video } : current));
      },
      () => {
        /* Missing/unavailable resources never block normal playback. */
      }
    );
    return () => controller.abort();
  }, [enabled, generation]);

  const toggle = useCallback(() => setSession((current) => empty(current.generation + 1, !current.enabled)), []);
  const complete = useCallback(
    () =>
      setSession((current) =>
        current.enabled && current.generation === generation && current.completed < 2
          ? { ...current, completed: current.completed + 1 }
          : current
      ),
    [generation]
  );
  const consume = useCallback(
    () =>
      setSession((current) =>
        current.generation === generation && current.completed > 0 ? { ...current, completed: 0 } : current
      ),
    [generation]
  );

  return <PartyContext.Provider value={{ ...session, toggle, complete, consume }}>{children}</PartyContext.Provider>;
}
