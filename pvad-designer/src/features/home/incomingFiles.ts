/**
 * Files chosen on the start page and handed to the page that processes them.
 * Kept in memory only: the hand-over happens within one client-side navigation.
 */
export type IncomingTarget = 'convert' | 'import' | 'spreadsheet' | 'migration';

let pending: { target: IncomingTarget; files: File[] } | null = null;

export function handOverFiles(target: IncomingTarget, files: File[]): void {
  pending = files.length > 0 ? { target, files } : null;
}

/** Returns the files meant for this page once; later calls return null. */
export function takeIncomingFiles(target: IncomingTarget): File[] | null {
  if (!pending || pending.target !== target) return null;
  const { files } = pending;
  pending = null;
  return files;
}
