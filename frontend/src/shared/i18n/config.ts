import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import fr from './locales/fr.json';
import { SUPPORTED_LANGUAGES, LANGUAGE_STORAGE_KEY } from './constants';

// Re-exported for compatibility; the canonical (side-effect-free) home is ./constants, which the server
// layout imports — importing THIS module server-side runs the browser-detector init and breaks the build.
export { SUPPORTED_LANGUAGES, LANGUAGE_STORAGE_KEY };
export type { SupportedLanguage } from './constants';

if (!i18n.isInitialized) {
  void i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        fr: { translation: fr },
      },
      fallbackLng: 'en',
      supportedLngs: SUPPORTED_LANGUAGES as unknown as string[],
      // strip region (e.g. fr-FR -> fr) so the navigator detector matches our keys
      load: 'languageOnly',
      interpolation: { escapeValue: false },
      detection: {
        order: ['cookie', 'localStorage', 'navigator'],
        lookupCookie: LANGUAGE_STORAGE_KEY,
        lookupLocalStorage: LANGUAGE_STORAGE_KEY,
        caches: ['cookie', 'localStorage'],
      },
      react: { useSuspense: false },
    });
}

export default i18n;
