import type { Page, SimpleElement } from '@/types';
import { TEMPLATES, type TemplateDefinition } from '@/data/templates';
import { OVERRIDES_BY_LOCALE } from '@/data/templateOverrides';
import { resolveTemplatePages } from '@/hooks/useTemplateLoader';

/** Groups shown in the catalog filter; each covers one or more template categories. */
export const TEMPLATE_GROUPS = [
  { id: 'invoices', categories: ['invoice'] },
  { id: 'receipts', categories: ['receipt'] },
  { id: 'proposals', categories: ['proposal'] },
  { id: 'contracts', categories: ['contract'] },
  { id: 'letters', categories: ['letter'] },
  { id: 'reports', categories: ['report', 'meeting'] },
  { id: 'forms', categories: ['form'] },
  { id: 'certificates', categories: ['certificate'] },
  { id: 'cards', categories: ['card', 'id-card'] },
  { id: 'shipping', categories: ['label', 'delivery'] },
  { id: 'resumes', categories: ['resume'] },
  { id: 'publishing', categories: ['presentation', 'book'] },
  { id: 'newsletters', categories: ['newsletter'] },
] as const;

export type TemplateGroupId = typeof TEMPLATE_GROUPS[number]['id'];
export type TemplateFormat = 'portrait' | 'landscape' | 'square' | 'widescreen';
export type TemplateSort = 'popular' | 'alpha' | 'group';
/** Export profiles a template can open with. */
export type TemplateExportProfile = 'PdfA2B' | 'PdfUa1';
export const EXPORT_PROFILE_LABELS: Record<TemplateExportProfile, string> = { PdfA2B: 'PDF/A-2b', PdfUa1: 'PDF/UA-1' };

/** Known export profiles from a ?profile= value, in catalog order, without repeats. */
export function parseProfiles(value: string | null): TemplateExportProfile[] {
  const requested = new Set((value ?? '').split(',').map(part => part.trim()));
  return (Object.keys(EXPORT_PROFILE_LABELS) as TemplateExportProfile[]).filter(profile => requested.has(profile));
}


/** Export profiles preset by the template, in a stable order. */
export function exportProfilesOf(template: TemplateDefinition): TemplateExportProfile[] {
  const preset = template.pageSettings;
  const profiles: TemplateExportProfile[] = [];
  if (preset?.complianceProfile === 'PdfA2B') profiles.push('PdfA2B');
  if (preset?.accessibilityProfile === 'PdfUa1') profiles.push('PdfUa1');
  return profiles;
}

const A4 = { width: 595, height: 842 };

/** The group a template category belongs to. */
export function groupOf(category: string): TemplateGroupId | null {
  return TEMPLATE_GROUPS.find(group => (group.categories as readonly string[]).includes(category))?.id ?? null;
}

export interface TemplateFormField {
  name: string;
  label: string;
  type: string;
  required: boolean;
}

export interface TemplateFacts {
  pages: number;
  elements: number;
  formFields: TemplateFormField[];
  /** Content languages: English for every template, plus translator overrides; Arabic for right-to-left templates. */
  languages: string[];
  direction: 'ltr' | 'rtl';
  format: TemplateFormat;
  width: number;
  height: number;
  /** Paper name when the size is a known paper, otherwise the aspect ratio. */
  size: 'A4' | 'A5' | '16:9' | null;
}

const FIELD_TYPES = new Set(['field', 'checkbox', 'radio', 'dropdown', 'listbox', 'signature']);

export function formatOf(template: TemplateDefinition): TemplateFormat {
  if (template.format) return template.format;
  const width = template.pageWidth ?? A4.width;
  const height = template.pageHeight ?? A4.height;
  if (Math.abs(width - height) < 1) return 'square';
  if (width > height) return width / height > 1.6 ? 'widescreen' : 'landscape';
  return 'portrait';
}

function sizeOf(width: number, height: number): TemplateFacts['size'] {
  const [short, long] = width < height ? [width, height] : [height, width];
  if (Math.abs(short - 595) < 2 && Math.abs(long - 842) < 2) return 'A4';
  if (Math.abs(short - 420) < 2 && Math.abs(long - 595) < 2) return 'A5';
  if (Math.abs(long / short - 16 / 9) < 0.01) return '16:9';
  return null;
}

function languagesOf(template: TemplateDefinition): string[] {
  if (template.direction === 'rtl') return ['ar'];
  const translated = Object.entries(OVERRIDES_BY_LOCALE)
    .filter(([, overrides]) => overrides?.elements?.[template.id] || overrides?.pages?.[template.id])
    .map(([locale]) => locale);
  return ['en', ...translated];
}

function formFieldsOf(elements: readonly SimpleElement[]): TemplateFormField[] {
  return elements
    .filter(element => FIELD_TYPES.has(element.type))
    .map(element => ({
      name: element.fieldName || element.name || element.id,
      label: element.fieldLabel || element.signatureLabel || element.fieldName || element.type,
      type: element.type,
      required: !!element.required,
    }));
}

