import { setLocale, t, useLocale } from '../i18n/locale';
import type { Locale } from '../i18n/locale';
const normal = [
  ['es', 'Español'],
  ['ca', 'Català'],
  ['en', 'English'],
];
const party = [
  ['ru', 'Русский'],
  ['eu', 'Euskara'],
  ['gl', 'Galego'],
  ['es-x-andaluz', 'Andaluz'],
  ['ca', 'Català'],
  ['pt', 'Português'],
  ['es-AR', 'Argentino'],
  ['en', 'English'],
];
export function LanguageSelector({ partyMode = false }: { partyMode?: boolean }) {
  const locale = useLocale();
  return (
    <label className="language-selector">
      <span>{t('locale.label')}</span>
      <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
        {(partyMode ? party : normal).map(([value, label]) => (
          <option key={value} value={value} lang={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
