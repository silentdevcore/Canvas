import type { Page, SimpleElement } from '@/types';
import { dataSettingCount, documentDataFields, documentFormFields, placeholdersOf } from '@/utils/documentData';

const element = (id: string, extra: Partial<SimpleElement>): SimpleElement => ({ id, type: 'text', x: 0, y: 0, width: 10, height: 10, ...extra });

describe('document data', () => {
  const header = element('h', { content: 'No. {{ invoice.number }}' });
  const pages: Page[] = [
    { id: 'p1', elements: [
      element('a', { content: 'Hello {{customer.name}} and {{customer.name}}', binding: 'invoice.title', visibleExpression: 'x > 1' }),
      element('t', { type: 'table', repeat: { dataPath: 'items', templateId: 't' } }),
    ] },
    { id: 'p2', elements: [element('f', { type: 'field', fieldName: 'customer' }), element('r', { type: 'richtext', htmlContent: '<p>{{invoice.number}}</p>' })] },
  ];

  it('finds placeholders once each, in text and rich text', () => {
    expect(placeholdersOf(pages[0].elements[0])).toEqual(['customer.name']);
    expect(placeholdersOf(pages[1].elements[1])).toEqual(['invoice.number']);
  });

  it('counts the data settings of an element', () => {
    expect(dataSettingCount(pages[0].elements[0])).toBe(3);
    expect(dataSettingCount(pages[0].elements[1])).toBe(1);
  });

  it('lists every data path with where it is used, header elements on all pages', () => {
    const fields = documentDataFields(pages, [header]);
    expect([...fields.keys()]).toEqual(['customer.name', 'invoice.number', 'invoice.title', 'items[]']);
    expect(fields.get('invoice.number')!.map(use => [use.element.id, use.page])).toEqual([['h', null], ['r', 1]]);
    expect(fields.get('items[]')![0].kind).toBe('repeat');
  });

  it('lists form fields with their page', () => {
    expect(documentFormFields(pages, []).map(field => [field.name, field.page])).toEqual([['customer', 1]]);
  });
});
