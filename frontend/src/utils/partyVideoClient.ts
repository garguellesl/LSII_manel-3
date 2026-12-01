import axios from 'axios';
import { getEnv } from './Env';
import type { VideoPage } from '../useAllVideos';

// Select the existing resource by its verified public title, never by a database-specific id.
export const PARTY_VIDEO_TITLE = 'Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)';
export type PartyVideo = { id: number; title: string; videoUrl: string };

export function isPartyVideo(video: { title: string }) {
  return video.title.trim().toLowerCase() === PARTY_VIDEO_TITLE.toLowerCase();
}

export const partyVideoClient = {
  async find(signal: AbortSignal): Promise<PartyVideo | null> {
    const { data } = await axios.get<VideoPage>(`${getEnv().API_BASE_URL}/videos`, {
      params: { q: PARTY_VIDEO_TITLE, page: 0, size: 100 },
      signal,
    });
    if (!Array.isArray(data.content) || data.hasNext) return null;
    const matches = data.content.filter((video) => typeof video.title === 'string' && isPartyVideo(video));
    if (matches.length !== 1) return null;
    const video = matches[0];
    if (!Number.isSafeInteger(video.id) || video.id <= 0 || typeof video.videoUrl !== 'string') return null;
    // Only use project media; reject traversal, encoded separators, query strings and external URLs.
    if (!/^\/media\/(?:[\w-]+\/)*[\w.-]+\.mp4$/i.test(video.videoUrl)) return null;
    return { id: video.id, title: video.title, videoUrl: video.videoUrl };
  },
};
