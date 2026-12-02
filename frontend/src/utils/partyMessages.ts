import { getLocale, type Locale } from '../i18n/locale';

type InterludeMessages = { title: string; description: string; skip: string; play: string; blocked: string };

const messages: Record<Locale, InterludeMessages> = {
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
  ru: {
    title: 'Рикролл!',
    description: 'Шутка режима вечеринки. Затем продолжится выбранное видео.',
    skip: 'Пропустить шутку',
    play: 'Включить шутку',
    blocked: 'Нажмите «Включить шутку» или пропустите её, чтобы продолжить.',
  },
  eu: {
    title: 'Rick Roll!',
    description: 'Festa moduko txantxa bat. Ondoren, aukeratu duzun bideoak jarraituko du.',
    skip: 'Saltatu txantxa',
    play: 'Erreproduzitu txantxa',
    blocked: 'Sakatu «Erreproduzitu txantxa» hasteko, edo saltatu aurrera jarraitzeko.',
  },
  gl: {
    title: 'Rick Roll!',
    description: 'Unha broma do modo festa. Despois continuará o vídeo que escolliches.',
    skip: 'Saltar a broma',
    play: 'Reproducir a broma',
    blocked: 'Preme «Reproducir a broma» para comezar, ou sáltaa para continuar.',
  },
  'es-x-andaluz': {
    title: '¡Rick Roll, miarma!',
    description: 'Una bromita del modo fiesta. Después sigue el vídeo que has elegido.',
    skip: 'Saltarse la broma',
    play: 'Dale a la broma',
    blocked: 'Dale a reproducir la broma, o sáltala para seguir.',
  },
  pt: {
    title: 'Rick Roll!',
    description: 'Uma brincadeira do modo festa. Depois, o vídeo que escolheste continuará.',
    skip: 'Saltar a brincadeira',
    play: 'Reproduzir a brincadeira',
    blocked: 'Carrega em «Reproduzir a brincadeira» para começar, ou salta para continuar.',
  },
  'es-AR': {
    title: '¡Rick Roll, che!',
    description: 'Una broma del modo fiesta. Después sigue el video que elegiste.',
    skip: 'Saltá la broma',
    play: 'Reproducí la broma',
    blocked: 'Tocá «Reproducí la broma» para empezar, o saltala para continuar.',
  },
};

export const partyMessages = () => messages[getLocale()];
