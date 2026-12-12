import type { Page, PageSettings, SimpleElement } from '@/types';
import { DEFAULT_PAGE_SETTINGS } from '@/store';
import {
  bindingRoot, deriveFields, documentValues, entryFields, formatValue, localize, migrateDataBinding, placeholderFormat,
  substitute, validateData, withPlaceholderFormat,
} from '@/utils/dataBinding';

const sample = {
  product: { name: { de: 'Beratung', en: 'Consulting' }, price: 1284.5, date: '2026-03-14', active: true },
  items: [{ label: { de: 'Lizenz', en: 'License' }, qty: 2 }],
};
const text = (id: string, content: string, extra: Partial<SimpleElement> = {}): SimpleElement => ({ id, type: 'text', x: 0, y: 0, width: 10, height: 10, content, ...extra });

describe('data binding', () => {
  it('localizes translated values with fallback to the standard language', () => {
    expect(localize(sample.product.name, 'en-GB', 'de')).toBe('Consulting');
    expect(localize(sample.product.name, 'ar', 'de')).toBe('Beratung');
    expect(localize('plain', 'en', 'de')).toBe('plain');
  });

  it('formats like the server for German and English', () => {
    expect(formatValue(1284.5, 'currency', 'EUR', 'de')).toMatch(/^1\.284,50\s€$/);
    expect(formatValue(1284.5, 'currency', 'EUR', 'en')).toBe('€1,284.50');
    expect(formatValue('2026-03-14', 'date', 'dd.MM.yyyy', 'en')).toBe('14.03.2026');
    expect(formatValue(1284.5, 'number', '1', 'de')).toBe('1.284,5');
    expect(formatValue('Consulting', 'upper', undefined, 'en')).toBe('CONSULTING');
  });

  it('substitutes placeholders and reports missing values and translations per language', () => {
    const root = bindingRoot(sample, { subject: 'Angebot' });
    expect(substitute('{{product.name}} – {{doc.subject}}', root, 'en', 'de').text).toBe('Consulting – Angebot');
    const arabic = substitute('{{product.name}} {{customer.vatId}}', root, 'ar', 'de');
    expect(arabic).toEqual({ text: 'Beratung {{customer.vatId}}', missing: ['customer.vatId'], untranslated: ['product.name'], wrongType: [] });
    expect(substitute('{{product.name | currency:EUR}}', root, 'en', 'de').wrongType).toEqual(['product.name']);
  });

  it('reads and rewrites the format of all placeholders', () => {
    expect(placeholderFormat('{{a | currency:EUR}} {{b | currency:EUR}}')).toBe('currency:EUR');
    expect(placeholderFormat('{{a}} {{b | upper}}')).toBeUndefined();
    expect(withPlaceholderFormat('Sum: {{a}} / {{b | upper}}', 'number:2')).toBe('Sum: {{a | number:2}} / {{b | number:2}}');
    expect(withPlaceholderFormat('{{a | upper}}', '')).toBe('{{a}}');
  });

  it('derives typed fields, lists and translatable text from a sample and keeps settings', () => {
    const fields = deriveFields(sample, [{ path: 'product.price', type: 'number', translatable: false }]);
    expect(fields).toEqual([
      { path: 'items[]', type: 'list' },
      { path: 'items[].label', type: 'text', translatable: true },
      { path: 'items[].qty', type: 'number' },
      { path: 'product', type: 'object' },
      { path: 'product.active', type: 'boolean' },
      { path: 'product.date', type: 'date' },
      { path: 'product.name', type: 'text', translatable: true },
      { path: 'product.price', type: 'number', translatable: false },
    ]);
    expect(entryFields(fields, 'items[]').map(field => field.path)).toEqual(['label', 'qty']);
  });

  it('migrates document values to doc. and dead text bindings to placeholders', () => {
    const settings = { ...DEFAULT_PAGE_SETTINGS, customProperties: [{ name: 'Subject', value: 'x', type: 'text' }],
      localizedProperties: [{ key: 'GREETING', scope: 'global', localizedValues: { de: 'Hallo' } }] } as PageSettings;
    const pages: Page[] = [{ id: 'p', elements: [
      text('a', '{{Subject}} {{GREETING | upper}} {{product.name}}'),
      text('b', '', { binding: 'customer.name' }),
      { id: 'd', type: 'date', x: 0, y: 0, width: 1, height: 1, binding: 'invoice.date', dateMode: 'binding' },
    ] }];
    const result = migrateDataBinding(pages, [], settings);
    expect(result.changed).toBe(true);
    expect(result.pages[0].elements[0].content).toBe('{{doc.Subject}} {{doc.GREETING | upper}} {{product.name}}');
    expect(result.pages[0].elements[1]).toMatchObject({ content: '{{customer.name}}' });
    expect(result.pages[0].elements[1].binding).toBeUndefined();
    expect(result.pages[0].elements[2]).toBe(pages[0].elements[2]);
    expect(migrateDataBinding(result.pages, [], settings).changed).toBe(false);
  });

  it('offers document values and validates per language with element overrides', () => {
    const settings = { ...DEFAULT_PAGE_SETTINGS, systemLanguage: 'de',
      localizedProperties: [{ key: 'TITLE', scope: 'global', localizedValues: { de: 'Rechnung', en: 'Invoice' } }],
      dataSource: { fields: [], samples: [{ name: 'S', data: sample }], activeSample: 0 } } as PageSettings;
    expect(documentValues(settings, 'en')).toEqual({ TITLE: 'Invoice' });
    const pages: Page[] = [{ id: 'p', elements: [
      text('a', '{{product.name}}', { dataOverrides: { en: { content: '{{product.sku}}' } } }),
      text('r', '{{qty}}', { repeat: { dataPath: 'items', templateId: 'r' } }),
    ] }];
    const issues = validateData(pages, [], settings, ['de', 'en', 'ar']);
    expect(issues.map(issue => `${issue.language}:${issue.kind}:${issue.path}`).sort())
      .toEqual(['ar:untranslated:product.name', 'en:missing:product.sku']);
  });
});
