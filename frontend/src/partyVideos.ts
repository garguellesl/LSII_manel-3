import type { PartyLocale } from './i18n/locale';

// Add the IDs returned by the authenticated upload API, in display order.
// Empty collections stay hidden. Never put local file paths or fake IDs here.
export const partyVideoIds: Record<PartyLocale, readonly number[]> = {
  ru: [],
  eu: [],
  gl: [],
  'es-x-andaluz': [],
  ca: [],
  pt: [],
  'es-AR': [],
  en: [],
};
