import { t, useLocale } from '../i18n/locale';
import { usePartyVideos } from '../usePartyVideos';
import { partyVideoIds } from '../partyVideos';
import type { PartyLocale } from '../i18n/locale';
import { VideoCard } from './VideoCard';

export function PartyFeatured() {
  const locale = useLocale();
  const result = usePartyVideos(locale);
  if (!partyVideoIds[locale as PartyLocale]?.length) return null;
  if (result.status === 'success' && result.data.length === 0) return null;
  return (
    <section className="catalog party-featured" aria-label={t('party.featured')}>
      <h2 className="catalog-heading">{t('party.featured')}</h2>
      {result.status === 'loading' && <p role="status">{t('catalogue.loading')}</p>}
      {result.status === 'error' && (
        <div>
          <p role="alert">{t('catalogue.error')}</p>
          <button type="button" className="catalog-retry" onClick={result.retry}>
            {t('catalogue.retry')}
          </button>
        </div>
      )}
      {result.status === 'success' && (
        <ul className="video-grid party-featured-grid">
          {result.data.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </ul>
      )}
    </section>
  );
}
