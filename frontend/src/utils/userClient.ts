import { t, fieldErrors } from '../i18n/locale';
import axios from 'axios';
import { getEnv } from './Env';
import { mutate } from '../apiClient';
import { AuthError, normalizeUser } from './authClient';
import { apiDate } from './apiDate';
import type { User } from './authClient';

export type VideoAnalytics = {
  videoId: number;
  title: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
};

export type WatchHistoryEntry = {
  id: number;
  videoId: number;
  videoTitle: string;
  progressSeconds: number;
  watchedAt: string;
  thumbnailUrl: string | null;
};

export type LikedVideosPage = {
  content: { id: number; title: string; thumbnailUrl: string | null }[];
  page: number;
  size: number;
  hasNext: boolean;
  totalElements: number;
};

export type WatchHistoryPage = {
  content: { videoId: number; videoTitle: string; thumbnailUrl: string | null; lastPlayedAt: string }[];
  page: number;
  size: number;
  hasNext: boolean;
  totalElements: number;
};

export const AVATAR_LIMIT = 2 * 1024 * 1024;
export const BANNER_LIMIT = 5 * 1024 * 1024;
export const DISPLAY_NAME_LIMIT = 100;
export const DESCRIPTION_LIMIT = 1000;

export type ProfileInput = { displayName: string; description: string; removeAvatar: boolean };

// Mirrors the server rules so the common mistakes are reported before uploading.
export function validateAvatar(file: File): string | null {
  if (!file.size) return t('profile.theImageIsEmpty');
  if (file.size > AVATAR_LIMIT) return t('profile.theImageExceedsThe2MbLimit');
  const jpg = /\.jpe?g$/i.test(file.name) && file.type === 'image/jpeg';
  const png = /\.png$/i.test(file.name) && file.type === 'image/png';
  return jpg || png ? null : t('profile.theImageMustBeJpgOrPng');
}

function profileError(failure: unknown): AuthError {
  const response = (
    failure as {
      response?: { status?: number; data?: { code?: string; error?: string; errors?: Record<string, string> } };
    }
  )?.response;
  const status = response?.status;
  const message =
    status === 401
      ? t('profile.yourSessionHasExpiredSignInAgainToSaveChanges')
      : status === 403
        ? t('upload.couldNotValidateYourSessionTryAgain')
        : status === 413
          ? t('profile.theImageExceedsThe2MbLimit')
          : status === 415
            ? t('profile.theImageMustBeAValidJpgOrPng')
            : status === 400
              ? t('profile.checkTheDisplayNameUpTo100CharactersAndDescription')
              : t('profile.couldNotSaveYourProfileCheckYourConnectionAndTry');
  return new AuthError(message, fieldErrors(response?.data?.errors), status);
}

const usersUrl = (userId: number) => `${getEnv().API_BASE_URL}/users/${userId}`;

export const userClient = {
  async analytics(userId: number, signal?: AbortSignal): Promise<VideoAnalytics[]> {
    const response = await axios.get<VideoAnalytics[]>(`${usersUrl(userId)}/analytics`, {
      withCredentials: true,
      signal,
    });
    return response.data;
  },
  async watchHistory(userId: number, signal?: AbortSignal): Promise<WatchHistoryEntry[]> {
    const response = await axios.get<(Omit<WatchHistoryEntry, 'watchedAt'> & { watchedAt: string | number[] })[]>(
      `${usersUrl(userId)}/watch-history`,
      { withCredentials: true, signal }
    );
    return response.data.map((entry) => ({ ...entry, watchedAt: apiDate(entry.watchedAt) }));
  },
  async likedVideos(page: number, signal: AbortSignal): Promise<LikedVideosPage> {
    const response = await axios.get<LikedVideosPage>(`${getEnv().API_BASE_URL}/users/me/liked-videos`, {
      withCredentials: true,
      params: { page },
      signal,
    });
    return response.data;
  },
  async watchHistoryPage(page: number, signal: AbortSignal): Promise<WatchHistoryPage> {
    type RawItem = Omit<WatchHistoryPage['content'][number], 'lastPlayedAt'> & { lastPlayedAt: string | number[] };
    const response = await axios.get<Omit<WatchHistoryPage, 'content'> & { content: RawItem[] }>(
      `${getEnv().API_BASE_URL}/users/me/watch-history`,
      { withCredentials: true, params: { page }, signal }
    );
    return {
      ...response.data,
      content: response.data.content.map((item) => ({ ...item, lastPlayedAt: apiDate(item.lastPlayedAt) })),
    };
  },
  // Idempotent on the server: the caller decides how to present a failure, same as recordPlay.
  async removeFromHistory(videoId: number): Promise<void> {
    await mutate<void>(`/users/me/watch-history/${videoId}`, null, 'delete');
  },
  // Always edits the signed-in account: the server takes the identity from the session.
  async updateBanner(banner: File): Promise<User> {
    const data = new FormData();
    data.append('banner', banner);
    try {
      return normalizeUser(await mutate<Parameters<typeof normalizeUser>[0]>('/users/me/banner', data, 'put'));
    } catch (failure) {
      throw profileError(failure);
    }
  },
  async removeBanner(): Promise<User> {
    try {
      return normalizeUser(await mutate<Parameters<typeof normalizeUser>[0]>('/users/me/banner', null, 'delete'));
    } catch (failure) {
      throw profileError(failure);
    }
  },
  async updateProfile(input: ProfileInput, avatar?: File): Promise<User> {
    const data = new FormData();
    data.append('profile', new Blob([JSON.stringify(input)], { type: 'application/json' }));
    if (avatar) data.append('avatar', avatar);
    try {
      return normalizeUser(await mutate<Parameters<typeof normalizeUser>[0]>('/users/me', data, 'patch'));
    } catch (failure) {
      throw profileError(failure);
    }
  },
};

export function validateBanner(file: File): string | null {
  if (!file.size) return 'La imagen está vacía.';
  if (file.size > BANNER_LIMIT) return 'El fondo supera el límite de 5 MB.';
  const jpg = /\.jpe?g$/i.test(file.name) && file.type === 'image/jpeg';
  const png = /\.png$/i.test(file.name) && file.type === 'image/png';
  return jpg || png ? null : 'El fondo debe ser una imagen JPG o PNG.';
}
