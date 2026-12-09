import type { Page, SimpleElement } from '@/types';
import { buildContentPages, type ContentLibraryEntry } from '@/data/contentLibrary';
import { supportLevel, type SupportLevel } from '@/utils/outputCompatibility';
import { boundingBox } from '@/utils/contentInsertion';

export type ContentFormat = 'a4Portrait' | 'a4Landscape' | 'a5Portrait' | 'widescreen' | 'custom';

const FORM_TYPES = new Set(['field', 'textarea', 'checkbox', 'radio', 'optionlist', 'dropdown', 'button']);
const TEXT_TYPES = new Set(['text', 'richtext']);
const TOKEN = /{{\s*([\w.]+)\s*}}/g;

/** Everything the content panel shows about one entry, computed from the entry's own elements. */
export interface ContentMeta {
  entry: ContentLibraryEntry;
  /** Elements of a block, or the elements of the first page of a page kit. */
  elements: SimpleElement[];
  pages: Page[];
  pageCount: number;
  /** Bounding box of a block, or the source page size of a page kit. */
  size: { width: number; height: number };
  format?: ContentFormat;
  texts: number;
  formFields: number;
  signatures: number;
  charts: number;
  table?: { rows: number; columns: number };
  /** Data placeholders such as `invoice.number`, in order of appearance. */
  dataFields: string[];
  /** The weakest Word support level among the entry's elements. */
  word: Exclude<SupportLevel, 'missing'>;
}

function formatOf(size: { width: number; height: number }): ContentFormat {
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  if (near(size.width, 595) && near(size.height, 842)) return 'a4Portrait';
  if (near(size.width, 842) && near(size.height, 595)) return 'a4Landscape';
  if (near(size.width, 420) && near(size.height, 595)) return 'a5Portrait';
  if (near(size.width / size.height, 16 / 9)) return 'widescreen';
  return 'custom';
}

function dataFieldsOf(elements: readonly SimpleElement[]): string[] {
  const found = new Set<string>();
  for (const element of elements) {
    const texts = [element.content, element.htmlContent, element.binding].filter((value): value is string => typeof value === 'string');
    for (const text of texts) for (const match of text.matchAll(TOKEN)) found.add(match[1]);
  }
  return [...found];
}

const WORD_RANK: Record<Exclude<SupportLevel, 'missing'>, number> = { native: 0, simplified: 1, placeholder: 2 };

function wordLevel(elements: readonly SimpleElement[]): Exclude<SupportLevel, 'missing'> {
  let worst: Exclude<SupportLevel, 'missing'> = 'native';
  for (const element of elements) {
    const level = supportLevel(element.type, 'word');
    const normalized = level === 'missing' ? 'placeholder' : level;
    if (WORD_RANK[normalized] > WORD_RANK[worst]) worst = normalized;
  }
  return worst;
}

export function contentMeta(entry: ContentLibraryEntry, locale: string): ContentMeta {
  const pages = entry.kind === 'pageKit' ? buildContentPages(entry, locale) : [];
  const elements = entry.kind === 'block' ? entry.buildElements?.() ?? [] : pages[0]?.elements ?? [];
  const all = entry.kind === 'block' ? elements : pages.flatMap(page => page.elements);
  const box = boundingBox(elements);
  const size = entry.kind === 'pageKit' ? entry.sourceSize ?? { width: 595, height: 842 } : { width: box.width, height: box.height };
  const table = all.find(element => element.type === 'table');
  return {
    entry,
    elements,
    pages,
    pageCount: entry.kind === 'pageKit' ? pages.length : 0,
    size,
    format: entry.kind === 'pageKit' ? formatOf(size) : undefined,
    texts: all.filter(element => TEXT_TYPES.has(element.type)).length,
    formFields: all.filter(element => FORM_TYPES.has(element.type)).length,
    signatures: all.filter(element => element.type === 'signature').length,
    charts: all.filter(element => element.type === 'chart').length,
    table: table ? {
      rows: table.cellData?.length ?? Number(table.style?.rows ?? 0),
      columns: table.cellData?.[0]?.length ?? Number(table.style?.columns ?? 0),
    } : undefined,
    dataFields: dataFieldsOf(all),
    word: wordLevel(all),
  };
}

/** Properties the content filter can narrow by. */
export type ContentProperty = 'dataFields' | 'formFields' | 'wordComplete';

export function hasProperty(meta: ContentMeta, property: ContentProperty): boolean {
  if (property === 'dataFields') return meta.dataFields.length > 0;
  if (property === 'formFields') return meta.formFields > 0;
  return meta.word === 'native';
}
