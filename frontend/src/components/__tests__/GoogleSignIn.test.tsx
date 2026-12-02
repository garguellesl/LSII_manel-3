import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GoogleSignIn } from '../GoogleSignIn';
import { googleAuthClient } from '../../utils/googleAuthClient';
import { setLocale } from '../../i18n/locale';

jest.mock('../../utils/googleAuthClient', () => ({
  googleAuthClient: { available: jest.fn(), startUrl: () => '/oauth2/authorization/google' },
}));
const available = googleAuthClient.available as jest.MockedFunction<typeof googleAuthClient.available>;
const page = (path = '/login', disabled = false) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <GoogleSignIn disabled={disabled} />
    </MemoryRouter>
  );

describe('Google sign-in', () => {
  beforeEach(() => {
    setLocale('es');
    available.mockReset();
    available.mockResolvedValue(true);
  });

  it('announces loading and offers a real navigation link only when enabled', async () => {
    let resolve!: (value: boolean) => void;
    available.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      })
    );
    page();
    expect(screen.getByRole('status')).toHaveTextContent('Comprobando acceso con Google');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await act(async () => resolve(true));
    expect(await screen.findByRole('link', { name: 'Continuar con Google' })).toHaveAttribute(
      'href',
      '/oauth2/authorization/google'
    );
  });

  it('offers no Google control when the provider is disabled', async () => {
    available.mockResolvedValue(false);
    page('/register');
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('keeps a recoverable message and retries an availability error', async () => {
    available.mockRejectedValueOnce(new Error('offline'));
    page();
    expect(await screen.findByRole('button', { name: 'Reintentar Google' })).toBeEnabled();
    expect(screen.getByRole('status')).toHaveTextContent('Puedes entrar con email y contraseña');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar Google' }));
    expect(await screen.findByRole('link', { name: 'Continuar con Google' })).toBeInTheDocument();
    expect(available).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['existing_account', 'Usa su método de acceso original'],
    ['invalid_identity', 'No se ha podido validar tu cuenta'],
    ['failed', 'No se ha completado el acceso'],
    ['private-provider-message', 'No se ha completado el acceso'],
  ])('shows a safe message for %s without echoing provider details', async (code, message) => {
    available.mockResolvedValue(false);
    page(`/login?oauth=${code}`);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('alert')).not.toHaveTextContent('private-provider-message');
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('prevents Google navigation while the local login is pending', async () => {
    page('/login', true);
    const link = await screen.findByRole('link', { name: 'Continuar con Google' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(fireEvent.click(link)).toBe(false);
  });

  it.each([
    ['en', 'Continue with Google'],
    ['ca', 'Continua amb Google'],
  ] as const)('uses the selected %s locale', async (locale, label) => {
    setLocale(locale);
    page();
    expect(await screen.findByRole('link', { name: label })).toBeInTheDocument();
  });

  it('cancels the availability request when the form unmounts', async () => {
    available.mockReturnValue(new Promise(() => {}));
    const rendered = page();
    const signal = available.mock.calls[0][0];
    rendered.unmount();
    expect(signal?.aborted).toBe(true);
  });
});
