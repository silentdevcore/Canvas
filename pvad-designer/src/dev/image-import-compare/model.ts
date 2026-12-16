export type Engine = 'image' | 'ocr';
export type Data = Record<string, unknown>;
export interface Design extends Data { pages: Array<{ elements: Element[] }>; sharedElements?: Element[]; }
export interface Element extends Data { type?: string; content?: unknown; children?: Element[]; }
export interface ImportResult {
  design: Design;
  diagnostics: Data;
  warnings: string[];
  overlay?: string;
  elapsedMs: number;
}
export const engines: Engine[] = ['image', 'ocr'];
export const labels = { image: 'Bild einbetten (ohne OCR)', ocr: 'Tesseract OCR' };

export function unpack(body: Data, elapsedMs: number): ImportResult {
  const design = (body.design ?? body.Design ?? body) as Design;
  if (!Array.isArray(design.pages) || !design.pages.length)
    throw new Error('Die Antwort enthält kein auswertbares Dokument.');
  return {
    design,
    diagnostics: (body.diagnostics ?? body.Diagnostics ?? {}) as Data,
    warnings: ((body.warnings ?? body.Warnings ?? []) as unknown[]).filter((w): w is string => typeof w === 'string'),
    overlay: typeof (body.debugOverlay ?? body.DebugOverlay) === 'string' ? String(body.debugOverlay ?? body.DebugOverlay) : undefined,
    elapsedMs,
  };
}
export function allElements(design: Design): Element[] {
  const flatten = (elements: Element[]): Element[] => elements.flatMap(e => [e, ...flatten(Array.isArray(e.children) ? e.children : [])]);
  return flatten([...design.pages.flatMap(p => Array.isArray(p.elements) ? p.elements : []), ...(design.sharedElements ?? [])]);
}
function tableText(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(tableText);
  if (!value || typeof value !== 'object') return [];
  const item = value as Data;
  if (typeof item.text === 'string') return [item.text];
  return Object.values(item).flatMap(tableText);
}
export function recognizedText(result: ImportResult): string {
  return allElements(result.design).flatMap(e => {
    if (['text', 'richtext'].includes(e.type ?? '') && typeof e.content === 'string') return [e.content];
    if (e.type === 'table') return tableText(e.cellData ?? e.tableCellData);
    return [];
  }).join('\n');
}
export async function errorMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => ({}));
  const message = body.code === 'PVADLIC001'
    ? 'Die lokale API hat keine native Produktlizenz geladen. Der Bildimport wurde nicht gestartet. Für den Vergleich muss die lokale Testlizenz aktiviert werden.'
    : body.error || body.detail || body.title || response.statusText || 'Anfrage fehlgeschlagen';
  return `${message}${body.code ? ` (${body.code})` : ''} · HTTP ${response.status}`;
}
export async function importImage(engine: Engine, file: File, options: { language: string; mode: string; background: boolean }, signal: AbortSignal): Promise<ImportResult> {
  const form = new FormData();
  form.append('file', file);
  if (engine === 'ocr') {
    form.append('pageWidthPt', '595');
    form.append('pageHeightPt', '842');
    form.append('includeDiagnostics', 'true');
    form.append('includeDebugOverlay', 'true');
    form.append('languages', options.language);
    form.append('layoutMode', options.mode);
    form.append('includeBackgroundImage', String(options.background));
    form.append('includeOcrPages', 'false');
  }
  const start = performance.now();
  const response = await fetch(engine === 'image' ? '/api/pvad/document/import-image' : '/api/pvad/document/convert-image-to-pdf?debug=true', {
    method: 'POST', body: form, signal,
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return unpack(await response.json(), performance.now() - start);
}
