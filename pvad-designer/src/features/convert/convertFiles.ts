import ExportService from '@/services/ExportService';
import { DEFAULT_PAGE_SETTINGS } from '@/store';
import type { Page, PageSettings, SimpleElement, Template } from '@/types';

export type ConvertKind = 'docx' | 'doc' | 'odt' | 'pptx' | 'markdown' | 'svg' | 'image' | 'pdf' | 'spreadsheet' | 'unknown';
export type ConvertGoal = 'pdf' | 'editor';
export type ImageMethod = 'embed' | 'ocr' | 'rebuild';
export type ConvertFailure = 'unsupported' | 'damaged' | 'forbidden' | 'renderUnavailable' | 'offline' | 'failed';

const EXTENSIONS: Record<string, ConvertKind> = {
  docx: 'docx', doc: 'doc', odt: 'odt', pptx: 'pptx', md: 'markdown', markdown: 'markdown', svg: 'svg',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', bmp: 'image', tiff: 'image', tif: 'image',
  pdf: 'pdf', xlsx: 'spreadsheet', xls: 'spreadsheet', ods: 'spreadsheet', csv: 'spreadsheet',
};

export const CONVERTIBLE_ACCEPT = '.docx,.doc,.odt,.pptx,.md,.markdown,.svg,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff,.tif,.pdf,.xlsx,.xls,.ods,.csv';
/** Images OCR and image analysis accept (no GIF). */
const OCR_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'tif']);
const ANALYSIS_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg']);

export function extensionOf(file: Pick<File, 'name'>): string {
  return file.name.split('.').pop()?.toLowerCase() ?? '';
}

export function detectKind(file: Pick<File, 'name' | 'type'>): ConvertKind {
  const byExtension = EXTENSIONS[extensionOf(file)];
  if (byExtension) return byExtension;
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('image/')) return 'image';
  return 'unknown';
}

/** Whether a kind is converted on this page (PDFs and spreadsheets have their own pages). */
export const isConvertible = (kind: ConvertKind) => !['pdf', 'spreadsheet', 'unknown'].includes(kind);

export function supportsImageMethod(file: Pick<File, 'name'>, method: ImageMethod): boolean {
  const ext = extensionOf(file);
  if (method === 'ocr') return OCR_IMAGE_EXTENSIONS.has(ext);
  if (method === 'rebuild') return ANALYSIS_IMAGE_EXTENSIONS.has(ext);
  return true;
}

export class ConvertError extends Error {
  constructor(public readonly kind: ConvertFailure, message: string) {
    super(message);
  }
}

export function classifyError(error: unknown, stage: 'import' | 'render'): ConvertError {
  if (error instanceof ConvertError) return error;
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof TypeError && /fetch|network/i.test(message)) return new ConvertError('offline', message);
  if (/rights|capability|403|forbidden/i.test(message)) return new ConvertError('forbidden', message);
  if (stage === 'render' && /(503|licen[cs]e|PVADLIC|HTTP 5\d\d)/i.test(message)) return new ConvertError('renderUnavailable', message);
  if (stage === 'import' && /(could not|parse|invalid|corrupt|unsupported|HTTP 400)/i.test(message)) return new ConvertError('damaged', message);
  return new ConvertError('failed', message);
}

export interface ImportedDocument {
  id?: string;
  name?: string;
  pages?: Page[];
  sharedElements?: SimpleElement[];
  sharedLayerTree?: unknown;
  pageSettings?: { width?: number; height?: number; orientation?: string };
  importDiagnostics?: Array<{ severity: string; message: string; source?: string | null }> | null;
}

/** Imports a document or image file into a design (without opening the editor). */
export async function importDocument(file: File, kind: ConvertKind, options: { markdownAssetBaseUri?: string } = {}): Promise<ImportedDocument> {
  switch (kind) {
    case 'docx': return await ExportService.importDocx(file) as ImportedDocument;
    case 'doc': return await ExportService.importDoc(file) as ImportedDocument;
    case 'odt': return await ExportService.importOdt(file) as ImportedDocument;
    case 'pptx': return await ExportService.importPptx(file) as ImportedDocument;
    case 'markdown': return await ExportService.importMarkdown(file, options.markdownAssetBaseUri) as ImportedDocument;
    case 'svg': return await ExportService.importSvg(file) as ImportedDocument;
    case 'image': return await ExportService.importImage(file) as ImportedDocument;
    default: throw new ConvertError('unsupported', `Unsupported file type: .${extensionOf(file)}`);
  }
}

/** Renders an imported design to a PDF with the regular PDF service. */
export async function renderDocumentPdf(design: ImportedDocument, name: string): Promise<Blob> {
  const pages = design.pages?.length ? design.pages : [{ id: 'page-1', elements: [] }];
  const template = {
    id: design.id ?? `convert-${Date.now()}`,
    name,
    category: 'imported',
    description: '',
    pages,
    sharedElements: design.sharedElements ?? [],
    data: {},
  } as unknown as Template;
  const pageSettings: PageSettings = {
    ...DEFAULT_PAGE_SETTINGS,
    margins: { top: 0, right: 0, bottom: 0, left: 0 },
    ...(design.pageSettings?.width && design.pageSettings?.height
      ? {
        width: design.pageSettings.width,
        height: design.pageSettings.height,
        orientation: (design.pageSettings.orientation === 'landscape' ? 'landscape' : 'portrait') as PageSettings['orientation'],
      }
      : {}),
  };
  return ExportService.renderDesignPdfBlob(template, pages, design.sharedElements ?? [], pageSettings);
}

export function pdfFileName(file: Pick<File, 'name'>): string {
  return `${file.name.replace(/\.[^.]+$/, '')}.pdf`;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const OCR_LANGUAGE_CODES = [
  'eng', 'deu', 'fra', 'spa', 'ita', 'por', 'nld', 'pol', 'swe', 'dan',
  'nor', 'fin', 'ces', 'rus', 'ukr', 'ell', 'chi_sim', 'jpn', 'kor', 'ara',
] as const;

export const PAGE_SIZES = [
  { id: 'a4', widthPt: 595, heightPt: 842 },
  { id: 'original' },
  { id: 'a5', widthPt: 420, heightPt: 595 },
  { id: 'a3', widthPt: 842, heightPt: 1191 },
  { id: 'letter', widthPt: 612, heightPt: 792 },
] as const;
