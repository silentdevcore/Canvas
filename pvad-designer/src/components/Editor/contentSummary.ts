import type { TFunction } from 'i18next';
import type { ContentMeta } from '@/utils/contentMeta';

/**
 * Short description of what an entry brings along, e.g. "3 texts · 2 data fields" or
 * "Table 3 × 2". Page kits are described by their format instead.
 */
export function contentSummary(meta: ContentMeta, t: TFunction, limit = 2): string {
  if (meta.entry.kind === 'pageKit' && limit <= 2) {
    return meta.format === 'custom'
      ? t('contentLibrary.formats.custom', { width: meta.size.width, height: meta.size.height })
      : t(`contentLibrary.formats.${meta.format}`);
  }
  if (meta.entry.configurable) return t('contentLibrary.meta.customFields');
  const parts: string[] = [];
  if (meta.table) parts.push(t('contentLibrary.meta.table', { columns: meta.table.columns, rows: meta.table.rows }));
  if (meta.charts) parts.push(t('contentLibrary.meta.chart'));
  if (meta.formFields) parts.push(t('contentLibrary.meta.fields', { count: meta.formFields }));
  if (meta.signatures) parts.push(t('contentLibrary.meta.signatures', { count: meta.signatures }));
  if (meta.texts) parts.push(t('contentLibrary.meta.texts', { count: meta.texts }));
  if (meta.dataFields.length) parts.push(t('contentLibrary.meta.dataFields', { count: meta.dataFields.length }));
  return parts.slice(0, limit).join(' · ');
}
