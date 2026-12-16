import type { DataField, DataFieldType, DataSource, Page, PageSettings, SimpleElement } from '@/types';

/**
 * Data binding rules of the Designer, mirroring the server (DesignLayoutPlanner / DesignDataLanguage):
 * placeholders `{{path}}` or `{{path | format:arg}}`, translated values `{ "de": …, "en": … }` that fall back
 * to the document's standard language, document values under `doc.`, and per-language element overrides.
 */

export const PLACEHOLDER = /\{\{\s*([A-Za-z_][A-Za-z0-9_.]*)\s*(?:\|\s*([A-Za-z]+)\s*(?::\s*([^}]*?))?\s*)?\}\}/g;
const LANGUAGE_KEY = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/;

export const baseLanguage = (tag?: string | null) => tag?.split('-')[0].trim().toLowerCase() || undefined;

const languageNames = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'language' }) : undefined;
const knownLanguages = new Map<string, boolean>();

/**
 * A key that names a real language ("de", "pt-BR"), like the server (DesignDataLanguage.IsLanguageKey). Field names
 * that only look like tags ("net", "vat", "qty") are not languages, so `{ "net": 100, "vat": 19 }` stays data.
 */
export function isKnownLanguage(key: string): boolean {
  if (!LANGUAGE_KEY.test(key)) return false;
  let known = knownLanguages.get(key);
  if (known === undefined) {
    try { known = !languageNames || languageNames.of(key)?.toLowerCase() !== key.toLowerCase(); } catch { known = false; }
    knownLanguages.set(key, known);
  }
  return known;
}

export function isLanguageMap(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every(isKnownLanguage);
}

/** Target language, then standard language, then the first non-empty translation. */
export function localize(value: unknown, language?: string, standard?: string): unknown {
  if (!isLanguageMap(value)) return value;
  for (const candidate of [language, baseLanguage(language), standard, baseLanguage(standard)]) {
    if (!candidate) continue;
    const hit = Object.entries(value).find(([key]) => key.toLowerCase() === candidate.toLowerCase())?.[1];
    if (hit != null && String(hit) !== '') return hit;
  }
  return Object.values(value).find(item => item != null && String(item) !== '');
}

export function resolvePath(data: unknown, path: string): unknown {
  let current: unknown = data;
  for (const part of path.split('.').map(item => item.trim()).filter(Boolean)) {
    if (!current || typeof current !== 'object') return undefined;
    const entry = Object.entries(current as Record<string, unknown>).find(([key]) => key.toLowerCase() === part.toLowerCase());
    if (!entry) return undefined;
    current = entry[1];
  }
  return current;
}

const CURRENCY: Record<string, string> = { EUR: 'EUR', USD: 'USD', GBP: 'GBP', JPY: 'JPY', CHF: 'CHF' };

function formatDatePattern(date: Date, pattern: string): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return pattern.replace(/yyyy|MM|dd|HH|mm/g, token => ({
    yyyy: String(date.getFullYear()), MM: pad(date.getMonth() + 1), dd: pad(date.getDate()), HH: pad(date.getHours()), mm: pad(date.getMinutes()),
  })[token] ?? token);
}

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A date value as the server reads it. A plain calendar date (YYYY-MM-DD) is that day in every time zone; a value with
 * a time keeps the browser's reading (local wall time, or converted to local time when it carries an offset).
 */
export function parseDateValue(value: unknown): Date {
  if (value instanceof Date) return value;
  const text = String(value ?? '').trim();
  const calendar = CALENDAR_DATE.exec(text);
  if (calendar) {
    const [year, month, day] = calendar.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : new Date(Number.NaN);
  }
  return new Date(text);
}

