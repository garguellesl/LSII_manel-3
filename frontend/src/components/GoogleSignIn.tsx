import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { t, useLocale } from '../i18n/locale';
import { googleAuthClient } from '../utils/googleAuthClient';
import './googleSignIn.css';

export function GoogleSignIn({ disabled = false }: { disabled?: boolean }) {
  useLocale();
  const { search } = useLocation();
  const [state, setState] = useState<'loading' | 'enabled' | 'disabled' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const failure = new URLSearchParams(search).get('oauth');

  useEffect(() => {
    const controller = new AbortController();
    void googleAuthClient.available(controller.signal).then(
      (enabled) => {
        if (!controller.signal.aborted) setState(enabled ? 'enabled' : 'disabled');
      },
      () => {
        if (!controller.signal.aborted) setState('error');
      }
    );
    return () => controller.abort();
  }, [attempt]);

  const message = failure
    ? failure === 'existing_account'
      ? t('account.googleExistingAccount')
      : failure === 'invalid_identity'
        ? t('account.googleInvalidIdentity')
        : t('account.googleFailed')
    : '';

  return (
    <>
      {message && (
        <p className="auth-error" role="alert">
          {message}
        </p>
      )}
      {state === 'loading' && (
        <p className="google-sign-in-status" role="status">
          {t('account.googleLoading')}
        </p>
      )}
      {state === 'error' && (
        <div className="google-sign-in-status" role="status">
          <p>{t('account.googleUnavailable')}</p>
          <button
            type="button"
            className="google-sign-in-retry"
            onClick={() => {
              setState('loading');
              setAttempt((value) => value + 1);
            }}
          >
            {t('account.googleRetry')}
          </button>
        </div>
      )}
      {state === 'enabled' && (
        <a
          className="google-sign-in"
          href={googleAuthClient.startUrl()}
          aria-disabled={disabled || undefined}
          onClick={(event) => {
            if (disabled) event.preventDefault();
          }}
        >
          {t('account.continueWithGoogle')}
        </a>
      )}
    </>
  );
}
