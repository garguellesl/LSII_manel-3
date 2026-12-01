import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocale } from './i18n/locale';
import type { Locale } from './i18n/locale';

// Minimal shape of the Web Speech API recognition object (not in every TypeScript DOM lib).
type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionConstructor = new () => Recognition;

// Stable codes; the UI maps them to translated messages.
export type VoiceErrorCode = 'unsupported' | 'not-allowed' | 'no-speech' | 'audio-capture' | 'network' | 'failed';

// Recognition language for every UI locale, including the party locales. Andalusian has no
// dedicated recogniser code, so it uses Castilian Spanish.
export const SPEECH_LANGUAGES: Record<Locale, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  en: 'en-US',
  ru: 'ru-RU',
  eu: 'eu-ES',
  gl: 'gl-ES',
  pt: 'pt-PT',
  'es-x-andaluz': 'es-ES',
  'es-AR': 'es-AR',
};

export function getRecognitionConstructor(): RecognitionConstructor | null {
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

// Browser errors that mean "not available" or "the user did not speak", mapped to our codes.
function mapError(error: string): VoiceErrorCode | null {
  switch (error) {
    case 'aborted':
      return null; // The user cancelled: not an error to show.
    case 'not-allowed':
    case 'service-not-allowed':
      return 'not-allowed';
    case 'no-speech':
      return 'no-speech';
    case 'audio-capture':
      return 'audio-capture';
    case 'network':
      return 'network';
    default:
      return 'failed';
  }
}

/**
 * Explicit, user-started speech recognition (RF-15).
 * Recognition starts only from start(); partial results update `interim` for display and never
 * reach onFinal; only the final transcript is passed to onFinal, so the caller decides what
 * to do with it. Typed search is never disabled by an error here.
 */
export function useVoiceSearch(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<VoiceErrorCode | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const finalHandler = useRef(onFinal);

  useEffect(() => {
    finalHandler.current = onFinal;
  }, [onFinal]);

  // Abort any recognition still running when the component goes away.
  useEffect(() => {
    return () => {
      recognition.current?.abort();
      recognition.current = null;
    };
  }, []);

  const start = useCallback(() => {
    const Constructor = getRecognitionConstructor();
    if (!Constructor) {
      setError('unsupported');
      return;
    }
    recognition.current?.abort();
    const instance = new Constructor();
    instance.lang = SPEECH_LANGUAGES[getLocale()];
    instance.interimResults = true;
    instance.continuous = false;
    instance.maxAlternatives = 1;
    instance.onresult = (event) => {
      let finalText = '';
      let pending = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else pending += result[0].transcript;
      }
      if (finalText.trim()) {
        setInterim('');
        finalHandler.current(finalText.trim());
      } else {
        setInterim(pending);
      }
    };
    instance.onerror = (event) => {
      setError(mapError(event.error));
    };
    instance.onend = () => {
      if (recognition.current === instance) recognition.current = null;
      setListening(false);
      setInterim('');
    };
    try {
      instance.start();
      recognition.current = instance;
      setError(null);
      setInterim('');
      setListening(true);
    } catch {
      setError('failed');
      setListening(false);
    }
  }, []);

  // Ends listening but keeps what was recognised (the browser delivers the final result).
  const stop = useCallback(() => {
    recognition.current?.stop();
  }, []);

  // Cancels listening and discards the result.
  const cancel = useCallback(() => {
    recognition.current?.abort();
    recognition.current = null;
    setListening(false);
    setInterim('');
  }, []);

  return {
    supported: getRecognitionConstructor() !== null,
    listening,
    interim,
    error,
    start,
    stop,
    cancel,
  };
}
