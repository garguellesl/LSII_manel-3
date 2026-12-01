import { partyText } from '../i18n/locale';
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useWatchHistory } from '../useWatchHistory';
import { userClient } from '../utils/userClient';
import { ConfirmDialog } from './ConfirmDialog';
import { Pagination } from './Pagination';
import { VideoCard } from './VideoCard';

// Watch history as a paginated catalogue: the server already returns one entry per
// video, ordered by last playback. Removing an entry hides it here only; it never
// touches public reproduction counts, and a new playback brings it back (see
// specs/sprint-4/watch.md).
export function HistoryPage() {
  const auth = useAuth();
  if (auth.status === 'anonymous') return <Navigate to="/login" replace state={{ from: '/history' }} />;
  if (auth.status !== 'authenticated' || !auth.user) {
    return (
      <p className="catalog-loading" role="status">
        {partyText('party.loadingHistory', 'Cargando tu historial…')}
      </p>
    );
  }
  return <HistoryCatalog />;
}

function HistoryCatalog() {
  const [page, setPage] = useState(0);
  const { data, retry } = useWatchHistory(page, setPage);
  const [pendingRemove, setPendingRemove] = useState<{ videoId: number; title: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState('');
  // Same division as ProfilePage's video-delete flow: cancel/Escape returns focus to the
  // triggering row's button, while a successful removal moves it to the section heading
  // once the refreshed page has actually loaded (the row itself may be gone by then).
  const triggerButton = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const justRemoved = useRef(false);

  useEffect(() => {
    if (data !== undefined && justRemoved.current) {
      justRemoved.current = false;
      heading.current?.focus();
    }
  }, [data]);

  if (data === undefined) {
    return (
      <p className="catalog-loading" role="status">
        {partyText('party.loadingHistory', 'Cargando tu historial…')}
      </p>
    );
  }
  if (data === null) {
    return (
      <div className="catalog-error">
        <p role="alert">{partyText('party.historyError', 'No se pudo cargar tu historial.')}</p>
        <button type="button" className="catalog-retry" onClick={retry}>
          {partyText('party.retry', 'Reintentar')}
        </button>
      </div>
    );
  }

  const confirmRemove = () => {
    if (!pendingRemove) return;
    setRemoving(true);
    setRemoveError('');
    userClient
      .removeFromHistory(pendingRemove.videoId)
      .then(() => {
        setPendingRemove(null);
        justRemoved.current = true;
        retry();
      })
      .catch(() => setRemoveError('No se ha podido eliminar la entrada. Inténtalo de nuevo.'))
      .finally(() => setRemoving(false));
  };

  const cancelRemove = () => {
    setPendingRemove(null);
    setRemoveError('');
    triggerButton.current?.focus();
  };

  if (data.content.length === 0) {
    return (
      <p className="empty-search-message">{partyText('party.historyEmpty', 'Todavía no has visto ningún vídeo.')}</p>
    );
  }

  return (
    <section className="catalog" aria-label={partyText('party.videoHistory', 'Historial de vídeos')}>
      <p className="visually-hidden" role="status">
        {partyText(
          'party.historyCount',
          `${data.totalElements} ${data.totalElements === 1 ? 'video' : 'videos'} en tu historial`,
          { count: data.totalElements }
        )}
      </p>
      <h2 className="catalog-heading" ref={heading} tabIndex={-1}>
        {partyText('party.history', 'Historial')}
      </h2>
      <ul className="video-grid">
        {data.content.map((entry) => (
          <VideoCard
            key={entry.videoId}
            compact
            video={{ id: entry.videoId, title: entry.videoTitle, thumbnailUrl: entry.thumbnailUrl }}
            actions={
              <button
                type="button"
                onClick={(event) => {
                  triggerButton.current = event.currentTarget;
                  setPendingRemove({ videoId: entry.videoId, title: entry.videoTitle });
                }}
              >
                Eliminar del historial
              </button>
            }
          />
        ))}
      </ul>
      <Pagination
        page={data.page}
        pageSize={data.size}
        totalElements={data.totalElements}
        hasNext={data.hasNext}
        itemCount={data.content.length}
        onPageChange={setPage}
      />
      <ConfirmDialog
        open={pendingRemove !== null}
        title={`¿Eliminar "${pendingRemove?.title ?? ''}" de tu historial?`}
        description="Podrá volver a aparecer si reproduces el vídeo de nuevo."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        busy={removing}
        busyLabel="Eliminando…"
        error={removeError}
        onConfirm={confirmRemove}
        onCancel={cancelRemove}
      />
    </section>
  );
}

export default HistoryPage;
