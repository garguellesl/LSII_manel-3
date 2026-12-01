import axios from 'axios';
import { getEnv } from './Env';
import { mutate } from '../apiClient';
import { apiDate } from './apiDate';

export type WatchLaterPage = {
  content: { videoId: number; videoTitle: string; thumbnailUrl: string | null; savedAt: string }[];
  page: number;
  size: number;
  hasNext: boolean;
  totalElements: number;
};

export const watchLaterClient = {
  async list(page: number, signal: AbortSignal): Promise<WatchLaterPage> {
    type RawItem = Omit<WatchLaterPage['content'][number], 'savedAt'> & { savedAt: string | number[] };
    const response = await axios.get<Omit<WatchLaterPage, 'content'> & { content: RawItem[] }>(
      `${getEnv().API_BASE_URL}/users/me/watch-later`,
      { withCredentials: true, params: { page }, signal }
    );
    return {
      ...response.data,
      content: response.data.content.map((item) => ({ ...item, savedAt: apiDate(item.savedAt) })),
    };
  },
  // Idempotent on the server: the caller decides how to present a failure, same as recordPlay.
  async save(videoId: number): Promise<void> {
    await mutate<void>(`/users/me/watch-later/${videoId}`, null, 'put');
  },
  async remove(videoId: number): Promise<void> {
    await mutate<void>(`/users/me/watch-later/${videoId}`, null, 'delete');
  },
  // Per-video state check for the player's save/remove control. Callers must only invoke
  // this for an authenticated session: anonymous visitors get no button and no call.
  async state(videoId: number, signal?: AbortSignal): Promise<{ saved: boolean }> {
    const response = await axios.get<{ saved: boolean }>(`${getEnv().API_BASE_URL}/videos/${videoId}/watch-later`, {
      withCredentials: true,
      signal,
    });
    return response.data;
  },
};