/** Same formats as the server: date[:pattern], number[:decimals], currency:CODE, upper, lower. */
export function formatValue(value: unknown, format: string | undefined, argument: string | undefined, language?: string): string {
  const text = value == null ? '' : String(value);
  if (!format) return text;
  const locale = language || 'en';
  const options = { numberingSystem: 'latn' } as Intl.NumberFormatOptions;
  try {
    switch (format.toLowerCase()) {
      case 'upper': return text.toLocaleUpperCase(locale);
      case 'lower': return text.toLocaleLowerCase(locale);
      case 'date': {
        const date = parseDateValue(value);
        if (Number.isNaN(date.getTime())) return text;
        return argument?.trim() ? formatDatePattern(date, argument.trim())
          : new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', numberingSystem: 'latn' }).format(date);
      }
      case 'number': {
        const number = Number(text);
        if (!Number.isFinite(number)) return text;
        const digits = argument && /^\d+$/.test(argument) ? Number(argument) : 2;
        return new Intl.NumberFormat(locale, { ...options, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(number);
      }
      case 'currency': {
        const number = Number(text);
        if (!Number.isFinite(number)) return text;
        const code = CURRENCY[(argument ?? '').trim().toUpperCase()] ?? ((argument ?? '').trim().toUpperCase() || 'EUR');
        return new Intl.NumberFormat(locale, { ...options, style: 'currency', currency: code }).format(number);
      }
      default: return text;
    }
  } catch {
    return text;
  }
}

/** Data the placeholders of a document see: the sample plus document values under `doc.`. */
export function bindingRoot(sample: unknown, docValues: Record<string, unknown>): Record<string, unknown> {
  const base = sample && typeof sample === 'object' && !Array.isArray(sample) ? sample as Record<string, unknown> : {};
  return { ...base, doc: docValues };
}

export interface SubstitutionResult { text: string; missing: string[]; untranslated: string[]; wrongType: string[] }

/** Replaces placeholders like the server; reports paths without a value and translated values without this language. */
export function substitute(text: string | undefined, root: unknown, language?: string, standard?: string): SubstitutionResult {
  const missing: string[] = [];
  const untranslated: string[] = [];
  const wrongType: string[] = [];
  const result = (text ?? '').replace(PLACEHOLDER, (token, path: string, format?: string, argument?: string) => {
    const raw = resolvePath(root, path);
    if (isLanguageMap(raw) && language && !Object.keys(raw).some(key => baseLanguage(key) === baseLanguage(language))) untranslated.push(path);
    const value = localize(raw, language, standard);
    if (value == null || (typeof value === 'object' && !(value instanceof Date))) { missing.push(path); return token; }
    const kind = format?.toLowerCase();
    if ((kind === 'number' || kind === 'currency') && !Number.isFinite(Number(value))) wrongType.push(path);
    if (kind === 'date' && Number.isNaN(parseDateValue(value).getTime())) wrongType.push(path);
    return formatValue(value, format, argument, language);
  });
  return { text: result, missing, untranslated, wrongType };
}

/** Distinct placeholder paths in a text, in order. */
export function placeholderPaths(text: string | undefined): string[] {
  return [...new Set([...(text ?? '').matchAll(PLACEHOLDER)].map(match => match[1]))];
}

/** Sets (or removes, with an empty format) the format of every placeholder in a text. */
export function withPlaceholderFormat(text: string, format: string): string {
  return text.replace(PLACEHOLDER, (_token, path: string) => `{{${path}${format ? ` | ${format}` : ''}}}`);
}

/** The format shared by all placeholders of a text, '' when none, undefined when they differ. */
export function placeholderFormat(text: string | undefined): string | undefined {
  const formats = [...(text ?? '').matchAll(PLACEHOLDER)].map(match => match[2] ? `${match[2]}${match[3] ? `:${match[3]}` : ''}` : '');
  if (formats.length === 0) return '';
  return formats.every(format => format === formats[0]) ? formats[0] : undefined;
}

/** The format of one placeholder path in a text ('' without format, undefined when it is not in the text). */
export function formatOf(text: string | undefined, path: string): string | undefined {
  const match = [...(text ?? '').matchAll(PLACEHOLDER)].find(item => item[1] === path);
  if (!match) return undefined;
  return match[2] ? `${match[2]}${match[3] ? `:${match[3]}` : ''}` : '';
}

/** Sets (or removes) the format of one placeholder path, leaving the others unchanged. */
export function withFormatFor(text: string, path: string, format: string): string {
  return text.replace(PLACEHOLDER, (token, found: string) => found === path ? `{{${found}${format ? ` | ${format}` : ''}}}` : token);
}

/** The format a new placeholder of this field type gets: dates are shown as dates, other types as they are. */
export const suggestedFormat = (type?: DataFieldType) => type === 'date' ? 'date' : '';

/**
 * Whether a value fits the field type of the schema, like the server (DesignDataLanguage.FitsType): numbers (also
 * numeric text), dates, true/false, lists. Text accepts any single value; translated values are checked per language.
 */
export function fitsType(value: unknown, type: DataFieldType | undefined): boolean {
  if (value == null) return true;
  if (isLanguageMap(value)) return Object.values(value).every(item => fitsType(item, type));
  const text = String(value);
  switch (type ?? 'text') {
    case 'number': return typeof value !== 'boolean' && text.trim() !== '' && Number.isFinite(Number(text));
    case 'date': return typeof value === 'string' && !Number.isNaN(parseDateValue(text).getTime());
    case 'boolean': return typeof value === 'boolean' || /^(true|false)$/i.test(text);
    case 'list': return Array.isArray(value);
    case 'object': return typeof value === 'object' && !Array.isArray(value);
    default: return typeof value !== 'object' || value instanceof Date;
  }
}

function typeOf(value: unknown): DataFieldType {
  if (Array.isArray(value)) return 'list';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'string' && ISO_DATE.test(value)) return 'date';
  if (value && typeof value === 'object' && !isLanguageMap(value)) return 'object';
  return 'text';
}

/**
 * Fields of a sample: objects become groups, lists "path[]" with entry fields "path[].x", objects keyed by
 * language tags translatable text. Settings of existing fields (translatable) are kept.
 */
export function deriveFields(sample: unknown, existing: DataField[] = []): DataField[] {
  const found = new Map<string, DataField>();
  const walk = (value: unknown, prefix: string) => {
    if (!value || typeof value !== 'object' || isLanguageMap(value)) return;
    if (Array.isArray(value)) {
      const first = value.find(item => item != null);
      if (first && typeof first === 'object' && !isLanguageMap(first)) walk(first, `${prefix}[]`);
      return;
    }
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const type = typeOf(child);
      found.set(type === 'list' ? `${path}[]` : path, {
        path: type === 'list' ? `${path}[]` : path, type, ...(isLanguageMap(child) ? { translatable: true } : {}),
      });
      walk(child, type === 'list' ? path : path);
    }
  };
  walk(sample, '');
  const previous = new Map(existing.map(field => [field.path, field]));
  return [...found.values()].map(field => {
    const before = previous.get(field.path);
    return before ? { ...field, translatable: before.translatable ?? field.translatable } : field;
  }).sort((a, b) => a.path.localeCompare(b.path));
}

