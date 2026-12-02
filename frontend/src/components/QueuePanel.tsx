import { t, useLocale } from '../i18n/locale';
import { Link, useNavigate } from 'react-router-dom';
import { useQueue } from '../queueContext';
import './queuePanel.css';

// Tab-session playback queue panel. No account requirement: the queue works for anonymous
// visitors too, since it never calls the server (see specs/sprint-4/watch.md).
export function QueuePanel() {
  useLocale();
  const queue = useQueue();
  const navigate = useNavigate();

  // Same hand-off as the automatic advance: the front item leaves the queue and plays with autoplay.
  const playQueue = () => {
    const next = queue.advance();
    if (next) navigate(`/videos/${next.videoId}`, { state: { autoAdvance: true } });
  };

  return (
    <section className="queue-panel" aria-label={t('player.queueHeading')}>
      <div className="queue-panel-heading">
        <h2>{t('player.queueHeading')}</h2>
        {queue.items.length > 0 && (
          <div className="queue-panel-buttons">
            <button type="button" className="queue-play" onClick={playQueue}>
              {t('player.playQueue')}
            </button>
            <button type="button" onClick={queue.clear}>
              {t('player.clearQueue')}
            </button>
          </div>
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
