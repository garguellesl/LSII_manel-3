import { act, fireEvent, render, screen, cleanup } from '@testing-library/react';
import { LanguageSelector } from '../../components/LanguageSelector';
import { catalogues, es } from '../catalogues';
import {
  partyLocales,
  availablePartyLocales,
  setPartyLocaleMode,
  getLocale,
  setLocale,
  setAccountLocale,
  t,
  formatNumber,
  formatDate,
} from '../locale';

afterEach(() => {
  cleanup();
  setPartyLocaleMode(false);
  setLocale('es');
  jest.restoreAllMocks();
});

describe('Party language isolation', () => {
  it.each(partyLocales)('has complete translations and parameters for %s', (locale) => {
    expect(Object.keys(catalogues[locale]).sort()).toEqual(Object.keys(es).sort());
    for (const key of Object.keys(es) as (keyof typeof es)[]) {
      expect(catalogues[locale][key].trim()).not.toBe('');
      expect(catalogues[locale][key].match(/\{\w+\}/g)?.sort() ?? []).toEqual(es[key].match(/\{\w+\}/g)?.sort() ?? []);
      expect(catalogues[locale][key]).not.toMatch(/ZXQ|QXZ|98765/);
    }
  });
  it.each(['ru', 'gl', 'ca', 'pt', 'es-AR', 'en'])(
    'can start randomly in %s and formats numbers and dates',
    (locale) => {
      const index = ['ru', 'gl', 'ca', 'pt', 'es-AR', 'en'].indexOf(locale);
      jest.spyOn(Math, 'random').mockReturnValue((index + 0.1) / 6);
      setPartyLocaleMode(true);
      expect(getLocale()).toBe(locale);
      expect(formatNumber(1234)).toBeTruthy();
      expect(formatDate('2026-11-30')).toBeTruthy();
    }
  );
  it('limits the random pool to the visible languages, including its upper boundary', () => {
    expect(availablePartyLocales).toEqual(['ru', 'gl', 'ca', 'pt', 'es-AR', 'en']);
    jest.spyOn(Math, 'random').mockReturnValue(0.999999);
    setPartyLocaleMode(true);
    expect(getLocale()).toBe('en');
  });
  it('keeps party selection through account changes and restores Catalan on exit', () => {
    setAccountLocale({ id: 99901, preferredLanguage: 'en' });
    setLocale('en');
    setPartyLocaleMode(true);
    setLocale('gl');
    setAccountLocale({ id: 99902, preferredLanguage: 'es' });
    expect(getLocale()).toBe('gl');
    setPartyLocaleMode(true);
    expect(getLocale()).toBe('gl');
    expect(localStorage.getItem('protube.locale.99901')).toBe('en');
    setPartyLocaleMode(false);
    expect(getLocale()).toBe('ca');
    expect(localStorage.getItem('protube.locale.99902')).toBe('ca');
    setLocale('ru');
    expect(getLocale()).toBe('ca');
  });
  it('offers six selected party languages and the original three in normal mode', () => {
    setPartyLocaleMode(true);
    const { rerender } = render(<LanguageSelector partyMode />);
    expect(screen.getAllByRole('option').map((option) => (option as HTMLOptionElement).value)).toEqual([
      'ru',
      'gl',
      'ca',
      'pt',
      'es-AR',
      'en',
    ]);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'gl' } });
    expect(t('party.recommended')).toBe('Catálogo recomendado');
    act(() => setLocale('es'));
    expect(getLocale()).toBe('gl');
    act(() => setPartyLocaleMode(false));
    rerender(<LanguageSelector />);
    expect(screen.getAllByRole('option').map((option) => (option as HTMLOptionElement).value)).toEqual([
      'es',
      'ca',
      'en',
    ]);
    expect(screen.getByRole('combobox')).toHaveValue('ca');
  });
});