/** Converts entry fields of a list for use inside a repeated element: "items[].qty" → "qty". */
export function entryFields(fields: DataField[], list: string): DataField[] {
  const prefix = `${list.replace(/\[\]$/, '')}[].`;
  return fields.filter(field => field.path.startsWith(prefix)).map(field => ({ ...field, path: field.path.slice(prefix.length) }));
}

export const activeSample = (source?: DataSource) => source?.samples[source.activeSample]?.data;

/** Document values (custom properties, translated properties) the Designer offers under `doc.`. */
export function documentValues(settings: PageSettings, language?: string): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const property of settings.customProperties ?? []) {
    if (!property.name?.trim()) continue;
    try { values[property.name] = JSON.parse(property.value); } catch { values[property.name] = property.value; }
  }
  const standard = settings.systemLanguage;
  for (const property of settings.localizedProperties ?? []) {
    if (property.scope === 'own' && baseLanguage(property.ownerLanguage) !== baseLanguage(language ?? standard)) continue;
    values[property.key] = localize(property.localizedValues, language, standard) ?? '';
  }
  return values;
}

const STRING_FIELDS = ['content', 'htmlContent', 'qrValue', 'barcodeValue', 'fieldLabel', 'signatureLabel',
  'noteTitle', 'noteBody', 'footnoteText', 'href', 'buttonAction', 'expression', 'visibleExpression'] as const;
