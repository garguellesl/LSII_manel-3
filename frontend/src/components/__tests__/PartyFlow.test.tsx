import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { PartyProvider } from '../PartyProvider';
import { useParty } from '../../partyContext';
import { VideoPlayerPage } from '../VideoPlayerPage';
import { PARTY_VIDEO_TITLE } from '../../utils/partyVideoClient';
import { videoClient } from '../../utils/videoClient';
import { setLocale } from '../../i18n/locale';

jest.mock('axios');
jest.mock('../Recommendations', () => ({ Recommendations: () => null }));
jest.mock('../CommentSection', () => ({ CommentSection: () => null }));
jest.mock('../../utils/videoClient', () => ({
  ...jest.requireActual('../../utils/videoClient'),
  videoClient: { recordPlay: jest.fn().mockResolvedValue(undefined) },
}));
const http = axios as jest.Mocked<typeof axios>;
const resource = { id: 16, title: PARTY_VIDEO_TITLE, videoUrl: '/media/23.mp4', thumbnailUrl: null };
const page = (content = [resource]) => ({ data: { content, hasNext: false } });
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
const user: AuthValue = {
  ...guest,
  status: 'authenticated',
  user: {
    id: 1,
    accountName: 'test',
    email: 'user@example.test',
    firstName: 'Test',
    lastName: 'User',
    createdAt: '2026-01-01',
    displayName: 'Test',
    description: null,
    avatarUrl: null,
  },
};

function Controls() {
  const party = useParty();
  const location = useLocation();
  return (
    <>
      <button onClick={party.toggle}>{party.enabled ? 'Modo normal' : 'Modo fiesta'}</button>
      <output aria-label="Completados">{party.completed}</output>
      <output aria-label="Recurso">{party.video ? 'listo' : 'ausente'}</output>
      <output aria-label="Destino">{location.pathname}</output>
      <Link to="/">Inicio</Link>
      {[1, 2, 3, 4, 5, 16].map((id) => (
        <Link key={id} to={`/videos/${id}`}>
          Abrir {id}
        </Link>
      ))}
    </>
  );
}

function Root({ auth = guest }: { auth?: AuthValue }) {
  return (
    <StrictMode>
      <AuthContext.Provider value={auth}>
        <MemoryRouter>
          <PartyProvider>
            <Controls />
            <Routes>
              <Route path="/" element={<p>Catálogo</p>} />
              <Route path="/videos/:id" element={<VideoPlayerPage />} />
            </Routes>
          </PartyProvider>
        </MemoryRouter>
      </AuthContext.Provider>
    </StrictMode>
  );
}

async function enable() {
  fireEvent.click(screen.getByRole('button', { name: 'Modo fiesta' }));
  await waitFor(() => expect(screen.getByLabelText('Recurso')).toHaveTextContent('listo'));
}
async function open(id: number) {
  fireEvent.click(screen.getByRole('link', { name: `Abrir ${id}`, exact: true }));
  return screen.findByLabelText(id === 16 ? PARTY_VIDEO_TITLE : `Normal ${id}`);
}
async function completePair() {
  fireEvent.ended(await open(1));
  fireEvent.ended(await open(2));
}
async function interlude() {
  fireEvent.click(screen.getByRole('link', { name: 'Abrir 3', exact: true }));
  return screen.findByRole('button', { name: 'Saltar broma' });
}

