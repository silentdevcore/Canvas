import type { DesignerUser } from '@/auth/designerAuth';
import { formatCapability, hasAccountCapability } from '@/auth/designerPermissions';
import { SpreadsheetService } from '@/services/SpreadsheetService';
import { jsonToWorkbook } from './io';
import type { Workbook } from './types';

/**
 * File formats a spreadsheet can be opened from – one definition for the import page and the editor's
 * File menu. External formats need the account's import capability; the native Workbook JSON is always
 * accepted. XLS stays deferred and is never offered.
 */
export function spreadsheetImportFormats(user: DesignerUser | undefined, variant: 'import' | 'edit' = 'import'): string[] {
  if (variant === 'edit') return ['json'];
  return [...['xlsx', 'csv', 'tsv'].filter(format => hasAccountCapability(user, formatCapability('import', format))), 'json'];
}

export const acceptAttribute = (formats: string[]) => formats.map(format => `.${format}`).join(',');

export const extensionOf = (file: Pick<File, 'name'>) => file.name.split('.').pop()?.toLowerCase() ?? '';

/** Why a file cannot be opened, as a `common:permissions.*` key, or null when it can. */
export function importRefusal(file: Pick<File, 'name'>, formats: string[]): 'permissions.xlsDeferred' | 'permissions.formatDenied' | null {
  const ext = extensionOf(file);
  if (ext === 'xls') return 'permissions.xlsDeferred';
  return formats.includes(ext) ? null : 'permissions.formatDenied';
}

/** Reads an allowed file: Workbook JSON in the browser, everything else through the server import. */
export async function readSpreadsheetFile(file: File): Promise<Workbook> {
  return extensionOf(file) === 'json'
    ? SpreadsheetService.storeEmbeddedImages(jsonToWorkbook(await file.text()))
    : SpreadsheetService.importXlsx(file);
}
