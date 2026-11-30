import { fireEvent, render, screen } from '@testing-library/react';
import { AppearanceControls } from '../AppearanceControls';
import { CONTRAST_STORAGE_KEY, THEME_STORAGE_KEY } from '../../utils/theme';

describe('AppearanceControls', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.bsTheme;
    delete document.documentElement.dataset.contrast;
  });

  it('starts dark and exposes an enabled party button that requests activation', () => {
    const toggleParty = jest.fn();
    render(<AppearanceControls onToggleParty={toggleParty} />);
    expect(screen.getByRole('group', { name: 'Apariencia y experiencia' })).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Modo oscuro' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle).toHaveTextContent('Oscuro');
    const party = screen.getByRole('button', { name: 'Modo fiesta' });
    expect(party).toBeEnabled();
    expect(party).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(party);
    expect(toggleParty).toHaveBeenCalledTimes(1);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.length).toBe(0);
  });

  it('offers normal mode and hides appearance options only during the party', () => {
    const toggleParty = jest.fn();
    const { rerender } = render(<AppearanceControls partyMode onToggleParty={toggleParty} />);
    const normal = screen.getByRole('button', { name: 'Modo normal' });
    expect(normal).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Modo oscuro' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Alto contraste' })).not.toBeInTheDocument();
    fireEvent.click(normal);
    expect(toggleParty).toHaveBeenCalledTimes(1);
    rerender(<AppearanceControls partyMode={false} onToggleParty={toggleParty} />);
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Alto contraste' })).toBeVisible();
  });

  it('toggles both ways, persists the choice and recovers it on the next mount', () => {
    const page = render(<AppearanceControls />);
    const toggle = screen.getByRole('button', { name: 'Modo oscuro' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveTextContent('Claro');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent('Oscuro');
    fireEvent.click(toggle);
    page.unmount();
    delete document.documentElement.dataset.theme;
    render(<AppearanceControls />);
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles high contrast with a pressed state, persists it and follows the system preference when unset', () => {
    const page = render(<AppearanceControls />);
    const contrast = screen.getByRole('button', { name: 'Alto contraste' });
    expect(contrast).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement).toHaveAttribute('data-contrast', 'standard');
    fireEvent.click(contrast);
    expect(contrast).toHaveAttribute('aria-pressed', 'true');
    expect(contrast).toHaveTextContent('Contraste alto: activado');
    expect(document.documentElement).toHaveAttribute('data-contrast', 'high');
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBe('high');
    fireEvent.click(contrast);
    expect(localStorage.getItem(CONTRAST_STORAGE_KEY)).toBe('standard');
    page.unmount();

    localStorage.clear();
    delete document.documentElement.dataset.contrast;
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    render(<AppearanceControls />);
    expect(screen.getByRole('button', { name: 'Alto contraste' })).toHaveAttribute('aria-pressed', 'true');
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('preserves an early applied preference and works when persistence is denied', () => {
    document.documentElement.dataset.theme = 'light';
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('unavailable');
    });
    render(<AppearanceControls />);
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toHaveTextContent('Claro');
    fireEvent.click(screen.getByRole('button', { name: 'Modo oscuro' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});
