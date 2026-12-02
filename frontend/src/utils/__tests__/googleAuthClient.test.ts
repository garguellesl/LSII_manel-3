import axios from 'axios';
import { googleAuthClient } from '../googleAuthClient';
import { getEnv } from '../Env';

jest.unmock('../googleAuthClient');
jest.mock('axios');
jest.mock('../Env', () => ({ getEnv: jest.fn(() => ({ API_BASE_URL: '/api' })) }));
const http = axios as jest.Mocked<typeof axios>;

describe('Google authentication client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([true, false])('reads the public availability flag %s without credentials', async (google) => {
    http.get.mockResolvedValue({ data: { google } });
    const controller = new AbortController();
    expect(await googleAuthClient.available(controller.signal)).toBe(google);
    expect(http.get).toHaveBeenCalledWith('/api/auth/providers', { signal: controller.signal });
  });

  it('rejects invalid responses and connection errors', async () => {
    http.get.mockResolvedValueOnce({ data: { google: 'false' } });
    await expect(googleAuthClient.available()).rejects.toThrow('Invalid authentication options');
    http.get.mockRejectedValueOnce(new Error('offline'));
    await expect(googleAuthClient.available()).rejects.toThrow('offline');
  });

  it('uses the same origin or the configured backend origin for navigation', () => {
    expect(googleAuthClient.startUrl()).toBe('/oauth2/authorization/google');
    jest
      .mocked(getEnv)
      .mockReturnValueOnce({ API_BASE_URL: 'https://backend.example.test/api' } as ReturnType<typeof getEnv>);
    expect(googleAuthClient.startUrl()).toBe('https://backend.example.test/oauth2/authorization/google');
  });
});
