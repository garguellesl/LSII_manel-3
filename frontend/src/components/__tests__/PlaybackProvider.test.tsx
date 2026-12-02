import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import { PlaybackProvider } from '../PlaybackProvider';
import { VideoPlayerPage } from '../VideoPlayerPage';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { videoClient } from '../../utils/videoClient';

jest.mock('axios');
jest.mock('../Recommendations', () => ({ Recommendations: () => null }));
jest.mock('../CommentSection', () => ({ CommentSection: () => null }));
jest.mock('../../utils/videoClient', () => ({
  ...jest.requireActual('../../utils/videoClient'),
  videoClient: { recordPlay: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../../utils/watchLaterClient', () => ({
  watchLaterClient: { state: jest.fn(() => Promise.resolve({ saved: false })), save: jest.fn(), remove: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

const video = (id: number, title: string) => ({
  id,
  title,
  user: 'Mark Ronson',
  description: '',
  duration: 79,
  thumbnailUrl: `/media/${id}.webp`,
  videoUrl: `/media/${id}.mp4`,
  tags: [],
});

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

function renderApp(path: string) {
  return render(
    <AuthContext.Provider value={guest}>
      <MemoryRouter initialEntries={[path]}>
        <PlaybackProvider>
          <div id="main-content" tabIndex={-1}>
            <Link to="/">Inicio</Link>
            <Routes>
              <Route path="/" element={<p>Catálogo</p>} />
              <Route path="/videos/:id" element={<VideoPlayerPage />} />
            </Routes>
          </div>
        </PlaybackProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

beforeEach(() => {
  jest.mocked(videoClient.recordPlay).mockClear();
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  mockedAxios.get.mockImplementation((url: string) =>
    Promise.resolve({ data: url.endsWith('/reaction') ? { liked: false, disliked: false } : video(7, 'Uptown Funk') })
  );
});

afterEach(() => {
  jest.restoreAllMocks();
  Reflect.deleteProperty(document, 'pictureInPictureEnabled');
  Reflect.deleteProperty(HTMLVideoElement.prototype, 'requestPictureInPicture');
});

describe('PlaybackProvider', () => {
  it('keeps one playback element and its source while navigating away and restoring', async () => {
    const { container } = renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    const element = container.querySelector('video')!;
    const source = element.getAttribute('src');

    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    const mini = await screen.findByRole('group', { name: 'Minirreproductor' });
    expect(within(mini).getByText('Uptown Funk')).toBeInTheDocument();
    expect(container.querySelector('video')).toBe(element);
    expect(element.getAttribute('src')).toBe(source);

    fireEvent.click(within(mini).getByRole('link', { name: 'Volver al reproductor' }));
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    expect(screen.queryByRole('group', { name: 'Minirreproductor' })).not.toBeInTheDocument();
    expect(container.querySelector('video')).toBe(element);
    expect(element.getAttribute('src')).toBe(source);
  });

  it('records one reproduction across navigation, minimise and restore', async () => {
    const { container } = renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    const element = container.querySelector('video')!;
    fireEvent.play(element);
    fireEvent.playing(element);

    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    const mini = await screen.findByRole('group', { name: 'Minirreproductor' });
    fireEvent.click(within(mini).getByRole('link', { name: 'Volver al reproductor' }));
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    fireEvent.play(element);
    fireEvent.playing(element);

    expect(videoClient.recordPlay).toHaveBeenCalledTimes(1);
  });

  it('minimises from the page and restores without loading the video again', async () => {
    const { container } = renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    const element = container.querySelector('video')!;

    fireEvent.click(screen.getByRole('button', { name: 'Minimizar reproductor' }));
    expect(await screen.findByRole('group', { name: 'Minirreproductor' })).toBeInTheDocument();
    expect(container.querySelector('video')).toBe(element);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Minirreproductor' })).getByRole('link', {
        name: 'Volver al reproductor',
      })
    );
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    expect(screen.queryByRole('group', { name: 'Minirreproductor' })).not.toBeInTheDocument();
    expect(HTMLMediaElement.prototype.load).not.toHaveBeenCalled();
  });

  it('closes the mini-player, stops playback and moves focus to the main content', async () => {
    const { container } = renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    const mini = await screen.findByRole('group', { name: 'Minirreproductor' });

    fireEvent.click(within(mini).getByRole('button', { name: 'Cerrar minirreproductor' }));

    expect(screen.queryByRole('group', { name: 'Minirreproductor' })).not.toBeInTheDocument();
    expect(container.querySelector('video')).not.toHaveAttribute('src');
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(document.getElementById('main-content')).toHaveFocus();
  });

  it('reports a rejected picture-in-picture request and keeps the mini-player usable', async () => {
    Object.defineProperty(document, 'pictureInPictureEnabled', { configurable: true, value: true });
    Object.defineProperty(HTMLVideoElement.prototype, 'requestPictureInPicture', {
      configurable: true,
      value: jest.fn(() => Promise.reject(new Error('not allowed'))),
    });
    renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    const mini = await screen.findByRole('group', { name: 'Minirreproductor' });

    fireEvent.click(within(mini).getByRole('button', { name: 'Imagen en imagen' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido activar la imagen en imagen');
    expect(within(mini).getByRole('button', { name: 'Cerrar minirreproductor' })).toBeEnabled();
  });

  it('does not offer picture-in-picture when the browser does not support it', async () => {
    renderApp('/videos/7');
    await screen.findByRole('heading', { name: 'Uptown Funk' });
    fireEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    const mini = await screen.findByRole('group', { name: 'Minirreproductor' });
    await waitFor(() => expect(mini).toBeInTheDocument());

    expect(within(mini).queryByRole('button', { name: 'Imagen en imagen' })).not.toBeInTheDocument();
  });
});
