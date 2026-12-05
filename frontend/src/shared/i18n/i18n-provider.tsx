'use client';

import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';

import i18n from './config';

/**
 * Client provider that makes i18next available to the whole app and keeps the
 * <html lang> attribute in sync with the active language. Language detection
 * (cookie -> localStorage -> navigator) happens in `config.ts`; switching is
 * handled by the LanguageSwitcher and persists to the cookie.
 *
 * `initialLanguage` is the language the SERVER resolved from the `retrieva_lang` cookie (the browser
 * language detector can't run during SSR, so without this the server renders `en` while the client
 * hydrates in the cookie language → a text hydration mismatch, React #418). Aligning i18n to it BEFORE
 * the first paint makes SSR and the client agree. Resources are bundled, so changeLanguage is effectively
 * synchronous. (Single shared i18n instance — fine for this self-hosted, low-concurrency app.)
 */
export function I18nProvider({
  children,
  initialLanguage,
}: {
  children: React.ReactNode;
  initialLanguage?: string;
}) {
  if (initialLanguage && i18n.language !== initialLanguage) {
    void i18n.changeLanguage(initialLanguage);
  }

  useEffect(() => {
    const applyLang = (lng: string) => {
      if (typeof document !== 'undefined') {
        document.documentElement.lang = (lng || 'en').slice(0, 2);
      }
    };
    applyLang(i18n.resolvedLanguage || i18n.language || 'en');
    i18n.on('languageChanged', applyLang);
    return () => {
      i18n.off('languageChanged', applyLang);
    };
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