const LEGACY_TEXT_BINDING = new Set(['text', 'richtext', 'number']);

/**
 * Brings older documents to the current rules: document values are written `{{doc.NAME}}`; a text element
 * whose `binding` never reached the output gets it as its content placeholder when it had no content.
 */
export function migrateDataBinding(pages: Page[], shared: SimpleElement[], settings: PageSettings): {
  pages: Page[]; sharedElements: SimpleElement[]; changed: boolean;
} {
  const names = new Set([...(settings.customProperties ?? []).map(property => property.name), ...(settings.localizedProperties ?? []).map(property => property.key)]
    .filter(name => name && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)).map(name => name.toLowerCase()));
  let changed = false;
  const prefix = (text: string) => names.size === 0 ? text : text.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*(\|[^}]*)?\}\}/g,
    (token, name: string, rest?: string) => names.has(name.toLowerCase()) ? `{{doc.${name}${rest ? ` ${rest.trim()}` : ''}}}` : token);
  const migrate = (element: SimpleElement): SimpleElement => {
    let next = element;
    for (const key of STRING_FIELDS) {
      const value = element[key];
      if (typeof value !== 'string') continue;
      const updated = prefix(value);
      if (updated !== value) next = { ...next, [key]: updated };
    }
    if (element.cellData) {
      const cells = element.cellData.map(row => row.map(cell => prefix(cell)));
      if (JSON.stringify(cells) !== JSON.stringify(element.cellData)) next = { ...next, cellData: cells };
    }
    if (LEGACY_TEXT_BINDING.has(element.type) && element.binding?.trim() && !(element.content ?? '').trim()) {
      const { binding, ...rest } = next;
      next = { ...rest, content: `{{${binding!.trim()}}}` };
    }
    if (next !== element) changed = true;
    return next;
  };
  const nextPages = pages.map(page => {
    const elements = page.elements.map(migrate);
    return elements.some((element, index) => element !== page.elements[index]) ? { ...page, elements } : page;
  });
  return { pages: nextPages, sharedElements: shared.map(migrate), changed };
}

export interface DataIssue {
  language: string;
  path: string;
  kind: 'missing' | 'untranslated' | 'type' | 'list';
  elements: { element: SimpleElement; page: number | null }[];
}

