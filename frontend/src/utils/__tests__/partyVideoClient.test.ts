import axios from 'axios';
import { partyVideoClient, PARTY_VIDEO_TITLE } from '../partyVideoClient';

jest.mock('axios');
const http = axios as jest.Mocked<typeof axios>;
const resource = { id: 16, title: PARTY_VIDEO_TITLE, videoUrl: '/media/23.mp4' };

describe('partyVideoClient', () => {
  it('resolves the unique verified resource through the existing public search', async () => {
    http.get.mockResolvedValue({
      data: { content: [{ ...resource, title: 'An unrelated search result' }, resource], hasNext: false },
    });
    const signal = new AbortController().signal;
    await expect(partyVideoClient.find(signal)).resolves.toEqual(resource);
    expect(http.get).toHaveBeenLastCalledWith('other/videos', {
      params: { q: PARTY_VIDEO_TITLE, page: 0, size: 100 },
      signal,
    });
  });
  it.each([
    { content: [] },
    { content: null },
    { content: [resource, { ...resource, id: 17 }] },
    { content: [resource], hasNext: true },
    { content: [{ ...resource, id: -1 }] },
    { content: [{ ...resource, videoUrl: null }] },
    ...[
      'https://example.test/23.mp4',
      '/media/../23.mp4',
      '/media/%2e%2e/23.mp4',
      '/media/23.mp4?x=1',
      '/media/23.txt',
    ].map((videoUrl) => ({ content: [{ ...resource, videoUrl }] })),
  ])('fails open for absent, ambiguous or invalid resource data: %j', async (data) => {
    http.get.mockResolvedValue({ data });
    await expect(partyVideoClient.find(new AbortController().signal)).resolves.toBeNull();
  });
  it('lets the caller handle network errors and cancellation', async () => {
    http.get.mockRejectedValue(new Error('offline'));
    await expect(partyVideoClient.find(new AbortController().signal)).rejects.toThrow('offline');
  });
});
