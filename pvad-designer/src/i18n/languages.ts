/** Language constants without i18next side effects, safe to import from any component. */
export const SUPPORTED_LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'ar'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const RTL_LANGUAGES: SupportedLanguage[] = ['ar'];