/** Per language: paths without a value in the active sample, translated values without that language. */
export function validateData(pages: Page[], shared: SimpleElement[], settings: PageSettings, languages: string[]): DataIssue[] {
  const source = settings.dataSource;
  if (!source) return [];
  const issues = new Map<string, DataIssue>();
  const standard = settings.systemLanguage;
  const fieldTypes = new Map(source.fields.filter(field => !field.path.includes('[]')).map(field => [field.path.toLowerCase(), field.type]));
  const add = (language: string, kind: DataIssue['kind'], path: string, item: { element: SimpleElement; page: number | null }) => {
    const key = `${language}|${kind}|${path}`;
    const issue = issues.get(key) ?? { language, path, kind, elements: [] };
    if (!issue.elements.some(entry => entry.element.id === item.element.id)) issue.elements.push(item);
    issues.set(key, issue);
  };
  const all = [...shared.map(element => ({ element, page: null as number | null })),
    ...pages.flatMap((page, index) => page.elements.map(element => ({ element, page: index as number | null })))];
  for (const language of languages) {
    const root = bindingRoot(activeSample(source), documentValues(settings, language));
    for (const item of all) {
      // Repeated elements use entry fields; only their list is checked against the root.
      if (item.element.repeat) {
        const path = item.element.repeat.dataPath?.trim();
        if (path && activeSample(source) !== undefined && !Array.isArray(resolvePath(root, path))) add(language, 'list', path, item);
        continue;
      }
      const override = item.element.dataOverrides?.[language] ?? item.element.dataOverrides?.[baseLanguage(language) ?? ''];
      const texts = [override?.content ?? item.element.content, override?.htmlContent ?? item.element.htmlContent,
        ...(override?.cellData ?? item.element.cellData ?? []).flat()];
      for (const text of texts) {
        const result = substitute(text, root, language, standard);
        const schemaType = placeholderPaths(text).filter(path => !result.wrongType.includes(path)
          && fieldTypes.has(path.toLowerCase()) && !fitsType(resolvePath(root, path), fieldTypes.get(path.toLowerCase())));
        for (const [kind, paths] of [['missing', result.missing], ['untranslated', result.untranslated], ['type', [...result.wrongType, ...schemaType]]] as const) {
          for (const path of paths) add(language, kind, path, item);
        }
      }
    }
  }
  return [...issues.values()];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dataPathOf = (fieldPath: string) => fieldPath.replace(/\[\]$/, '');

/** Replaces a data path (and paths below it) in the placeholders of a text; the rest of the text stays. */
function renamePathIn(text: string, from: string, to: string): string {
  const lower = from.toLowerCase();
  return text.replace(PLACEHOLDER, (token, path: string) => {
    const hit = path.toLowerCase() === lower || path.toLowerCase().startsWith(`${lower}.`);
    return hit ? token.replace(path, `${to}${path.slice(from.length)}`) : token;
  });
}

/** Expressions name fields directly (invoice.total > 0, $iif(customer.vip, …)); string literals stay unchanged. */
function renamePathInExpression(expression: string, from: string, to: string): string {
  const name = new RegExp(`(?<![\\w.$])${escapeRegExp(from)}(?![\\w])`, 'gi');
  return expression.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/)
    .map((part, index) => index % 2 === 1 ? part : renamePathIn(part, from, to).replace(name, to)).join('');
}

function renameKey(data: unknown, segments: string[], name: string): unknown {
  if (!data || typeof data !== 'object' || segments.length === 0) return data;
  if (Array.isArray(data)) return data.map(item => renameKey(item, segments, name));
  const [head, ...rest] = segments;
  const list = head.endsWith('[]');
  const key = Object.keys(data).find(item => item.toLowerCase() === head.replace(/\[\]$/, '').toLowerCase());
  if (key === undefined) return data;
  const record = data as Record<string, unknown>;
  if (rest.length === 0) {
    return Object.fromEntries(Object.entries(record).map(([entry, value]) => [entry === key ? name : entry, value]));
  }
  const child = record[key];
  return { ...record, [key]: list && Array.isArray(child) ? child.map(item => renameKey(item, rest, name)) : renameKey(child, rest, name) };
}

const RENAME_FIELDS = ['content', 'htmlContent', 'qrValue', 'barcodeValue', 'fieldLabel', 'signatureLabel',
  'noteTitle', 'noteBody', 'footnoteText', 'href', 'buttonAction', 'expression', 'visibleExpression', 'binding'] as const;
const EXPRESSION_FIELDS = new Set(['expression', 'visibleExpression']);

/**
 * Renames a data field (its last name) everywhere: the schema with the fields below it, every sample, placeholders,
 * expressions, conditions and lists of the document. Entry fields of a list ("items[].qty") are renamed in the
 * elements repeated over that list.
 */
