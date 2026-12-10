import { getLocale, type Locale } from '../i18n/locale';

type Messages = {
  volume: string;
  charge: string;
  hint: string;
  mute: string;
  unmute: string;
  seek: string;
  fullscreen: string;
  exitFullscreen: string;
  fullscreenFailed: string;
  close: string;
};

const es: Messages = {
  volume: 'Volumen',
  charge: 'Mantén pulsado y suelta para lanzar',
  hint: 'Lanza la bola para subir el volumen.',
  mute: 'Silenciar',
  unmute: 'Activar sonido',
  seek: 'Posición del vídeo',
  fullscreen: 'Pantalla completa',
  exitFullscreen: 'Salir de pantalla completa',
  fullscreenFailed: 'No se ha podido activar la pantalla completa.',
  close: 'Cerrar volumen',
};

const messages: Record<Locale, Messages> = {
  es,
  'es-AR': es,
  'es-x-andaluz': es,
  ca: {
    volume: 'Volum',
    charge: 'Mantén premut i deixa anar per llançar',
    hint: 'Llança la bola per pujar el volum.',
    mute: 'Silencia',
    unmute: 'Activa el so',
    seek: 'Posició del vídeo',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Surt de pantalla completa',
    fullscreenFailed: 'No s’ha pogut activar la pantalla completa.',
    close: 'Tanca el volum',
  },
  en: {
    volume: 'Volume',
    charge: 'Hold and release to launch',
    hint: 'Launch the ball to turn up the volume.',
    mute: 'Mute',
    unmute: 'Unmute',
    seek: 'Video position',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit fullscreen',
    fullscreenFailed: 'Could not enter fullscreen.',
    close: 'Close volume',
  },
  gl: {
    volume: 'Volume',
    charge: 'Mantén premido e solta para lanzar',
    hint: 'Lanza a bóla para subir o volume.',
    mute: 'Silenciar',
    unmute: 'Activar son',
    seek: 'Posición do vídeo',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Saír da pantalla completa',
    fullscreenFailed: 'Non se puido activar a pantalla completa.',
    close: 'Pechar volume',
  },
  pt: {
    volume: 'Volume',
    charge: 'Mantém premido e solta para lançar',
    hint: 'Lança a bola para aumentar o volume.',
    mute: 'Silenciar',
    unmute: 'Ativar som',
    seek: 'Posição do vídeo',
    fullscreen: 'Ecrã inteiro',
    exitFullscreen: 'Sair do ecrã inteiro',
    fullscreenFailed: 'Não foi possível ativar o ecrã inteiro.',
    close: 'Fechar volume',
  },
  ru: {
    volume: 'Громкость',
    charge: 'Удерживайте и отпустите для запуска',
    hint: 'Запустите шарик, чтобы увеличить громкость.',
    mute: 'Выключить звук',
    unmute: 'Включить звук',
    seek: 'Позиция видео',
    fullscreen: 'Полный экран',
    exitFullscreen: 'Выйти из полного экрана',
    fullscreenFailed: 'Не удалось включить полный экран.',
    close: 'Закрыть громкость',
  },
  eu: {
    volume: 'Bolumena',
    charge: 'Eutsi sakatuta eta askatu jaurtitzeko',
    hint: 'Jaurti bola bolumena igotzeko.',
    mute: 'Isilarazi',
    unmute: 'Aktibatu soinua',
    seek: 'Bideoaren posizioa',
    fullscreen: 'Pantaila osoa',
    exitFullscreen: 'Irten pantaila osotik',
    fullscreenFailed: 'Ezin izan da pantaila osoa aktibatu.',
    close: 'Itxi bolumena',
  },
};

export const partyVolumeMessages = () => messages[getLocale()];
