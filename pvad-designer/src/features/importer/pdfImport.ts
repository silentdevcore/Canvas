import { designerMutationHeaders } from '@/auth/designerAuth';

export type ChartRecognition = 'off' | 'safe' | 'review';

export type PdfImportFailure = 'damaged' | 'password' | 'forbidden' | 'tooLarge' | 'offline' | 'cancelled' | 'failed';

export class PdfImportError extends Error {
  constructor(public readonly kind: PdfImportFailure, message: string) {
    super(message);
  }
}

export interface ImportDiagnostic {
  code: string;
  severity: string;
  message: string;
  source?: string | null;
}

export interface ImportedDesign {
  id?: string;
  name?: string;
  pages: Array<{ id: string; elements: Array<{ type: string }>; [key: string]: unknown }>;
  sharedElements?: unknown[];
  sharedLayerTree?: unknown;
  pageSettings?: { width?: number; height?: number; orientation?: string };
  importDiagnostics?: ImportDiagnostic[] | null;
  [key: string]: unknown;
}

export interface UploadOptions {
  chartRecognition: ChartRecognition;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

function failureFor(status: number, message: string): PdfImportFailure {
  if (status === 401 || status === 403) return 'forbidden';
  if (status === 413) return 'tooLarge';
  if (status === 400 && /parse|pdf/i.test(message)) return 'damaged';
  return 'failed';
}

/** Uploads a PDF to the import engine with upload progress and cancellation. */
export async function uploadPdfForImport(file: File, options: UploadOptions): Promise<ImportedDesign> {
  let headers: Record<string, string> = {};
  try {
    headers = await designerMutationHeaders();
  } catch {
    // Without a session the server answers with 401, which is reported below.
  }
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `/api/document/import-pdf-engine?chartRecognition=${encodeURIComponent(options.chartRecognition)}`);
    request.withCredentials = true;
    Object.entries(headers).forEach(([key, value]) => request.setRequestHeader(key, value));
    request.responseType = 'text';
    request.upload.onprogress = event => {
      if (event.lengthComputable) options.onProgress?.(event.loaded / event.total);
    };
    request.upload.onload = () => options.onProgress?.(1);
    request.onerror = () => reject(new PdfImportError('offline', 'The import service is not reachable.'));
    request.onabort = () => reject(new PdfImportError('cancelled', 'The import was cancelled.'));
    request.onload = () => {
      let body: unknown = null;
      try { body = request.responseText ? JSON.parse(request.responseText) : null; } catch { body = null; }
      if (request.status >= 200 && request.status < 300 && body && typeof body === 'object') {
        resolve(body as ImportedDesign);
        return;
      }
      const record = (body ?? {}) as { error?: string; detail?: string; title?: string };
      const message = record.error || record.detail || record.title || `HTTP ${request.status}`;
      reject(new PdfImportError(failureFor(request.status, message), message));
    };
    if (options.signal) {
      if (options.signal.aborted) { request.abort(); return; }
      options.signal.addEventListener('abort', () => request.abort(), { once: true });
    }
    const form = new FormData();
    form.append('file', file);
    request.send(form);
  });
}

/** Parses "1-3, 5, 9-" style page lists (1-based) within 1..max. Invalid parts are ignored. */
export function parsePageRange(value: string, max: number): number[] {
  const pages = new Set<number>();
  value.split(/[,;\s]+/).map(part => part.trim()).filter(Boolean).forEach(part => {
    const match = /^(\d*)\s*-\s*(\d*)$/.exec(part);
    if (match) {
      const start = match[1] ? Number(match[1]) : 1;
      const end = match[2] ? Number(match[2]) : max;
      for (let page = Math.max(1, Math.min(start, end)); page <= Math.min(max, Math.max(start, end)); page += 1) pages.add(page);
      return;
    }
    const page = Number(part);
    if (Number.isInteger(page) && page >= 1 && page <= max) pages.add(page);
  });
  return [...pages].sort((a, b) => a - b);
}

/** Compact range text for a page list, e.g. [1,2,3,5] → "1-3, 5". */
export function formatPageRange(pages: readonly number[]): string {
  const sorted = [...pages].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let index = 0; index < sorted.length; index += 1) {
    const start = sorted[index];
    let end = start;
    while (index + 1 < sorted.length && sorted[index + 1] === end + 1) { index += 1; end += 1; }
    parts.push(start === end ? String(start) : `${start}-${end}`);
  }
  return parts.join(', ');
}

/** Keeps only the selected pages (1-based) of an imported design. */
export function keepPages(design: ImportedDesign, pages: readonly number[]): ImportedDesign {
  const wanted = new Set(pages);
  if (wanted.size === 0 || wanted.size === design.pages.length) return design;
  return { ...design, pages: design.pages.filter((_, index) => wanted.has(index + 1)) };
}

/** Page number named in a diagnostic source such as "PDF page 8". */
export function diagnosticPage(diagnostic: ImportDiagnostic): number | null {
  const match = /page\s+(\d+)/i.exec(diagnostic.source ?? '');
  return match ? Number(match[1]) : null;
}

export interface ImportSummary {
  pages: number;
  texts: number;
  graphics: number;
  charts: number;
}

export function summarizeDesign(design: ImportedDesign): ImportSummary {
  const elements = design.pages.flatMap(page => page.elements ?? []);
  const count = (types: string[]) => elements.filter(element => types.includes(element.type)).length;
  return {
    pages: design.pages.length,
    texts: count(['text', 'richtext']),
    graphics: elements.length - count(['text', 'richtext', 'chart']),
    charts: count(['chart']),
  };
}

/** Diagnostics that need the user's attention before editing. */
export function attentionDiagnostics(design: ImportedDesign): ImportDiagnostic[] {
  return (design.importDiagnostics ?? []).filter(item => item.severity !== 'info');
}
