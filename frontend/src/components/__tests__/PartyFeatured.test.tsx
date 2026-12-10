import { act, fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import { PartyFeatured } from '../PartyFeatured';
import { partyVideoIds } from '../../partyVideos';
import { setLocale, setPartyLocaleMode } from '../../i18n/locale';

jest.mock('axios');
// Test fixtures are independent from the uploaded videos configured for the app.
jest.mock('../../partyVideos', () => ({
  partyVideoIds: { ru: [], eu: [], gl: [], 'es-x-andaluz': [], ca: [], pt: [], 'es-AR': [], en: [] },
}));
const get = axios.get as jest.Mock;
const renderFeatured = () =>
  render(
    <MemoryRouter>
      <PartyFeatured />
    </MemoryRouter>
  );
beforeEach(() => {
  jest.clearAllMocks();
  setPartyLocaleMode(true);
  setLocale('gl');
  partyVideoIds.gl = [901, 902];
});
afterEach(() => {
  cleanup();
  partyVideoIds.gl = [];
  setPartyLocaleMode(false);
  setLocale('es');
});

describe('Party featured videos', () => {
  it('loads the configured real video cards in order without translating their titles', async () => {
    get.mockImplementation((url: string) =>
      Promise.resolve({
        data: {
          id: Number(url.split('/').pop()),
          title: url.endsWith('901') ? 'Rajoy y los alcaldes y los vecinos' : 'Another title',
          thumbnailUrl: null,
        },
      })
    );
    renderFeatured();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(await screen.findByText('Rajoy y los alcaldes y los vecinos')).toBeInTheDocument();
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/videos/901',
      '/videos/902',
    ]);
    expect(screen.getByRole('heading', { name: 'Destacados' })).toBeInTheDocument();
  });
  it('hides empty collections and immediately drops old-language videos', async () => {
    get.mockResolvedValue({ data: { id: 901, title: 'Original', thumbnailUrl: null } });
    partyVideoIds.gl = [901];
    renderFeatured();
    await screen.findByText('Original');
    act(() => setLocale('ru'));
    expect(screen.queryByText('Original')).not.toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
  it('does not show a stale response after changing language', async () => {
    let resolve!: (value: unknown) => void;
    get.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        })
    );
    partyVideoIds.gl = [901];
    renderFeatured();
    act(() => setLocale('eu'));
    await act(async () => resolve({ data: { id: 901, title: 'Stale' } }));
    expect(screen.queryByText('Stale')).not.toBeInTheDocument();
  });
  it('offers retry for network failures', async () => {
    get.mockRejectedValueOnce(Error('offline')).mockResolvedValue({ data: { id: 902, title: 'Recovered' } });
    renderFeatured();
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
  it('hides removed videos without breaking the recommended catalogue', async () => {
    (axios.isAxiosError as unknown as jest.Mock).mockReturnValue(true);
    get.mockRejectedValue({ response: { status: 404 } });
    renderFeatured();
    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument());
  });
});