export function renameDataField(pages: Page[], shared: SimpleElement[], source: DataSource, fieldPath: string, name: string): {
  pages: Page[]; sharedElements: SimpleElement[]; source: DataSource; path: string;
} {
  const segments = fieldPath.split('.');
  const last = segments.pop()!;
  const newPath = [...segments, `${name}${last.endsWith('[]') ? '[]' : ''}`].join('.');
  const movePath = (path: string) => path === fieldPath ? newPath : path.startsWith(`${fieldPath}.`) ? `${newPath}${path.slice(fieldPath.length)}` : path;
  const fields = source.fields.map(field => ({ ...field, path: movePath(field.path) })).sort((a, b) => a.path.localeCompare(b.path));
  const samples = source.samples.map(sample => ({ ...sample, data: renameKey(sample.data, [...segments, last], name) }));

  // Root fields are written with their full path; entry fields by their path inside the list.
  const entry = fieldPath.lastIndexOf('[].');
  const list = entry >= 0 ? fieldPath.slice(0, entry) : undefined;
  const from = dataPathOf(entry >= 0 ? fieldPath.slice(entry + 3) : fieldPath);
  const to = dataPathOf(entry >= 0 ? newPath.slice(entry + 3) : newPath);
  const rename = (element: SimpleElement): SimpleElement => {
    if (list !== undefined && element.repeat?.dataPath?.toLowerCase() !== list.toLowerCase()) return element;
    const apply = (text: string) => renamePathIn(text, from, to);
    const applyTo = (key: string, text: string) => EXPRESSION_FIELDS.has(key) ? renamePathInExpression(text, from, to) : apply(text);
    let next: SimpleElement = element;
    for (const key of RENAME_FIELDS) {
      const value = element[key];
      if (typeof value === 'string' && value) {
        const updated = key === 'binding' ? renamePathIn(`{{${value}}}`, from, to).slice(2, -2) : applyTo(key, value);
        if (updated !== value) next = { ...next, [key]: updated };
      }
    }
    if (element.cellData) {
      const cells = element.cellData.map(row => row.map(apply));
      if (cells.some((row, index) => row.some((cell, column) => cell !== element.cellData![index][column]))) next = { ...next, cellData: cells };
    }
    if (element.dataOverrides) {
      const overrides = Object.fromEntries(Object.entries(element.dataOverrides).map(([language, override]) => [language, {
        ...override,
        ...Object.fromEntries((['content', 'htmlContent', 'expression', 'visibleExpression', 'fallbackText'] as const)
          .filter(key => typeof override[key] === 'string').map(key => [key, applyTo(key, override[key] as string)])),
        ...(override.cellData ? { cellData: override.cellData.map(row => row.map(apply)) } : {}),
      }]));
      if (JSON.stringify(overrides) !== JSON.stringify(element.dataOverrides)) next = { ...next, dataOverrides: overrides };
    }
    if (list === undefined && element.repeat?.dataPath) {
      const moved = renamePathIn(`{{${element.repeat.dataPath}}}`, from, to).slice(2, -2);
      if (moved !== element.repeat.dataPath) next = { ...next, repeat: { ...element.repeat, dataPath: moved } };
    }
    return next;
  };
  const nextPages = pages.map(page => {
    const elements = page.elements.map(rename);
    return elements.some((element, index) => element !== page.elements[index]) ? { ...page, elements } : page;
  });
  return { pages: nextPages, sharedElements: shared.map(rename), source: { ...source, fields, samples }, path: newPath };
}

/** Removes a field and the fields below it from the schema (samples and the document stay unchanged). */
export const removeDataField = (source: DataSource, fieldPath: string): DataSource =>
  ({ ...source, fields: source.fields.filter(field => field.path !== fieldPath && !field.path.startsWith(`${fieldPath}.`)) });

type JsonSchema = Record<string, unknown>;

const schemaTypeOf = (schema: JsonSchema): string | undefined => {
  const type = schema.type;
  if (Array.isArray(type)) return type.find(item => item !== 'null') as string | undefined;
  if (typeof type === 'string') return type;
  if (schema.properties) return 'object';
  if (schema.items) return 'array';
  return undefined;
};

function isTranslatedSchema(schema: JsonSchema): boolean {
  if (schema['x-pvad-translatable'] === true) return true;
  const properties = schema.properties as Record<string, unknown> | undefined;
  return Boolean(properties && Object.keys(properties).length > 0 && Object.keys(properties).every(isKnownLanguage));
}

