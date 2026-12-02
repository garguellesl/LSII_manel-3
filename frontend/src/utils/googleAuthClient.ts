import axios from 'axios';
import { getEnv } from './Env';

export const googleAuthClient = {
  async available(signal?: AbortSignal): Promise<boolean> {
    const response = await axios.get<{ google: boolean }>(`${getEnv().API_BASE_URL}/auth/providers`, { signal });
    if (typeof response.data.google !== 'boolean') throw new Error('Invalid authentication options');
    return response.data.google;
  },
  startUrl(): string {
    return `${getEnv().API_BASE_URL.replace(/\/api\/?$/, '')}/oauth2/authorization/google`;
  },
};
