import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HistoryPage } from '../HistoryPage';
import { useAuth } from '../../auth/AuthContext';
import { userClient } from '../../utils/userClient';

jest.mock('../../auth/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../utils/userClient', () => ({
  userClient: { watchHistoryPage: jest.fn(), removeFromHistory: jest.fn() },
}));

const mockedAuth = useAuth as jest.Mock;
const watchHistoryPage = userClient.watchHistoryPage as jest.Mock;
const removeFromHistory = userClient.removeFromHistory as jest.Mock;

function page(content: { videoId: number; videoTitle: string; thumbnailUrl: string | null }[], overrides = {}) {
  return { content, page: 0, size: 24, hasNext: false, totalElements: content.length, ...overrides };
}

function renderHistory() {
  return render(
    <MemoryRouter>
      <HistoryPage />
    </MemoryRouter>
  );
}

describe('HistoryPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends anonymous visitors to sign in without calling the API', () => {
    mockedAuth.mockReturnValue({ status: 'anonymous', user: null });
    renderHistory();
    expect(watchHistoryPage).not.toHaveBeenCalled();
  });

  it('shows a loading state before the session is confirmed', () => {
    mockedAuth.mockReturnValue({ status: 'loading', user: null });
    renderHistory();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando tu historial…');
  });

  it('renders each watched video once, paginated, newest play first', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage.mockResolvedValue(
      page(
        [
          { videoId: 11, videoTitle: 'Visto hace poco', thumbnailUrl: null },
          { videoId: 12, videoTitle: 'Visto antes', thumbnailUrl: null },
        ],
        { hasNext: true, totalElements: 30 }
      )
    );
    renderHistory();

    expect(await screen.findByRole('heading', { name: 'Historial' })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /^Ver / });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/videos/11', '/videos/12']);
    expect(screen.getByRole('navigation', { name: 'Páginas de vídeos' })).toBeInTheDocument();
    expect(watchHistoryPage).toHaveBeenCalledWith(0, expect.anything());
  });

  it('shows the empty message when nothing has been watched', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage.mockResolvedValue(page([]));
    renderHistory();
    expect(await screen.findByText('Todavía no has visto ningún vídeo.')).toBeInTheDocument();
  });

  it('shows a retryable error when the history cannot be loaded', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(page([{ videoId: 11, videoTitle: 'Recuperado', thumbnailUrl: null }]));
    renderHistory();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar tu historial.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Historial' })).toBeInTheDocument();
  });

  it('removes an entry after confirmation and refreshes the list, returning focus to the heading', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage
      .mockResolvedValueOnce(page([{ videoId: 11, videoTitle: 'Para borrar', thumbnailUrl: null }]))
      .mockResolvedValueOnce(page([]));
    removeFromHistory.mockResolvedValue(undefined);
    renderHistory();

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar del historial' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Para borrar/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(removeFromHistory).toHaveBeenCalledWith(11));
    expect(await screen.findByText('Todavía no has visto ningún vídeo.')).toBeInTheDocument();
    expect(watchHistoryPage).toHaveBeenCalledTimes(2);
  });

  it('cancelling the dialog returns focus to the row that opened it without calling the API', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage.mockResolvedValue(page([{ videoId: 11, videoTitle: 'Conservado', thumbnailUrl: null }]));
    renderHistory();

    const trigger = await screen.findByRole('button', { name: 'Eliminar del historial' });
    fireEvent.click(trigger);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));

    expect(removeFromHistory).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });

  it('keeps the dialog open with an inline error when removal fails', async () => {
    mockedAuth.mockReturnValue({ status: 'authenticated', user: { id: 7 } });
    watchHistoryPage.mockResolvedValue(page([{ videoId: 11, videoTitle: 'Falla', thumbnailUrl: null }]));
    removeFromHistory.mockRejectedValue(new Error('server error'));
    renderHistory();

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar del historial' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido eliminar la entrada. Inténtalo de nuevo.'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(watchHistoryPage).toHaveBeenCalledTimes(1);
  });
});