/** Follows a local reference (#/definitions/…, #/$defs/…) inside the schema document. */
function resolveRef(node: JsonSchema, document: JsonSchema, depth = 0): JsonSchema {
  const ref = node.$ref;
  if (typeof ref !== 'string' || !ref.startsWith('#/') || depth > 16) return node;
  const target = ref.slice(2).split('/').reduce<unknown>((current, part) => current && typeof current === 'object'
    ? (current as JsonSchema)[part.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined, document);
  return target && typeof target === 'object' ? resolveRef(target as JsonSchema, document, depth + 1) : node;
}

/**
 * Fields from a JSON Schema (draft 7 or 2020-12): objects become groups, arrays lists ("items[]"), string formats
 * date/date-time dates, integer/number numbers. A string per language (or "x-pvad-translatable") is translatable text.
 * Local references (#/definitions/…, #/$defs/…) are followed.
 */
export function fieldsFromJsonSchema(schema: unknown): DataField[] {
  if (!schema || typeof schema !== 'object') throw new Error('A JSON Schema must be an object.');
  const document = schema as JsonSchema;
  const resolve = (node: JsonSchema) => resolveRef(node, document);
  const fields: DataField[] = [];
  const walk = (node: JsonSchema, prefix: string, depth: number) => {
    const properties = node.properties as Record<string, JsonSchema> | undefined;
    if (!properties || depth > 12) return;
    for (const [key, raw] of Object.entries(properties)) {
      let child = resolve(raw ?? {});
      const path = prefix ? `${prefix}.${key}` : key;
      // "A value or one per language" (as written by jsonSchemaOf): translatable text of the scalar's type.
      const variants = (Array.isArray(child.anyOf) ? child.anyOf : Array.isArray(child.oneOf) ? child.oneOf : [])
        .map(item => resolve(item as JsonSchema)).filter(item => schemaTypeOf(item) !== 'null');
      if (variants.length > 0) {
        const translated = variants.find(isTranslatedSchema);
        const scalar = variants.find(item => item !== translated) ?? variants[0];
        if (translated) {
          const scalarType = schemaTypeOf(scalar);
          fields.push({ path, type: scalarType === 'number' || scalarType === 'integer' ? 'number'
            : scalar.format === 'date' || scalar.format === 'date-time' ? 'date' : 'text', translatable: true });
          continue;
        }
        child = scalar;
      }
      const type = schemaTypeOf(child);
      if (type === 'array') {
        fields.push({ path: `${path}[]`, type: 'list' });
        const items = resolve((child.items ?? {}) as JsonSchema);
        if (schemaTypeOf(items) === 'object' && !isTranslatedSchema(items)) walk(items, `${path}[]`, depth + 1);
      } else if (type === 'object' && isTranslatedSchema(child)) {
        fields.push({ path, type: 'text', translatable: true });
      } else if (type === 'object') {
        fields.push({ path, type: 'object' });
        walk(child, path, depth + 1);
      } else {
        const format = typeof child.format === 'string' ? child.format : '';
        fields.push({ path, type: type === 'integer' || type === 'number' ? 'number' : type === 'boolean' ? 'boolean'
          : format === 'date' || format === 'date-time' ? 'date' : 'text' });
      }
    }
  };
  walk(resolve(document), '', 0);
  if (fields.length === 0) throw new Error('The schema has no properties.');
  return fields.sort((a, b) => a.path.localeCompare(b.path));
}

/** A sample that fits the fields: example values where the schema gives them, otherwise a value of the field type. */
export function sampleFromFields(fields: DataField[], languages: string[], examples?: unknown): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const place = (target: Record<string, unknown>, parts: string[], field: DataField, example: unknown) => {
    const [head, ...rest] = parts;
    const name = head.replace(/\[\]$/, '');
    if (rest.length === 0) {
      if (field.type === 'list') { target[name] ??= [{}]; return; }
      if (field.type === 'object') { target[name] ??= {}; return; }
      const value = example ?? (field.type === 'number' ? 0 : field.type === 'boolean' ? false : field.type === 'date' ? today : name);
      target[name] = field.translatable && !isLanguageMap(value)
        ? Object.fromEntries((languages.length ? languages : ['en']).map(language => [language, String(value)])) : value;
      return;
    }
    if (head.endsWith('[]')) {
      const list = (Array.isArray(target[name]) ? target[name] : (target[name] = [{}])) as Record<string, unknown>[];
      place(list[0] ??= {}, rest, field, example);
    } else {
      const child = (target[name] && typeof target[name] === 'object' ? target[name] : (target[name] = {})) as Record<string, unknown>;
      place(child, rest, field, example);
    }
  };
  for (const field of fields) {
    const example = examples === undefined ? undefined : resolvePath(examples, field.path.replace(/\[\]/g, '.0'));
    place(root, field.path.split('.'), field, example !== undefined && typeof example !== 'object' ? example : undefined);
  }
  return root;
}

