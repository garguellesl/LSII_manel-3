import axios from 'axios';
import { watchLaterClient } from '../watchLaterClient';

jest.mock('axios');
const http = axios as jest.Mocked<typeof axios>;
const csrf = { token: 'test-token', headerName: 'X-CSRF-TOKEN' };

describe('watchLaterClient', () => {
  beforeEach(() => {
    http.get.mockReset();
    http.put.mockReset();
    http.delete.mockReset();
  });

  it('requests the own paginated saved list and normalizes the array date format', async () => {
    const signal = new AbortController().signal;
    http.get.mockResolvedValue({
      data: {
        content: [{ videoId: 11, videoTitle: 'Saved', thumbnailUrl: null, savedAt: [2026, 1, 2, 10, 30] }],
        page: 0,
        size: 24,
        hasNext: false,
        totalElements: 1,
      },
    });
    const result = await watchLaterClient.list(0, signal);
    expect(http.get).toHaveBeenCalledWith('other/users/me/watch-later', {
      withCredentials: true,
      params: { page: 0 },
      signal,
    });
    expect(result.content[0].savedAt).toBe('2026-01-02T10:30:00.000');
  });

  it('saves a video with the CSRF token at the users/me path', async () => {
    http.get.mockResolvedValue({ data: csrf });
    http.put.mockResolvedValue({ data: undefined });
    await watchLaterClient.save(11);
    expect(http.put).toHaveBeenCalledWith('other/users/me/watch-later/11', null, {
      withCredentials: true,
      headers: { 'X-CSRF-TOKEN': 'test-token' },
    });
  });

  it('removes a video with the CSRF token at the users/me path', async () => {
    http.get.mockResolvedValue({ data: csrf });
    http.delete.mockResolvedValue({ data: undefined });
    await watchLaterClient.remove(11);
    expect(http.delete).toHaveBeenCalledWith('other/users/me/watch-later/11', {
      withCredentials: true,
      headers: { 'X-CSRF-TOKEN': 'test-token' },
    });
  });

  it('checks the per-video saved state at the videos path, not the users/me collection', async () => {
    http.get.mockResolvedValue({ data: { saved: true } });
    expect(await watchLaterClient.state(11)).toEqual({ saved: true });
    expect(http.get).toHaveBeenCalledWith('other/videos/11/watch-later', {
      withCredentials: true,
      signal: undefined,
    });
  });

  it('propagates save/remove/state failures to the caller unwrapped', async () => {
    http.get.mockResolvedValue({ data: csrf });
    http.put.mockRejectedValue(new Error('Offline'));
    http.delete.mockRejectedValue(new Error('Offline'));
    await expect(watchLaterClient.save(11)).rejects.toThrow('Offline');
    await expect(watchLaterClient.remove(11)).rejects.toThrow('Offline');
    http.get.mockRejectedValue(new Error('Offline'));
    await expect(watchLaterClient.state(11)).rejects.toThrow('Offline');
  });
});
