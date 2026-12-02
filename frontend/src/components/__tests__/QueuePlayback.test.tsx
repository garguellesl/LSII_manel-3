import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { QueueProvider } from '../QueueProvider';
import { useQueue } from '../../queueContext';
import { VideoPlayerPage } from '../VideoPlayerPage';
import { PlaybackProvider } from '../PlaybackProvider';
import { videoClient } from '../../utils/videoClient';

jest.mock('axios');
jest.mock('../Recommendations', () => ({ Recommendations: () => null }));
jest.mock('../CommentSection', () => ({ CommentSection: () => null }));
jest.mock('../../utils/videoClient', () => ({
  ...jest.requireActual('../../utils/videoClient'),
  videoClient: { recordPlay: jest.fn().mockResolvedValue(undefined) },
}));

const http = axios as jest.Mocked<typeof axios>;

const guest: AuthValue = {
  status: 'anonymous',
  user: null,
  error: null,
  refresh: jest.fn(),
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  updateUser: jest.fn(),
};

const videos: Record<number, { id: number; title: string }> = {
  1: { id: 1, title: 'Normal 1' },
  2: { id: 2, title: 'Normal 2' },
  3: { id: 3, title: 'Normal 3' },
};

function Controls() {
  const queue = useQueue();
  return (
    <>
      <output aria-label="Queue state">{queue.items.map((item) => item.title).join(',')}</output>
      {[2, 3, 99].map((id) => (
        <button
          key={id}
          onClick={() =>
            queue.add({ videoId: id, title: videos[id]?.title ?? `Unavailable ${id}`, thumbnailUrl: null })
          }
        >
          Seed {id}
        </button>
      ))}
    </>
  );
}

