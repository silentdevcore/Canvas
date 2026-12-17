import type { PageSettings } from '@/store';

type LanguageSettings = Pick<PageSettings, 'targetLanguage' | 'activeLanguages' | 'systemLanguage'>;

const primary = (tag: string) => tag.trim().toLowerCase().split(/[-_]/)[0];

/**
 * The language a document is previewed and exported in (the PDF's /Lang).
 * An explicit export language wins. The language tab only counts for a multilingual
 * document and only when it is one of its languages; a single-language document keeps
 * its own language, whatever the browser or the interface is set to.
 */
export function documentOutputLanguage(
  settings: Partial<LanguageSettings>,
  previewLanguage?: string | null,
  browserLanguage: string = typeof navigator === 'undefined' ? 'en' : navigator.language,
): string {
  if (settings.targetLanguage) return settings.targetLanguage;
  const languages = settings.activeLanguages ?? [];
  if (previewLanguage && languages.length > 1) {
    const match = languages.find(language => primary(language) === primary(previewLanguage));
    if (match) return match;
  }
  return settings.systemLanguage || previewLanguage || browserLanguage;
}
