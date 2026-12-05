// Side-effect-free i18n constants, safe to import from SERVER components (the root layout reads the
// language cookie during SSR). Kept separate from `config.ts`, which initializes i18next with the
// browser LanguageDetector at module load — importing that server-side breaks the build.

export const SUPPORTED_LANGUAGES = ['en', 'fr'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** Cookie/localStorage key the active language is persisted under. */
export const LANGUAGE_STORAGE_KEY = 'retrieva_lang';
