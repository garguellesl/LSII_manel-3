import type { PartyLocale } from './i18n/locale';

// Add the IDs returned by the authenticated upload API, in display order.
// Empty collections stay hidden. Never put local file paths or fake IDs here.
export const partyVideoIds: Record<PartyLocale, readonly number[]> = {
  ru: [85, 92, 91],
  eu: [],
  gl: [86, 82, 87],
  'es-x-andaluz': [],
  ca: [89, 90, 104],
  pt: [97, 96, 105],
  'es-AR': [98, 99, 100],
  en: [88, 103, 102],
};
