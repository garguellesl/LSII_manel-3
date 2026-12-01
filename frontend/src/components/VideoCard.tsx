import { t, useLocale, formatNumber } from '../i18n/locale';
import { Link, useSearchParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { VideoSummary } from '../useAllVideos';
import { toMediaUrl } from '../utils/media';

interface VideoCardProps {
  video: Pick<VideoSummary, 'id' | 'title' | 'thumbnailUrl'> & Partial<VideoSummary>;
  compact?: boolean;
  // Extra controls (e.g. a "remove from this list" button) rendered below the card,
  // outside the link, for callers that need a per-item action without duplicating the card markup.
  actions?: ReactNode;
}

export function VideoCard({ video, compact = false, actions }: VideoCardProps) {
  useLocale();
  const [params] = useSearchParams();
  const audience = params.get('audience');
  const search = audience ? '?' + new URLSearchParams({ audience }) : '';
  return (
    <li className={compact ? 'video-card video-card--compact' : 'video-card'}>
      <Link
        to={`/videos/${video.id}${search}`}
        className="video-card-link"
        aria-label={t('player.watch', { title: video.title })}
      >
        {video.thumbnailUrl ? (
          <img src={toMediaUrl(video.thumbnailUrl)} alt="" className="video-card-thumbnail" />
        ) : (
          <div className="video-card-thumbnail video-card-placeholder" aria-hidden="true">
            ▶
          </div>
        )}
        <h2 className="video-card-title">{video.title}</h2>
      </Link>
      {!compact && (
        <p aria-label={t('catalogue.videoReactions')}>
          👍 {formatNumber(video.likesCount ?? 0)} · 👎 {formatNumber(video.dislikesCount ?? 0)}
        </p>
      )}
      {actions}
    </li>
  );
}

export default VideoCard;
