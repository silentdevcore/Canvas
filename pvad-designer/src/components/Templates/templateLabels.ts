import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { TemplateFacts } from '@/features/templates/catalog';

/** "A4 portrait", "16:9", or the orientation alone for other sizes. */
export function useFormatLabel() {
  const { t } = useTranslation('gallery');
  return useCallback((facts: TemplateFacts) => {
    if (facts.size === '16:9') return t('formats.widescreenSize');
    const orientation = t(`formats.${facts.format}`);
    return facts.size ? t('formats.sized', { size: facts.size, orientation }) : orientation;
  }, [t]);
}

/** Language names in the interface language, e.g. "Englisch". */
export function useLanguageNames() {
  const { i18n } = useTranslation();
  return useCallback((codes: readonly string[]) => {
    let names: Intl.DisplayNames | null = null;
    try { names = new Intl.DisplayNames([i18n.language], { type: 'language' }); } catch { names = null; }
    return codes.map(code => names?.of(code) ?? code).join(', ');
  }, [i18n.language]);
}

/** Relative time ("2 days ago") for recent dates, otherwise a localized date. */
export function useRelativeTime() {
  const { i18n } = useTranslation();
  return useCallback((iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const seconds = (date.getTime() - Date.now()) / 1000;
    const absolute = Math.abs(seconds);
    const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [['minute', 60], ['hour', 3600], ['day', 86400]];
    if (absolute < 7 * 86400) {
      const formatter = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' });
      if (absolute < 60) return formatter.format(0, 'minute');
      const [unit, size] = [...steps].reverse().find(([, value]) => absolute >= value) ?? steps[0];
      return formatter.format(Math.round(seconds / size), unit);
    }
    return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(date);
  }, [i18n.language]);
}