describe('Party playback flow', () => {
  beforeEach(() => {
    setLocale('es');
    jest.clearAllMocks();
    jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    http.get.mockImplementation((url, config) => {
      if (config?.params?.q === PARTY_VIDEO_TITLE) return Promise.resolve(page());
      if (url.endsWith('/reaction')) return Promise.resolve({ data: { liked: false, disliked: false } });
      const id = Number(url.split('/').pop());
      return Promise.resolve({
        data: {
          id,
          title: id === 16 ? PARTY_VIDEO_TITLE : `Normal ${id}`,
          user: 'creator',
          description: '',
          videoUrl: id === 16 ? resource.videoUrl : `/media/${id}.mp4`,
          thumbnailUrl: null,
          tags: [],
          duration: 30,
        },
      });
    });
  });
  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
    setLocale('es');
  });

  it('leaves normal playback unchanged and does not even resolve a prank resource', async () => {
    render(<Root />);
    await completePair();
    await open(3);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
    expect(http.get.mock.calls.some(([, config]) => config?.params?.q === PARTY_VIDEO_TITLE)).toBe(false);
  });

  it('counts the first ended per opening and repeats the two-normal/interlude sequence without prank writes', async () => {
    render(<Root />);
    await enable();
    const first = await open(1);
    fireEvent.pause(first);
    fireEvent.seeking(first);
    fireEvent.seeked(first);
    fireEvent.error(first);
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar reproducción' }));
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
    fireEvent.ended(first);
    fireEvent.ended(first);
    fireEvent.play(first);
    fireEvent.ended(first);
    expect(screen.getByLabelText('Completados')).toHaveTextContent('1');
    fireEvent.ended(await open(2));
    expect(screen.getByRole('heading', { name: 'Normal 2' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    const skip = await interlude();
    expect(skip).toHaveFocus();
    expect(screen.getByLabelText('Destino')).toHaveTextContent('/videos/3');
    expect(screen.queryByRole('heading', { name: 'Normal 3' })).not.toBeInTheDocument();
    fireEvent.playing(screen.getByLabelText(PARTY_VIDEO_TITLE));
    expect(videoClient.recordPlay).not.toHaveBeenCalled();
    fireEvent.click(skip);
    const third = await screen.findByLabelText('Normal 3');
    fireEvent.playing(third);
    await waitFor(() => expect(videoClient.recordPlay).toHaveBeenCalledTimes(1));
    expect(videoClient.recordPlay).toHaveBeenCalledWith(3, expect.any(String));
    fireEvent.ended(third);
    fireEvent.ended(await open(4));
    fireEvent.click(screen.getByRole('link', { name: 'Abrir 5', exact: true }));
    fireEvent.ended(await screen.findByLabelText(PARTY_VIDEO_TITLE));
    expect(await screen.findByRole('heading', { name: 'Normal 5' })).toBeInTheDocument();
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
  });

  it('ignores abandoned videos and counts a new opening of the same video', async () => {
    render(<Root />);
    await enable();
    await open(1);
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
    fireEvent.ended(await open(1));
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    fireEvent.ended(await open(1));
    await interlude();
  });

  it('excludes the Rick Roll opened from the catalogue and preserves a pending insertion', async () => {
    render(<Root />);
    await enable();
    fireEvent.ended(await open(16));
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
    await completePair();
    const rick = await open(16);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    fireEvent.ended(rick);
    expect(screen.getByLabelText('Completados')).toHaveTextContent('2');
    await interlude();
  });

  it('offers explicit playback when autoplay is rejected, and media failure continues without retries', async () => {
    jest.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new Error('Autoplay blocked'));
    render(<Root />);
    await enable();
    await completePair();
    await interlude();
    const play = await screen.findByRole('button', { name: 'Reproducir broma' });
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent('Pulsa Reproducir broma');
    jest.mocked(HTMLMediaElement.prototype.play).mockResolvedValue(undefined);
    fireEvent.click(play);
    fireEvent.playing(screen.getByLabelText(PARTY_VIDEO_TITLE));
    expect(screen.queryByRole('button', { name: 'Reproducir broma' })).not.toBeInTheDocument();
    fireEvent.error(screen.getByLabelText(PARTY_VIDEO_TITLE));
    expect(await screen.findByLabelText('Normal 3')).toBeInTheDocument();
    await open(4);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    expect(videoClient.recordPlay).not.toHaveBeenCalled();
  });

  it('consumes an interlude abandoned by ordinary navigation and pauses its media', async () => {
    render(<Root />);
    await enable();
    await completePair();
    await interlude();
    jest.mocked(HTMLMediaElement.prototype.pause).mockClear();
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    await open(4);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
  });

  it('cancels an active prank and resets the pair when switching the mode off and on', async () => {
    render(<Root />);
    await enable();
    await completePair();
    await interlude();
    fireEvent.click(screen.getByRole('button', { name: 'Modo normal' }));
    expect(await screen.findByLabelText('Normal 3')).toBeInTheDocument();
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
    await enable();
    fireEvent.ended(await open(4));
    await open(5);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
  });

  it.each(['logout', 'different account'])('cancels active/pending effects on %s', async (change) => {
    const { rerender } = render(<Root auth={user} />);
    await enable();
    await completePair();
    await interlude();
    const next = change === 'logout' ? guest : { ...user, user: { ...user.user!, id: 2 } };
    rerender(<Root auth={next} />);
    expect(screen.getByRole('button', { name: 'Modo fiesta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Completados')).toHaveTextContent('0');
  });

  it('preserves party state during transient session checks for the same account', async () => {
    const { rerender } = render(<Root auth={user} />);
    await enable();
    fireEvent.ended(await open(1));
    rerender(<Root auth={{ ...guest, status: 'loading' }} />);
    rerender(<Root auth={{ ...guest, status: 'error', error: 'offline' }} />);
    rerender(<Root auth={user} />);
    expect(screen.getByRole('button', { name: 'Modo normal' })).toBeInTheDocument();
    expect(screen.getByLabelText('Completados')).toHaveTextContent('1');
  });

  it.each(['missing', 'error'])('lets the normal sequence continue when the resource is %s', async (kind) => {
    const original = http.get.getMockImplementation()!;
    http.get.mockImplementation((url, config) =>
      config?.params?.q === PARTY_VIDEO_TITLE
        ? kind === 'error'
          ? Promise.reject(new Error('offline'))
          : Promise.resolve(page([]))
        : original(url, config)
    );
    render(<Root />);
    fireEvent.click(screen.getByRole('button', { name: 'Modo fiesta' }));
    await completePair();
    await open(3);
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
  });

  it('aborts resource resolution on exit and ignores its late response', async () => {
    let resolve!: (value: ReturnType<typeof page>) => void;
    let signal: AbortSignal | undefined;
    http.get.mockImplementation((_url, config) => {
      signal = config?.signal as AbortSignal;
      return new Promise((done) => {
        resolve = done;
      });
    });
    render(<Root />);
    fireEvent.click(screen.getByRole('button', { name: 'Modo fiesta' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modo normal' }));
    expect(signal?.aborted).toBe(true);
    await act(async () => resolve(page()));
    expect(screen.getByLabelText('Recurso')).toHaveTextContent('ausente');
  });

  it('does not interrupt an opening if the resource becomes ready after that opening', async () => {
    const original = http.get.getMockImplementation()!;
    let resolve!: (value: ReturnType<typeof page>) => void;
    http.get.mockImplementation((url, config) =>
      config?.params?.q === PARTY_VIDEO_TITLE
        ? new Promise((done) => {
            resolve = done;
          })
        : original(url, config)
    );
    render(<Root />);
    fireEvent.click(screen.getByRole('button', { name: 'Modo fiesta' }));
    await completePair();
    await open(3);
    await act(async () => resolve(page()));
    expect(screen.queryByRole('button', { name: 'Saltar broma' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Abrir 4', exact: true }));
    expect(await screen.findByRole('button', { name: 'Saltar broma' })).toBeInTheDocument();
  });

  it.each([
    ['ca', 'Salta la broma'],
    ['en', 'Skip prank'],
  ] as const)('localizes the interlude in %s', async (locale, label) => {
    setLocale(locale);
    render(<Root />);
    await enable();
    await completePair();
    fireEvent.click(screen.getByRole('link', { name: 'Abrir 3', exact: true }));
    expect(await screen.findByRole('button', { name: label })).toBeInTheDocument();
  });
});
