import { t, useLocale } from '../i18n/locale';
import { Link } from 'react-router-dom';
import { useQueue } from '../queueContext';

// Tab-session playback queue panel. No account requirement: the queue works for anonymous
// visitors too, since it never calls the server (see specs/sprint-4/watch.md).
export function QueuePanel() {
  useLocale();
  const queue = useQueue();

  return (
    <section className="queue-panel" aria-label={t('player.queueHeading')}>
      <div className="queue-panel-heading">
        <h2>{t('player.queueHeading')}</h2>
        {queue.items.length > 0 && (
          <button type="button" onClick={queue.clear}>
            {t('player.clearQueue')}
          </button>
        )}
      </div>
      {queue.items.length === 0 ? (
        <p className="queue-empty">{t('player.queueEmpty')}</p>
      ) : (
        <ol className="queue-list">
          {queue.items.map((item, index) => (
            <li key={item.videoId} className="queue-item">
              <Link to={`/videos/${item.videoId}`} className="queue-item-link">
                {item.title}
              </Link>
              <div className="queue-item-actions">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label={t('player.queueMoveUp', { title: item.title })}
                  onClick={() => queue.move(item.videoId, 'up')}
                >
                  <span aria-hidden="true">▲</span>
                </button>
                <button
                  type="button"
                  disabled={index === queue.items.length - 1}
                  aria-label={t('player.queueMoveDown', { title: item.title })}
                  onClick={() => queue.move(item.videoId, 'down')}
                >
                  <span aria-hidden="true">▼</span>
                </button>
                <button
                  type="button"
                  aria-label={t('player.queueRemove', { title: item.title })}
                  onClick={() => queue.remove(item.videoId)}
                >
                  {t('player.queueRemoveLabel')}
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default QueuePanel;