/** Facts derived from the template content (the English content; translations keep the same structure). */
export function factsFromPages(template: TemplateDefinition, pages: readonly Page[]): TemplateFacts {
  const elements = pages.flatMap(page => page.elements);
  const width = template.pageWidth ?? A4.width;
  const height = template.pageHeight ?? A4.height;
  return {
    pages: pages.length,
    elements: elements.length,
    formFields: formFieldsOf(elements),
    languages: languagesOf(template),
    direction: template.direction ?? 'ltr',
    format: formatOf(template),
    width,
    height,
    size: sizeOf(width, height),
  };
}

const factsCache = new Map<string, TemplateFacts>();

export function templateFacts(template: TemplateDefinition): TemplateFacts {
  let facts = factsCache.get(template.id);
  if (!facts) {
    facts = factsFromPages(template, resolveTemplatePages(template, 'en'));
    factsCache.set(template.id, facts);
  }
  return facts;
}

export interface CatalogFilter {
  query: string;
  group: TemplateGroupId | 'all';
  formats: TemplateFormat[];
  /** Show only templates that preset one of these export profiles. */
  profiles: TemplateExportProfile[];
  withFormFields: boolean;
  rightToLeft: boolean;
  multiPage: boolean;
  favoritesOnly: boolean;
}

export const EMPTY_FILTER: CatalogFilter = {
  query: '',
  group: 'all',
  formats: [],
  profiles: [],
  withFormFields: false,
  rightToLeft: false,
  multiPage: false,
  favoritesOnly: false,
};

/** Number of filters besides query and group, for the mobile "Filter" button. */
export function activeFilterCount(filter: CatalogFilter): number {
  return filter.formats.length + filter.profiles.length + Number(filter.withFormFields) + Number(filter.rightToLeft) + Number(filter.multiPage);
}

export interface CatalogEntry {
  template: TemplateDefinition;
  /** Translated name and description, used for search and display. */
  name: string;
  description: string;
  /** Translated search words that appear neither in the name nor in the description. */
  keywords?: string;
  group: TemplateGroupId | null;
}

function normalize(value: string): string {
  return value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function matchesQuery(entry: CatalogEntry, query: string, facts: TemplateFacts): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize([
    entry.name, entry.description, entry.keywords ?? '', entry.template.name, entry.template.description,
    ...entry.template.tags, entry.template.category,
    ...facts.formFields.map(field => `${field.name} ${field.label}`),
  ].join(' '));
  return words.every(word => haystack.includes(word));
}

/** Applies all filters except the given one; used for counts next to each option. */
export function filterCatalog(
  entries: readonly CatalogEntry[],
  filter: CatalogFilter,
  favorites: ReadonlySet<string>,
  ignore?: 'group',
): CatalogEntry[] {
  return entries.filter(entry => {
    const facts = templateFacts(entry.template);
    if (ignore !== 'group' && filter.group !== 'all' && entry.group !== filter.group) return false;
    if (filter.formats.length > 0 && !filter.formats.includes(facts.format)) return false;
    if (filter.profiles.length > 0 && !exportProfilesOf(entry.template).some(profile => filter.profiles.includes(profile))) return false;
    if (filter.withFormFields && facts.formFields.length === 0) return false;
    if (filter.rightToLeft && facts.direction !== 'rtl') return false;
    if (filter.multiPage && facts.pages < 2) return false;
    if (filter.favoritesOnly && !favorites.has(entry.template.id)) return false;
    return matchesQuery(entry, filter.query, facts);
  });
}

const catalogOrder = new Map(TEMPLATES.map((template, index) => [template.id, index]));
const groupOrder = new Map<string, number>(TEMPLATE_GROUPS.map((group, index) => [group.id, index]));

export function sortCatalog(entries: readonly CatalogEntry[], sort: TemplateSort, locale: string): CatalogEntry[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  const byName = (a: CatalogEntry, b: CatalogEntry) => collator.compare(a.name, b.name);
  const list = [...entries];
  if (sort === 'alpha') return list.sort(byName);
  if (sort === 'group') {
    return list.sort((a, b) =>
      (groupOrder.get(a.group ?? '') ?? 99) - (groupOrder.get(b.group ?? '') ?? 99) || byName(a, b));
  }
  return list.sort((a, b) => (catalogOrder.get(a.template.id) ?? 0) - (catalogOrder.get(b.template.id) ?? 0));
}

/** Other templates of the same group, preferring the same writing direction. */
export function similarTemplates(template: TemplateDefinition, entries: readonly CatalogEntry[], limit = 4): CatalogEntry[] {
  const group = groupOf(template.category);
  return entries
    .filter(entry => entry.template.id !== template.id && entry.group === group)
    .sort((a, b) =>
      Number((b.template.direction ?? 'ltr') === (template.direction ?? 'ltr'))
      - Number((a.template.direction ?? 'ltr') === (template.direction ?? 'ltr')))
    .slice(0, limit);
}