/** Example values a JSON Schema carries (examples[0], example, default, const, enum[0]), as one object. */
export function examplesFromJsonSchema(schema: unknown, document: unknown = schema, depth = 0): unknown {
  if (!schema || typeof schema !== 'object' || depth > 12) return undefined;
  const node = resolveRef(schema as JsonSchema, document as JsonSchema);
  const own = Array.isArray(node.examples) ? node.examples[0] : node.example ?? node.default ?? node.const ?? (Array.isArray(node.enum) ? node.enum[0] : undefined);
  if (own !== undefined) return own;
  if (node.properties && typeof node.properties === 'object') {
    const values = Object.fromEntries(Object.entries(node.properties as Record<string, unknown>)
      .map(([key, child]) => [key, examplesFromJsonSchema(child, document, depth + 1)]).filter(([, value]) => value !== undefined));
    return Object.keys(values).length ? values : undefined;
  }
  if (node.items) {
    const item = examplesFromJsonSchema(node.items, document, depth + 1);
    return item === undefined ? undefined : [item];
  }
  return undefined;
}

/** The fields as a JSON Schema (2020-12) that callers of the render API can validate their data against. */
export function jsonSchemaOf(fields: DataField[], title?: string): JsonSchema {
  const root: JsonSchema = { type: 'object', properties: {} };
  const nodeFor = (parts: string[]): JsonSchema => parts.reduce<JsonSchema>((node, part) => {
    const name = part.replace(/\[\]$/, '');
    const properties = (node.properties ??= {}) as Record<string, JsonSchema>;
    const child = properties[name] ??= part.endsWith('[]') ? { type: 'array', items: { type: 'object', properties: {} } } : { type: 'object', properties: {} };
    return part.endsWith('[]') ? child.items as JsonSchema : child;
  }, root);
  for (const field of [...fields].sort((a, b) => a.path.localeCompare(b.path))) {
    const parts = field.path.split('.');
    const last = parts.pop()!;
    const parent = nodeFor(parts);
    const properties = (parent.properties ??= {}) as Record<string, JsonSchema>;
    const name = last.replace(/\[\]$/, '');
    if (field.type === 'list') { properties[name] ??= { type: 'array', items: { type: 'object', properties: {} } }; continue; }
    if (field.type === 'object') { properties[name] ??= { type: 'object', properties: {} }; continue; }
    const scalar: JsonSchema = field.type === 'number' ? { type: 'number' } : field.type === 'boolean' ? { type: 'boolean' }
      : field.type === 'date' ? { type: 'string', format: 'date' } : { type: 'string' };
    properties[name] = field.translatable
      ? { anyOf: [scalar, { type: 'object', 'x-pvad-translatable': true, additionalProperties: scalar }] } : scalar;
  }
  return { $schema: 'https://json-schema.org/draft/2020-12/schema', ...(title ? { title } : {}), ...root };
}
