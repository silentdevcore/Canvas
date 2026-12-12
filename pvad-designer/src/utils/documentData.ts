import type { Page, SimpleElement } from '@/types';

export type DataUseKind = 'placeholder' | 'binding' | 'repeat';

export interface DataUse {
  element: SimpleElement;
  /** Zero-based page index, or null for header/footer elements shown on every page. */
  page: number | null;
  kind: DataUseKind;
}

const TOKEN = /{{\s*([\w.[\]]+)\s*(?:\|[^}]*)?}}/g;
const FORM_TYPES = new Set(['field', 'textarea', 'checkbox', 'radio', 'optionlist', 'dropdown', 'button', 'signature']);

/** Data placeholders written as `{{path}}` in an element's text, in order of appearance. */
export function placeholdersOf(element: SimpleElement): string[] {
  const found = new Set<string>();
  for (const text of [element.content, element.htmlContent]) {
    if (typeof text === 'string') for (const match of text.matchAll(TOKEN)) found.add(match[1]);
  }
  return [...found];
}

/** How many data settings an element has: placeholders, binding, repetition and condition. */
export function dataSettingCount(element: SimpleElement): number {
  return placeholdersOf(element).length + (element.binding?.trim() ? 1 : 0) + (element.repeat?.dataPath ? 1 : 0) + (element.visibleExpression?.trim() ? 1 : 0);
}

/** Every data path used in the document with the elements that use it, sorted by path. */
export function documentDataFields(pages: readonly Page[], shared: readonly SimpleElement[]): Map<string, DataUse[]> {
  const fields = new Map<string, DataUse[]>();
  const add = (path: string, use: DataUse) => {
    const key = path.trim();
    if (!key) return;
    fields.set(key, [...(fields.get(key) ?? []), use]);
  };
  const scan = (element: SimpleElement, page: number | null) => {
    placeholdersOf(element).forEach(path => add(path, { element, page, kind: 'placeholder' }));
    if (element.binding) add(element.binding, { element, page, kind: 'binding' });
    if (element.repeat?.dataPath) add(`${element.repeat.dataPath}[]`, { element, page, kind: 'repeat' });
  };
  shared.forEach(element => scan(element, null));
  pages.forEach((page, index) => page.elements.forEach(element => scan(element, index)));
  return new Map([...fields.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

export interface FormFieldUse { name: string; element: SimpleElement; page: number | null }

/** Fillable form fields with their field names. */
export function documentFormFields(pages: readonly Page[], shared: readonly SimpleElement[]): FormFieldUse[] {
  const list: FormFieldUse[] = [];
  const scan = (element: SimpleElement, page: number | null) => {
    if (FORM_TYPES.has(element.type) && element.fieldName) list.push({ name: element.fieldName, element, page });
  };
  shared.forEach(element => scan(element, null));
  pages.forEach((page, index) => page.elements.forEach(element => scan(element, index)));
  return list;
}