function Root({ auth = guest, path = '/videos/1' }: { auth?: AuthValue; path?: string }) {
  return (
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <QueueProvider>
          <Controls />
          <PlaybackProvider>
            <Routes>
              <Route path="/videos/:id" element={<VideoPlayerPage />} />
            </Routes>
          </PlaybackProvider>
        </QueueProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

function detail(id: number) {
  const video = videos[id];
  if (!video) return Promise.reject(Object.assign(new Error('not found'), { response: { status: 404 } }));
  return Promise.resolve({
    data: {
      id: video.id,
      title: video.title,
      user: 'creator',
      description: '',
      videoUrl: `/media/${id}.mp4`,
      thumbnailUrl: null,
      tags: [],
      duration: 30,
    },
  });
}

describe('Queue-driven playback', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    http.get.mockImplementation((url: string) => {
      if (url.endsWith('/reaction') || url.endsWith('/watch-later')) return Promise.resolve({ data: {} });
      const id = Number(url.split('/').pop());
      return detail(id);
    });
  });
  afterEach(() => jest.restoreAllMocks());

  async function open(id: number) {
    return screen.findByLabelText(videos[id]?.title ?? `Unavailable ${id}`);
  }

  it('shows the queue panel with per-item, title-including move/remove controls', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Seed 3' }));

    const panel = screen.getByRole('region', { name: 'Cola de reproducción' });
    const items = within(panel).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const moveUp2 = within(panel).getByRole('button', { name: 'Subir «Normal 2» en la cola' });
    const moveUp3 = within(panel).getByRole('button', { name: 'Subir «Normal 3» en la cola' });
    expect(moveUp2).not.toBe(moveUp3);
    expect(moveUp2).toBeDisabled();

    fireEvent.click(within(panel).getByRole('button', { name: 'Bajar «Normal 2» en la cola' }));
    expect(within(panel).getAllByRole('listitem')[0]).toHaveTextContent('Normal 3');

    fireEvent.click(within(panel).getByRole('button', { name: 'Quitar «Normal 3» de la cola' }));
    expect(within(panel).getAllByRole('listitem')).toHaveLength(1);

    fireEvent.click(within(panel).getByRole('button', { name: 'Vaciar cola' }));
    expect(within(panel).getByText('La cola está vacía.')).toBeInTheDocument();
  });

  it('adds the open video to the queue from the player', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Añadir a la cola' }));
    const panel = screen.getByRole('region', { name: 'Cola de reproducción' });
    expect(within(panel).getByText('Normal 1')).toBeInTheDocument();
  });

  it('advances to the next queued video on ended, with the real navigation state', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 2' }));

    fireEvent.ended(await open(1));
    expect(await open(2)).toBeInTheDocument();
    expect(screen.getByLabelText('Queue state')).toHaveTextContent('');
  });

  it('never advances twice for a native "ended" event firing twice on the same opening', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Seed 3' }));

    const media = await open(1);
    // Both dispatches happen inside the same act() callback, before React commits anything
    // between them — the real race a duplicate native "ended" event would create. The guard
    // is a plain ref check inside the handler itself, so this exercises it regardless of
    // React's render/commit timing.
    act(() => {
      media.dispatchEvent(new Event('ended', { bubbles: true }));
      media.dispatchEvent(new Event('ended', { bubbles: true }));
    });
    expect(await open(2)).toBeInTheDocument();
    // Only one advance happened: video 3 is still queued, not skipped past.
    expect(screen.getByLabelText('Queue state')).toHaveTextContent('Normal 3');
  });

  it('skips an unavailable next item when arriving via auto-advance, without showing "not found"', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 99' }));
    fireEvent.click(screen.getByRole('button', { name: 'Seed 3' }));

    fireEvent.ended(await open(1));
    expect(await open(3)).toBeInTheDocument();
    expect(screen.queryByText('Vídeo no encontrado.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Queue state')).toHaveTextContent('');
  });

  it('shows the normal not-found message, not a crash or loop, when the whole remaining queue is unavailable', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 99' }));

    fireEvent.ended(await open(1));
    expect(await screen.findByText('Vídeo no encontrado.')).toBeInTheDocument();
    expect(screen.getByLabelText('Queue state')).toHaveTextContent('');
  });

  it('reloading the same missing-video URL afterwards shows the plain 404 without any skip attempt', async () => {
    // Simulates the state already having been cleared by the earlier visit: a fresh, stateless
    // direct visit to the same URL.
    render(<Root path="/videos/99" />);
    expect(await screen.findByText('Vídeo no encontrado.')).toBeInTheDocument();
    expect(screen.getByLabelText('Queue state')).toHaveTextContent('');
  });

  it('offers a manual play button when autoplay is blocked on an auto-advanced video', async () => {
    render(<Root />);
    await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 2' }));
    jest.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new Error('Autoplay blocked'));

    fireEvent.ended(await open(1));
    await open(2);
    expect(await screen.findByText('El navegador ha bloqueado la reproducción automática.')).toBeInTheDocument();
    const playButton = screen.getByRole('button', { name: 'Reproducir' });

    jest.mocked(HTMLMediaElement.prototype.play).mockResolvedValue(undefined);
    fireEvent.click(playButton);
    await waitFor(() =>
      expect(screen.queryByText('El navegador ha bloqueado la reproducción automática.')).not.toBeInTheDocument()
    );
  });

  it('does not attempt an explicit play, and shows no blocked-autoplay message, on a direct (non-queue) visit', async () => {
    jest.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new Error('Autoplay blocked'));
    render(<Root path="/videos/2" />);
    await open(2);
    expect(screen.queryByText('El navegador ha bloqueado la reproducción automática.')).not.toBeInTheDocument();
  });

  it('does not double-count an opening across a queue-driven route change', async () => {
    render(<Root />);
    const first = await open(1);
    fireEvent.click(screen.getByRole('button', { name: 'Seed 2' }));

    fireEvent.playing(first);
    fireEvent.pause(first);
    fireEvent.play(first);
    fireEvent.playing(first);
    expect(videoClient.recordPlay).toHaveBeenCalledTimes(1);
    expect(videoClient.recordPlay).toHaveBeenNthCalledWith(1, 1, expect.any(String));

    fireEvent.ended(first);
    const second = await open(2);
    fireEvent.playing(second);
    fireEvent.playing(second);
    expect(videoClient.recordPlay).toHaveBeenCalledTimes(2);
    expect(videoClient.recordPlay).toHaveBeenNthCalledWith(2, 2, expect.any(String));
  });
});
