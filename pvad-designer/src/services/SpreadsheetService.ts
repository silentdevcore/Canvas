import type { Workbook } from '../spreadsheet/types';
import { deleteDesignerAsset, designerAssetContentUrl, uploadDesignerImage } from './designerAssetApi';

export class SpreadsheetImportError extends Error {
  constructor(public readonly kind: 'account' | 'role' | 'authentication' | 'failed') {
    super(({ account: 'This import is not included in your account rights.', role: 'Your role does not allow this import.',
      authentication: 'Sign in before importing a spreadsheet.', failed: 'The spreadsheet could not be imported.' })[kind]);
    this.name = 'SpreadsheetImportError';
  }
}

export interface PreparedWorkbookAssets {
  workbook: Workbook;
  commit: () => void;
  rollback: () => Promise<void>;
}

export interface ValidationIssue { severity: string; path: string; message: string; }
export interface ValidationResult {
  valid: boolean;
  version: string;
  supportedVersion: string;
  issues: ValidationIssue[];
}

/** Calls the backend Spreadsheet SDK endpoints (round-trips a workbook to/from .xlsx). */
export class SpreadsheetService {
  private static readonly API_BASE_URL = '/api';
  private static readonly XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  static safeFileStem(name: string | null | undefined): string {
    const normalized = (name ?? '').trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f\s]+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '')
      .slice(0, 180);
    return normalized || 'workbook';
  }

  private static responseFileName(response: Response): string | undefined {
    const disposition = response.headers.get('Content-Disposition') ?? '';
    const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const plain = disposition.match(/filename="?([^";]+)"?/i);
    const candidate = encoded ? decodeURIComponent(encoded[1]) : plain?.[1];
    if (!candidate) return undefined;
    const leaf = candidate.split(/[\\/]/).pop() ?? '';
    const stem = leaf.replace(/\.xlsx$/i, '');
    return `${this.safeFileStem(stem)}.xlsx`;
  }

  private static downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  private static readPrefix(blob: Blob, length: number): Promise<Uint8Array> {
    const slice = blob.slice(0, length);
    if (typeof slice.arrayBuffer === 'function') {
      return slice.arrayBuffer().then(buffer => new Uint8Array(buffer));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(reader.error ?? new Error('Spreadsheet export could not be inspected.'));
      reader.readAsArrayBuffer(slice);
    });
  }

  /** Validate a workbook (structural + schemaVersion checks) server-side. */
  static async validate(workbook: Workbook): Promise<ValidationResult> {
    const res = await fetch(`${this.API_BASE_URL}/spreadsheet/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workbook),
    });
    if (!res.ok) throw new Error(`Validation failed (${res.status})`);
    return res.json();
  }

  /** Export a workbook to .xlsx and trigger a download. */
  static async exportXlsx(workbook: Workbook, fileName?: string): Promise<void> {
    const hydrated = await this.hydrateImages(workbook);
    const res = await fetch(`${this.API_BASE_URL}/spreadsheet/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hydrated),
    });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    const blob = await res.blob();
    const contentType = (res.headers.get('Content-Type') ?? blob.type).split(';')[0].trim().toLowerCase();
    if (contentType !== this.XLSX_MIME)
      throw new Error(`Export returned '${contentType || 'unknown'}' instead of an Excel workbook.`);
    const prefix = await this.readPrefix(blob, 4);
    if (prefix[0] !== 0x50 || prefix[1] !== 0x4b)
      throw new Error('Export returned invalid Excel workbook data.');
    const fallback = `${this.safeFileStem(fileName || workbook.name)}.xlsx`;
    this.downloadBlob(blob, this.responseFileName(res) ?? fallback);
  }

  static exportText(content: string, workbookName: string | null | undefined, format: 'csv' | 'json'): void {
    const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json';
    this.downloadBlob(new Blob([content], { type: mime }), `${this.safeFileStem(workbookName)}.${format}`);
  }

  /** Import an .xlsx file into a workbook model. */
  static async importXlsx(file: File): Promise<Workbook> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${this.API_BASE_URL}/spreadsheet/import`, { method: 'POST', body: fd });
    if (!res.ok) {
      const problem = await res.json().catch(() => null);
      throw new SpreadsheetImportError(res.status === 401 ? 'authentication' :
        res.status === 403 && problem?.code === 'PVAD_ACCOUNT_CAPABILITY_DENIED' ? 'account' :
        res.status === 403 && problem?.code === 'PVAD_DESIGNER_PERMISSION_REQUIRED' ? 'role' : 'failed');
    }
    return this.storeEmbeddedImages(await res.json() as Workbook);
  }

  /** Migrates legacy/imported data URLs into organization-owned assets before the workbook enters the store. */
  static async storeEmbeddedImages(workbook: Workbook): Promise<Workbook> {
    const prepared = await this.prepareEmbeddedImages(workbook);
    prepared.commit();
    return prepared.workbook;
  }

  /** Prepares embedded images so callers can roll back uploads if applying the workbook fails. */
  static async prepareEmbeddedImages(workbook: Workbook): Promise<PreparedWorkbookAssets> {
    const copy = structuredClone(workbook);
    const uploadedAssetIds: string[] = [];
    let settled = false;
    try {
      for (const sheet of copy.sheets) {
        for (const image of sheet.images ?? []) {
          if (!image.data) continue;
          const blob = await (await fetch(image.data)).blob();
          const asset = await uploadDesignerImage(new File(
            [blob],
            image.fileName || `spreadsheet-image.${assetExtension(blob.type)}`,
            { type: blob.type },
          ));
          uploadedAssetIds.push(asset.id);
          image.assetId = asset.id;
          image.contentUrl = asset.contentUrl;
          image.contentType = asset.contentType;
          delete image.data;
        }
      }
      return {
        workbook: copy,
        commit: () => { settled = true; },
        rollback: async () => {
          if (settled) return;
          settled = true;
          await Promise.allSettled(uploadedAssetIds.map(assetId => deleteDesignerAsset(assetId)));
        },
      };
    } catch (error) {
      await Promise.allSettled(uploadedAssetIds.map(assetId => deleteDesignerAsset(assetId)));
      throw error;
    }
  }

  static async buildPortableWorkbook(workbook: Workbook): Promise<Workbook> {
    const copy = structuredClone(workbook);
    await Promise.all(copy.sheets.flatMap(sheet => (sheet.images ?? []).map(async image => {
      if (!image.assetId) return;
      const response = await fetch(designerAssetContentUrl(image.assetId));
      if (!response.ok) throw new Error(`Spreadsheet image could not be loaded (${response.status}).`);
      image.data = await blobToDataUrl(await response.blob());
      delete image.assetId;
      delete image.contentUrl;
    })));
    return copy;
  }

  private static hydrateImages(workbook: Workbook): Promise<Workbook> {
    return this.buildPortableWorkbook(workbook);
  }

  private static async post(path: string, body: unknown): Promise<Response> {
    const res = await fetch(`${this.API_BASE_URL}/spreadsheet/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const problem = await res.json().catch(() => null) as { error?: string; code?: string } | null;
      const error = new Error(problem?.error || `Request failed (${res.status})`) as Error & { status?: number; code?: string };
      error.status = res.status;
      error.code = problem?.code;
      throw error;
    }
    return res;
  }

  /** Server-side export to XLS or TSV (XLSX keeps its own checked path). */
  static async exportServer(workbook: Workbook, format: 'xls' | 'tsv'): Promise<void> {
    const res = await this.post(`export?format=${format}`, await this.hydrateImages(workbook));
    this.downloadBlob(await res.blob(), `${this.safeFileStem(workbook.name)}.${format}`);
  }

  /** Renders one sheet as PDF, HTML or PNG and downloads it. */
  static async render(workbook: Workbook, sheet: number, format: 'pdf' | 'html' | 'png'): Promise<void> {
    const res = await this.post(`render?format=${format}&sheet=${sheet}`, await this.hydrateImages(workbook));
    const blob = await res.blob();
    if (format === 'pdf') {
      const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
      if (String.fromCharCode(...head) !== '%PDF-') throw new Error('The server did not return a PDF.');
    }
    this.downloadBlob(blob, `${this.safeFileStem(workbook.name)}.${format}`);
  }

  /** Converts one sheet into a PVAD design (a table) for the PDF editor. */
  static async toDesign(workbook: Workbook, sheet: number): Promise<Record<string, unknown>> {
    const res = await this.post(`to-design?sheet=${sheet}`, await this.hydrateImages(workbook));
    return res.json();
  }

  /** Sorts a range of one sheet by a key column (offset within the range). */
  static async sort(workbook: Workbook, sheet: number, range: string, keyColumn: number, ascending: boolean): Promise<Workbook> {
    const query = new URLSearchParams({ sheet: String(sheet), range, keyColumn: String(keyColumn), ascending: String(ascending) });
    const res = await this.post(`sort?${query}`, workbook);
    return res.json();
  }

  /** Replaces text in all text and formula cells; returns the workbook and the number of changes. */
  static async findReplace(workbook: Workbook, find: string, replace: string, matchCase: boolean): Promise<{ workbook: Workbook; count: number }> {
    const query = new URLSearchParams({ find, replace, matchCase: String(matchCase) });
    const res = await this.post(`find-replace?${query}`, workbook);
    return res.json();
  }

  /** Builds a workbook from JSON row objects (bold header row plus one row per object). */
  static async fromData(rows: Array<Record<string, unknown>>, sheetName: string): Promise<Workbook> {
    const res = await this.post(`from-data?sheetName=${encodeURIComponent(sheetName)}`, rows);
    return res.json();
  }
}

const assetExtension = (contentType: string) => contentType === 'image/jpeg' ? 'jpg' : 'png';

const blobToDataUrl = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error ?? new Error('Spreadsheet image could not be read.'));
  reader.readAsDataURL(blob);
});
