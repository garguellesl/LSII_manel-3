import { getLocale } from '../i18n/locale';

const messages = {
  es: {
    title: '¡Rick Roll!',
    description: 'Una broma del modo fiesta. Después continuará el vídeo que has elegido.',
    skip: 'Saltar broma',
    play: 'Reproducir broma',
    blocked: 'Pulsa Reproducir broma para empezar, o sáltala para continuar.',
  },
  ca: {
    title: 'Rick Roll!',
    description: 'Una broma del mode festa. Després continuarà el vídeo que has triat.',
    skip: 'Salta la broma',
    play: 'Reprodueix la broma',
    blocked: 'Prem Reprodueix la broma per començar, o salta-la per continuar.',
  },
  en: {
    title: 'Rick Roll!',
    description: 'A party mode prank. Your chosen video will continue afterwards.',
    skip: 'Skip prank',
    play: 'Play prank',
    blocked: 'Press Play prank to start, or skip it to continue.',
  },
};

export const partyMessages = () => messages[getLocale()];
