import type { DesignerUser } from '@/auth/designerAuth';
import { designerPermissions, formatCapability, hasAccountCapability, hasDesignerPermission } from '@/auth/designerPermissions';

export type ExportTarget = 'xlsx' | 'xls' | 'csv' | 'tsv' | 'json' | 'pdf' | 'html' | 'png' | 'toPdf';

/**
 * One decision for the export menu and the export handler. Every file format needs the role right to
 * export spreadsheets and the account capability for that format – also formats written in the
 * browser (CSV, JSON): where the file is produced does not change what the account includes.
 * "Use in a PDF document" opens the PDF editor and needs the right to create PDFs instead.
 */
export function exportAllowed(user: DesignerUser | undefined, target: ExportTarget): boolean {
  if (!user) return false;
  if (target === 'toPdf') return hasDesignerPermission(user, designerPermissions.pdfCreate);
  return hasDesignerPermission(user, designerPermissions.spreadsheetExport)
    && hasAccountCapability(user, formatCapability('export', target));
}

/** Runs an export only when it is allowed; returns whether it ran. */
export async function runAllowedExport(user: DesignerUser | undefined, target: ExportTarget, perform: () => Promise<void> | void): Promise<boolean> {
  if (!exportAllowed(user, target)) return false;
  await perform();
  return true;
}
