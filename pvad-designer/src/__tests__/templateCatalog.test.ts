/**
 * @jest-environment jsdom
 */
import { TEMPLATES, CATEGORIES } from '@/data/templates';
import {
  activeFilterCount,
  EMPTY_FILTER,
  filterCatalog,
  groupOf,
  similarTemplates,
  sortCatalog,
  TEMPLATE_GROUPS,
  templateFacts,
  type CatalogEntry,
} from '@/features/templates/catalog';
import { readTemplateFavorites, TEMPLATE_FAVORITES_KEY } from '@/features/templates/useTemplateFavorites';

const entries: CatalogEntry[] = TEMPLATES.map(template => ({
  template,
  name: template.name,
  description: template.description,
  group: groupOf(template.category),
}));
const none = new Set<string>();

describe('template catalog', () => {
  test('every template belongs to exactly one of the 13 groups', () => {
    expect(TEMPLATE_GROUPS).toHaveLength(13);
    const unassigned = TEMPLATES.filter(template => groupOf(template.category) === null);
    expect(unassigned.map(template => template.id)).toEqual([]);
    const total = TEMPLATE_GROUPS.reduce(
      (sum, group) => sum + filterCatalog(entries, { ...EMPTY_FILTER, group: group.id }, none).length, 0);
    expect(total).toBe(TEMPLATES.length);
  });

  test('Arabic is a writing direction, not a category', () => {
    expect(CATEGORIES.some(category => category.id === 'arabic')).toBe(false);
    expect(TEMPLATES.some(template => template.category === 'arabic')).toBe(false);
    const rtl = filterCatalog(entries, { ...EMPTY_FILTER, rightToLeft: true }, none);
    expect(rtl.length).toBe(TEMPLATES.filter(template => template.tags.includes('rtl')).length);
    expect(rtl.every(entry => templateFacts(entry.template).languages.includes('ar'))).toBe(true);
    const invoice = TEMPLATES.find(template => template.id === 'invoice-arabic')!;
    expect(groupOf(invoice.category)).toBe('invoices');
  });

  test('facts come from the template content', () => {
    const book = templateFacts(TEMPLATES.find(template => template.id === 'book-10page')!);
    expect(book.pages).toBe(10);
    expect(book.size).toBe('A5');
    const slide = templateFacts(TEMPLATES.find(template => template.id === 'presentation-title')!);
    expect(slide.format).toBe('widescreen');
    expect(slide.size).toBe('16:9');
    const professional = templateFacts(TEMPLATES.find(template => template.id === 'invoice-professional')!);
    expect(professional.size).toBe('A4');
    expect(professional.formFields.map(field => field.name)).toEqual(expect.arrayContaining(['full_name', 'email']));
  });

  test('filters combine and search matches names, tags and form fields', () => {
    expect(filterCatalog(entries, { ...EMPTY_FILTER, query: 'full_name' }, none).length).toBeGreaterThan(0);
    expect(filterCatalog(entries, { ...EMPTY_FILTER, query: 'agency invoice' }, none).map(entry => entry.template.id))
      .toContain('invoice-agency');
    const multi = filterCatalog(entries, { ...EMPTY_FILTER, multiPage: true }, none);
    expect(multi.every(entry => templateFacts(entry.template).pages > 1)).toBe(true);
    const favorites = filterCatalog(entries, { ...EMPTY_FILTER, favoritesOnly: true }, new Set(['receipt-pos']));
    expect(favorites.map(entry => entry.template.id)).toEqual(['receipt-pos']);
    expect(activeFilterCount({ ...EMPTY_FILTER, formats: ['portrait'], multiPage: true })).toBe(2);
  });

  test('group counts ignore the selected group', () => {
    const filter = { ...EMPTY_FILTER, group: 'invoices' as const };
    expect(filterCatalog(entries, filter, none, 'group')).toHaveLength(TEMPLATES.length);
  });

  test('sorting and similar templates', () => {
    const alpha = sortCatalog(entries, 'alpha', 'en').map(entry => entry.name);
    expect(alpha).toEqual([...alpha].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
    const byGroup = sortCatalog(entries, 'group', 'en');
    expect(byGroup[0].group).toBe('invoices');
    const agency = TEMPLATES.find(template => template.id === 'invoice-agency')!;
    const similar = similarTemplates(agency, entries);
    expect(similar).toHaveLength(4);
    expect(similar.every(entry => entry.group === 'invoices' && entry.template.id !== agency.id)).toBe(true);
  });

  test('favorites storage ignores malformed values', () => {
    localStorage.setItem(TEMPLATE_FAVORITES_KEY, '{"oops":1}');
    expect(readTemplateFavorites()).toEqual([]);
    localStorage.setItem(TEMPLATE_FAVORITES_KEY, '["a", 2, "b"]');
    expect(readTemplateFavorites()).toEqual(['a', 'b']);
    localStorage.removeItem(TEMPLATE_FAVORITES_KEY);
  });
});
