import type { DesignerUser } from '@/auth/designerAuth';
import { designerPermissionDenial, designerPermissions } from '@/auth/designerPermissions';

export type DroppedKind = 'pdf' | 'document' | 'image' | 'spreadsheet' | 'report' | 'json' | 'unknown';
export type RouteKey = 'viewer' | 'import' | 'convert' | 'images' | 'spreadsheet' | 'migration';

export interface FileRoute {
  key: RouteKey;
  /** Whether the route takes all files of the group or only the first one. */
  multiple: boolean;
  denial: 'role' | 'account' | 'approval' | null;
}

export interface DroppedGroup {
  kind: DroppedKind;
  files: File[];
  routes: FileRoute[];
}

const DOCUMENTS = ['docx', 'doc', 'pptx', 'odt', 'md', 'markdown', 'svg'];
const IMAGES = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tif', 'tiff'];
const SPREADSHEETS = ['xlsx', 'xls', 'csv', 'tsv'];
const REPORTS = ['rdl', 'rdlc', 'rdlx', 'repx', 'mrt', 'mrz', 'frx', 'trdp', 'trdx', 'rpx', 'jrxml', 'cs', 'vb'];

const extensionOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';

export function kindOf(file: Pick<File, 'name' | 'type'>): DroppedKind {
  const ext = extensionOf(file.name);
  if (ext === 'pdf' || file.type === 'application/pdf') return 'pdf';
  if (DOCUMENTS.includes(ext)) return 'document';
  if (IMAGES.includes(ext) || file.type.startsWith('image/')) return 'image';
  if (SPREADSHEETS.includes(ext)) return 'spreadsheet';
  if (REPORTS.includes(ext)) return 'report';
  if (ext === 'json') return 'json';
  return 'unknown';
}

const MIGRATION_PERMISSIONS = [
  designerPermissions.migrationRead, designerPermissions.migrationPdfRead,
  designerPermissions.migrationReportRead, designerPermissions.migrationSpreadsheetRead,
];

function route(user: DesignerUser, key: RouteKey): FileRoute {
  const permissions: Record<RouteKey, readonly string[]> = {
    viewer: [designerPermissions.pdfViewerRead],
    import: [designerPermissions.pdfImport],
    convert: [designerPermissions.pdfConvert],
    images: [designerPermissions.pdfConvert],
    spreadsheet: [designerPermissions.spreadsheetImport],
    migration: MIGRATION_PERMISSIONS,
  };
  return {
    key,
    multiple: key === 'convert' || key === 'images',
    denial: designerPermissionDenial(user, permissions[key]),
  };
}

const ROUTES: Record<DroppedKind, RouteKey[]> = {
  pdf: ['viewer', 'import'],
  document: ['convert'],
  image: ['images'],
  spreadsheet: ['spreadsheet'],
  report: ['migration'],
  json: ['spreadsheet', 'migration'],
  unknown: ['migration'],
};

const ORDER: DroppedKind[] = ['pdf', 'document', 'image', 'spreadsheet', 'report', 'json', 'unknown'];

/** Groups the files by kind; each group lists the ways it can be opened, allowed ones first. */
export function groupDroppedFiles(user: DesignerUser, files: File[]): DroppedGroup[] {
  const byKind = new Map<DroppedKind, File[]>();
  files.forEach(file => {
    const kind = kindOf(file);
    byKind.set(kind, [...(byKind.get(kind) ?? []), file]);
  });
  return ORDER.filter(kind => byKind.has(kind)).map(kind => ({
    kind,
    files: byKind.get(kind)!,
    routes: ROUTES[kind].map(key => route(user, key)),
  }));
}
