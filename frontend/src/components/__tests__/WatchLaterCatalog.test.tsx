import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WatchLaterCatalog } from '../WatchLaterCatalog';
import { QueueProvider } from '../QueueProvider';
import { useAuth } from '../../auth/AuthContext';
import { watchLaterClient } from '../../utils/watchLaterClient';

jest.mock('../../auth/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../utils/watchLaterClient', () => ({
  watchLaterClient: { list: jest.fn(), remove: jest.fn() },
}));

const mockedAuth = useAuth as jest.Mock;
const list = watchLaterClient.list as jest.Mock;
const remove = watchLaterClient.remove as jest.Mock;

function page(content: { videoId: number; videoTitle: string; thumbnailUrl: string | null }[], overrides = {}) {
  return { content, page: 0, size: 24, hasNext: false, totalElements: content.length, ...overrides };
}

function renderCatalog() {
  return render(
    <MemoryRouter>
      <WatchLaterCatalog />
    </MemoryRouter>
  );
}

describe('WatchLaterCatalog', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends anonymous visitors to sign in without calling the API', () => {
    mockedAuth.mockReturnValue({ status: 'anonymous', user: null });
    renderCatalog();
    expect(list).not.toHaveBeenCalled();
  });

  it('shows saved videos as a catalogue, newest-saved first as the server returns them', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    list.mockResolvedValue(
      page([
        { videoId: 30, videoTitle: 'Último guardado', thumbnailUrl: null },
        { videoId: 20, videoTitle: 'Guardado antes', thumbnailUrl: null },
      ])
    );
    renderCatalog();

    expect(await screen.findByRole('heading', { name: 'Ver más tarde' })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /^Ver / });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/videos/30', '/videos/20']);
    expect(screen.getByRole('navigation', { name: 'Páginas de vídeos' })).toBeInTheDocument();
  });

  it('shows the empty message when nothing has been saved', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    list.mockResolvedValue(page([]));
    renderCatalog();
    expect(await screen.findByText('Todavía no has guardado ningún vídeo para ver más tarde.')).toBeInTheDocument();
  });

  it('shows a retryable error when the list cannot be loaded', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    list
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(page([{ videoId: 30, videoTitle: 'Recuperado', thumbnailUrl: null }]));
    renderCatalog();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido cargar tu lista de ver más tarde.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Ver más tarde' })).toBeInTheDocument();
  });

  it('removes a saved video via a uniquely-named button and refreshes the list', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    list
      .mockResolvedValueOnce(
        page([
          { videoId: 30, videoTitle: 'Primero', thumbnailUrl: null },
          { videoId: 20, videoTitle: 'Segundo', thumbnailUrl: null },
        ])
      )
      .mockResolvedValueOnce(page([{ videoId: 20, videoTitle: 'Segundo', thumbnailUrl: null }]));
    remove.mockResolvedValue(undefined);
    renderCatalog();

    await screen.findByRole('heading', { name: 'Ver más tarde' });
    // Each remove button's accessible name includes its own video's title, so two rows never collide.
    const removeFirst = screen.getByRole('button', { name: 'Quitar "Primero" de ver más tarde' });
    const removeSecond = screen.getByRole('button', { name: 'Quitar "Segundo" de ver más tarde' });
    expect(removeFirst).not.toBe(removeSecond);

    fireEvent.click(removeFirst);
    await waitFor(() => expect(remove).toHaveBeenCalledWith(30));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('button', { name: 'Quitar "Primero" de ver más tarde' })).not.toBeInTheDocument();
    // Same focus-management pattern as HistoryPage: a successful removal moves focus to the heading.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Ver más tarde' })).toHaveFocus());
  });

  it('shows an inline error and keeps the row when removal fails', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    list.mockResolvedValue(page([{ videoId: 30, videoTitle: 'Falla', thumbnailUrl: null }]));
    remove.mockRejectedValue(new Error('server error'));
    renderCatalog();

    const removeButton = await screen.findByRole('button', { name: 'Quitar "Falla" de ver más tarde' });
    fireEvent.click(removeButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido quitar el vídeo. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Quitar "Falla" de ver más tarde' })).toBeInTheDocument();
  });

  describe('playback queue', () => {
    beforeEach(() => {
      window.sessionStorage.clear();
      mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
      list.mockResolvedValue(
        page([
          { videoId: 30, videoTitle: 'Primero', thumbnailUrl: null },
          { videoId: 20, videoTitle: 'Segundo', thumbnailUrl: null },
        ])
      );
    });

    function renderWithQueue() {
      return render(
        <MemoryRouter>
          <QueueProvider>
            <WatchLaterCatalog />
          </QueueProvider>
        </MemoryRouter>
      );
    }

    const queuedTitles = () => {
      const queue = screen.getByRole('region', { name: 'Cola de reproducción' });
      return within(queue)
        .queryAllByRole('link')
        .map((link) => link.textContent);
    };

    it('adds one saved video to the queue without removing it from Watch Later', async () => {
      renderWithQueue();
      fireEvent.click(await screen.findByRole('button', { name: 'Añadir a la cola: Segundo' }));

      expect(queuedTitles()).toEqual(['Segundo']);
      expect(remove).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Quitar "Segundo" de ver más tarde' })).toBeInTheDocument();
    });

    it('adds the whole current page to the queue once, in list order', async () => {
      renderWithQueue();
      fireEvent.click(await screen.findByRole('button', { name: 'Añadir esta página a la cola' }));
      fireEvent.click(screen.getByRole('button', { name: 'Añadir esta página a la cola' }));

      expect(queuedTitles()).toEqual(['Primero', 'Segundo']);
    });
  });
});
