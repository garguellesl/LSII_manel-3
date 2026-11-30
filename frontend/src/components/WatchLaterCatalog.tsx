import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useWatchLater } from '../useWatchLater';
import { watchLaterClient } from '../utils/watchLaterClient';
import { Pagination } from './Pagination';
import { VideoCard } from './VideoCard';

// Videos saved for later, as a catalogue. The server orders them newest-saved first.
export function WatchLaterCatalog() {
  const auth = useAuth();
  if (auth.status === 'anonymous') return <Navigate to="/login" replace state={{ from: '/watch-later' }} />;
  if (auth.status !== 'authenticated' || !auth.user) {
    return (
      <p className="catalog-loading" role="status">
        Cargando tu lista de ver más tarde…
      </p>
    );
  }
  return <WatchLaterCollection />;
}

function WatchLaterCollection() {
  const [page, setPage] = useState(0);
  const { data, retry } = useWatchLater(page, setPage);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [removeError, setRemoveError] = useState('');
  // Same pattern as HistoryPage: once the refreshed list has actually loaded (not mid-refetch),
  // move focus to the section heading after a successful removal.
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
        Cargando tu lista de ver más tarde…
      </p>
    );
  }
  if (data === null) {
    return (
      <div className="catalog-error">
        <p role="alert">No se ha podido cargar tu lista de ver más tarde.</p>
        <button type="button" className="catalog-retry" onClick={retry}>
          Reintentar
        </button>
      </div>
    );
  }
  if (data.content.length === 0) {
    return <p className="empty-search-message">Todavía no has guardado ningún vídeo para ver más tarde.</p>;
  }

  const remove = (videoId: number) => {
    setRemovingId(videoId);
    setRemoveError('');
    watchLaterClient
      .remove(videoId)
      .then(() => {
        justRemoved.current = true;
        retry();
      })
      .catch(() => setRemoveError('No se ha podido quitar el vídeo. Inténtalo de nuevo.'))
      .finally(() => setRemovingId(null));
  };

  return (
    <section className="catalog" aria-label="Ver más tarde">
      <p className="visually-hidden" role="status">
        {`${data.totalElements} ${data.totalElements === 1 ? 'video' : 'videos'} para ver más tarde`}
      </p>
      <h2 className="catalog-heading" ref={heading} tabIndex={-1}>
        Ver más tarde
      </h2>
      {removeError && <p role="alert">{removeError}</p>}
      <ul className="video-grid">
        {data.content.map((video) => (
          <VideoCard
            key={video.videoId}
            compact
            video={{ id: video.videoId, title: video.videoTitle, thumbnailUrl: video.thumbnailUrl }}
            actions={
              <button
                type="button"
                disabled={removingId === video.videoId}
                aria-label={`Quitar "${video.videoTitle}" de ver más tarde`}
                onClick={() => remove(video.videoId)}
              >
                Quitar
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
    </section>
  );
}

export default WatchLaterCatalog;
