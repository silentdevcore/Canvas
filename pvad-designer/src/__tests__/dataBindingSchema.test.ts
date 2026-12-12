import type { DataSource, Page, PageSettings, SimpleElement } from '@/types';
import { DEFAULT_PAGE_SETTINGS } from '@/store';
import {
  examplesFromJsonSchema, fieldsFromJsonSchema, fitsType, formatOf, jsonSchemaOf, removeDataField, renameDataField,
  sampleFromFields, validateData, withFormatFor,
} from '@/utils/dataBinding';

const text = (id: string, content: string, extra: Partial<SimpleElement> = {}): SimpleElement => ({ id, type: 'text', x: 0, y: 0, width: 10, height: 10, content, ...extra });
const source = (data: unknown, fields: DataSource['fields']): DataSource => ({ fields, samples: [{ name: 'A', data }], activeSample: 0 });

describe('data schema', () => {
  it('checks values against the field types like the server', () => {
    expect(fitsType(12.5, 'number')).toBe(true);
    expect(fitsType('12.5', 'number')).toBe(true);
    expect(fitsType('zwölf', 'number')).toBe(false);
    expect(fitsType(true, 'number')).toBe(false);
    expect(fitsType('2026-03-14', 'date')).toBe(true);
    expect(fitsType(3, 'date')).toBe(false);
    expect(fitsType('yes', 'boolean')).toBe(false);
    expect(fitsType({ de: '3', en: 'drei' }, 'number')).toBe(false);
  });

  it('reports schema type mismatches and repeat sources that are not lists', () => {
    const settings: PageSettings = { ...DEFAULT_PAGE_SETTINGS, systemLanguage: 'de', dataSource: source(
      { customer: { name: 'Muster', since: 'gestern' }, items: 'none' },
      [{ path: 'customer.name', type: 'text' }, { path: 'customer.since', type: 'date' }, { path: 'items[]', type: 'list' }]) };
    const pages: Page[] = [{ id: 'p', elements: [text('a', '{{customer.name}} {{customer.since}}'), text('r', '{{qty}}', { repeat: { dataPath: 'items', templateId: 'r' } })] }];
    const issues = validateData(pages, [], settings, ['de']).map(issue => `${issue.kind}:${issue.path}`).sort();
    expect(issues).toEqual(['list:items', 'type:customer.since']);
  });

  it('renames a field in the schema, every sample, placeholders, expressions and repeated entries', () => {
    const data = { customer: { name: 'Muster', vip: true }, items: [{ qty: 2 }, { qty: 3 }] };
    const ds = source(data, [{ path: 'customer', type: 'object' }, { path: 'customer.name', type: 'text' }, { path: 'customer.vip', type: 'boolean' },
      { path: 'items[]', type: 'list' }, { path: 'items[].qty', type: 'number' }]);
    const pages: Page[] = [{ id: 'p', elements: [
      text('a', 'Customer: {{customer.name | upper}}', { visibleExpression: 'customer.vip && "customer" != ""', dataOverrides: { en: { content: 'Customer {{customer.name}}' } } }),
      text('t', '', { type: 'table', cellData: [['Menge'], ['{{qty}}']], headerRow: true, repeat: { dataPath: 'items', templateId: 't', rowTemplateMode: true } }),
      text('other', '{{customerName}} {{qty}}'),
    ] }];

    const renamed = renameDataField(pages, [], ds, 'customer', 'client');
    expect(renamed.path).toBe('client');
    expect(renamed.source.fields.map(field => field.path)).toEqual(['client', 'client.name', 'client.vip', 'items[]', 'items[].qty']);
    expect(renamed.source.samples[0].data).toEqual({ client: { name: 'Muster', vip: true }, items: data.items });
    const [a, , other] = renamed.pages[0].elements;
    // Plain text and string literals keep the word; placeholders and field names in expressions change.
    expect(a.content).toBe('Customer: {{client.name | upper}}');
    expect(a.visibleExpression).toBe('client.vip && "customer" != ""');
    expect(a.dataOverrides?.en.content).toBe('Customer {{client.name}}');
    expect(other.content).toBe('{{customerName}} {{qty}}');

    const entry = renameDataField(renamed.pages, [], renamed.source, 'items[].qty', 'amount');
    expect(entry.source.samples[0].data).toEqual({ client: { name: 'Muster', vip: true }, items: [{ amount: 2 }, { amount: 3 }] });
    expect(entry.pages[0].elements[1].cellData).toEqual([['Menge'], ['{{amount}}']]);
    expect(entry.pages[0].elements[2].content).toBe('{{customerName}} {{qty}}');

    const list = renameDataField(entry.pages, [], entry.source, 'items[]', 'positions');
    expect(list.path).toBe('positions[]');
    expect(list.pages[0].elements[1].repeat?.dataPath).toBe('positions');
    expect(list.source.fields.map(field => field.path)).toContain('positions[].amount');
    expect(removeDataField(list.source, 'positions[]').fields.map(field => field.path)).toEqual(['client', 'client.name', 'client.vip']);
  });

  it('imports a JSON Schema with references, lists, dates and translated text and builds a sample', () => {
    const schema = {
      $defs: { money: { type: 'number', examples: [1284.5] } },
      type: 'object',
      properties: {
        invoice: { type: 'object', properties: { number: { type: 'string', examples: ['R-1'] }, date: { type: 'string', format: 'date' }, total: { $ref: '#/$defs/money' } } },
        title: { type: 'object', properties: { de: { type: 'string' }, en: { type: 'string' } } },
        items: { type: 'array', items: { type: 'object', properties: { qty: { type: 'integer' }, paid: { type: ['boolean', 'null'] } } } },
      },
    };
    const fields = fieldsFromJsonSchema(schema);
    expect(fields).toEqual([
      { path: 'invoice', type: 'object' }, { path: 'invoice.date', type: 'date' }, { path: 'invoice.number', type: 'text' }, { path: 'invoice.total', type: 'number' },
      { path: 'items[]', type: 'list' }, { path: 'items[].paid', type: 'boolean' }, { path: 'items[].qty', type: 'number' },
      { path: 'title', type: 'text', translatable: true },
    ]);
    const sample = sampleFromFields(fields, ['de', 'en'], examplesFromJsonSchema(schema)) as Record<string, any>;
    expect(sample.invoice.number).toBe('R-1');
    expect(sample.invoice.total).toBe(1284.5);
    expect(sample.items).toEqual([{ paid: false, qty: 0 }]);
    expect(sample.title).toEqual({ de: 'title', en: 'title' });
    expect(() => fieldsFromJsonSchema({ type: 'string' })).toThrow();
  });

  it('exports the fields as a JSON Schema that imports back to the same fields', () => {
    const fields: DataSource['fields'] = [{ path: 'customer', type: 'object' }, { path: 'customer.name', type: 'text', translatable: true },
      { path: 'items[]', type: 'list' }, { path: 'items[].due', type: 'date' }, { path: 'total', type: 'number' }];
    const schema = jsonSchemaOf(fields, 'Invoice');
    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(fieldsFromJsonSchema(schema)).toEqual(fields);
  });

  it('sets the format of one placeholder only', () => {
    const content = '{{total | currency:EUR}} am {{date}}';
    expect(formatOf(content, 'total')).toBe('currency:EUR');
    expect(formatOf(content, 'date')).toBe('');
    expect(withFormatFor(content, 'date', 'date:dd.MM.yyyy')).toBe('{{total | currency:EUR}} am {{date | date:dd.MM.yyyy}}');
    expect(withFormatFor(content, 'total', '')).toBe('{{total}} am {{date}}');
  });
});
