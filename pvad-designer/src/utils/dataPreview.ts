import type { PageSettings, SimpleElement } from '@/types';
import { evaluateExpression } from '@/template/expressionEngine';
import { activeSample, bindingRoot, documentValues, resolvePath, substitute } from '@/utils/dataBinding';

const HAS_PLACEHOLDER = /\{\{[^{}]+\}\}/;

/** String fields the server substitutes (as in DocumentContent / DesignLayoutPlanner). */
const VALUE_FIELDS = ['content', 'htmlContent', 'fieldLabel', 'signatureLabel', 'qrValue', 'barcodeValue',
  'noteTitle', 'noteBody', 'footnoteText', 'href', 'buttonAction'] as const;

export interface DataPreviewContext {
  root: Record<string, unknown>;
  language?: string;
  standard?: string;
}

/** The data the page shows: active sample plus document values, or null when there is no sample. */
export function dataPreviewContext(settings: PageSettings, language?: string): DataPreviewContext | null {
  const sample = activeSample(settings.dataSource);
  if (sample === undefined) return null;
  return { root: bindingRoot(sample, documentValues(settings, language)), language, standard: settings.systemLanguage };
}

export interface DataPreviewElement {
  element: SimpleElement;
  /** The condition evaluates to false for this data. */
  hidden: boolean;
  /** Paths without a value. */
  missing: string[];
}

function withValues(element: SimpleElement, context: DataPreviewContext, extra?: Record<string, unknown>): DataPreviewElement {
  const root = extra ? { ...context.root, ...extra } : context.root;
  const missing: string[] = [];
  let result: SimpleElement = element;
  const apply = (text: string) => {
    const outcome = substitute(text, root, context.language, context.standard);
    missing.push(...outcome.missing);
    return outcome.text;
  };
  for (const key of VALUE_FIELDS) {
    const value = element[key];
    if (typeof value === 'string' && value.includes('{{')) result = { ...result, [key]: apply(value) };
  }
  if (element.cellData?.some(row => row.some(cell => cell.includes('{{'))))
    result = { ...result, cellData: element.cellData.map(row => row.map(cell => apply(cell))) };
  if (element.expression?.trim()) {
    const value = evaluateExpression(element.expression, { data: root, element });
    if (value.isValid && value.value !== undefined && value.value !== null) result = { ...result, content: String(value.value) };
  }
  if (element.type !== 'date' && element.fallbackText && typeof result.content === 'string' && HAS_PLACEHOLDER.test(result.content))
    result = { ...result, content: element.fallbackText };
  let hidden = false;
  if (element.visibleExpression?.trim()) {
    const visible = evaluateExpression(element.visibleExpression, { data: root, element });
    hidden = visible.isValid && !visible.value;
  }
  return { element: result, hidden, missing: [...new Set(missing)] };
}

const entryValues = (item: unknown, index: number): Record<string, unknown> =>
  item && typeof item === 'object' && !Array.isArray(item) ? { ...(item as Record<string, unknown>), index } : { value: item, index };

/**
 * Applies the sample like the server: placeholders, expressions, conditions, fallback text and repetition.
 * The first entry is the element itself (for editing); repeated copies follow (tables grow instead).
 */
export function previewWithData(element: SimpleElement, context: DataPreviewContext | null, options: { keepTemplate?: boolean } = {}): DataPreviewElement[] {
  if (!context) return [{ element, hidden: false, missing: [] }];
  const list = element.repeat?.dataPath ? resolvePath(context.root, element.repeat.dataPath) : undefined;
  if (!element.repeat || !Array.isArray(list)) return [withValues(element, context)];

  if (element.type === 'table' && element.repeat.rowTemplateMode && element.cellData?.length) {
    const rows = element.cellData;
    const header = element.headerRow && rows.length > 1 ? 1 : 0;
    const template = rows[Math.min(header, rows.length - 1)];
    const expandedRows = [
      ...rows.slice(0, header),
      ...list.map((item, index) => template.map(cell => substitute(cell, { ...context.root, ...entryValues(item, index) }, context.language, context.standard).text)),
      ...rows.slice(header + 1),
    ];
    const rowHeight = element.height / rows.length;
    const grown = { ...element, cellData: expandedRows, height: Math.max(rowHeight, rowHeight * expandedRows.length),
      style: element.style && 'rows' in element.style ? { ...element.style, rows: expandedRows.length } : element.style };
    return [withValues(grown, context)];
  }
  // On the page an empty list still shows the element (faded) so it stays editable.
  if (list.length === 0) return options.keepTemplate ? [{ ...withValues(element, context), hidden: true }] : [];
  return list.map((item, index) => withValues({ ...element, y: element.y + element.height * index }, context, entryValues(item, index)));
}
