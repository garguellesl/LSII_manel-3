import { t, useLocale } from '../i18n/locale';
import type { TranslationKey } from '../i18n/catalogues';
import { useVoiceSearch } from '../useVoiceSearch';
import type { VoiceErrorCode } from '../useVoiceSearch';
import React from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  partyMode?: boolean;
}

const voiceErrorMessages: Record<VoiceErrorCode, TranslationKey> = {
  unsupported: 'catalogue.voiceSearchUnsupported',
  'not-allowed': 'catalogue.voiceSearchNotAllowed',
  'no-speech': 'catalogue.voiceSearchNoSpeech',
  'audio-capture': 'catalogue.voiceSearchAudioCapture',
  network: 'catalogue.voiceSearchNetwork',
  failed: 'catalogue.voiceSearchFailed',
};

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  partyMode = false,
  placeholder = t('catalogue.searchVideosByTitleOrDescription'),
}) => {
  useLocale();
  // Final dictation only fills the editable query; the user can correct it before searching.
  const voice = useVoiceSearch(onChange);

  // Escape cancels an active dictation and discards its result without clearing typed text.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Escape' && voice.listening) {
      event.preventDefault();
      voice.cancel();
    }
  };

  return (
    <form
      role="search"
      className="search-bar-form"
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={handleKeyDown}
    >
      <div className="search-bar-container">
        <input
          type="search"
          role="searchbox"
          className={partyMode ? 'search-input search-input--party' : 'search-input'}
          placeholder={placeholder}
          aria-label={t('catalogue.searchVideosByTitleOrDescriptionMessage')}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button
            type="button"
            className="search-clear-button"
            aria-label={t('catalogue.clearSearch')}
            onClick={() => onChange('')}
          >
            ×
          </button>
        )}
        <button
          type="button"
          className={voice.listening ? 'search-voice-button search-voice-button--active' : 'search-voice-button'}
          aria-label={voice.listening ? t('catalogue.voiceSearchStop') : t('catalogue.voiceSearch')}
          onClick={() => (voice.listening ? voice.stop() : voice.start())}
        >
          <svg className="search-voice-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z" />
          </svg>
        </button>
      </div>
      <div className="search-voice-messages">
        {/* Always mounted so the announcement fires when listening starts. Partial text stays
            visual only, so it never reaches the screen reader or triggers a search. */}
        <p role="status" className="search-voice-status">
          {voice.listening ? t('catalogue.voiceSearchListening') : ''}
        </p>
        {voice.listening && voice.interim && (
          <p className="search-voice-interim" aria-hidden="true">
            {voice.interim}
          </p>
        )}
        {voice.error && (
          <p role="alert" className="search-voice-error">
            {t(voiceErrorMessages[voice.error])}
          </p>
        )}
      </div>
    </form>
  );
};

export default SearchBar;
