import { useCallback } from 'react';
import axios from 'axios';
import { partyVideoIds } from './partyVideos';
import type { Locale, PartyLocale } from './i18n/locale';
import type { VideoDetail } from './useVideo';
import { getEnv } from './utils/Env';
import { useCreatorRequest } from './useCreatorRequest';

export function usePartyVideos(locale: Locale) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const ids = partyVideoIds[locale as PartyLocale] ?? [];
      const results = await Promise.allSettled(
        ids.slice(0, 3).map((id) => axios.get<VideoDetail>(`${getEnv().API_BASE_URL}/videos/${id}`, { signal }))
      );
      const available: VideoDetail[] = [];
      for (const result of results) {
        if (result.status === 'fulfilled') available.push(result.value.data);
        else if (!axios.isAxiosError(result.reason) || result.reason.response?.status !== 404) throw result.reason;
      }
      return available;
    },
    [locale]
  );
  return useCreatorRequest(load);
}
