/**
 * Recent migrations, kept only in this browser (Local Storage), separately per
 * user and organization. Cleared on sign-out and organization change.
 */
export interface MigrationHistoryEntry {
  id: string;
  at: string;
  /** Account capability of the area, e.g. migration.pdf.code. */
  capability: string;
  provider: string;
  providerName: string;
  fileName: string | null;
  lines: number;
  converted: number;
  review: number;
  missing: number;
  /** Source text to reopen the migration; null for binary packages or very large sources. */
  source: string | null;
}

const PREFIX = 'pvad-designer-migration-history-v1:';
export const MIGRATION_HISTORY_LIMIT = 10;
export const MIGRATION_HISTORY_SOURCE_LIMIT = 200_000;

const storageKey = (userId: string, organizationId: string | null) => `${PREFIX}${userId}:${organizationId ?? 'personal'}`;

export function readMigrationHistory(userId: string, organizationId: string | null): MigrationHistoryEntry[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(userId, organizationId)) ?? '[]');
    return Array.isArray(value) ? value.filter(item => item && typeof item.id === 'string' && typeof item.provider === 'string') : [];
  } catch {
    return [];
  }
}

function write(userId: string, organizationId: string | null, entries: MigrationHistoryEntry[]): void {
  try {
    if (entries.length === 0) localStorage.removeItem(storageKey(userId, organizationId));
    else localStorage.setItem(storageKey(userId, organizationId), JSON.stringify(entries));
  } catch {
    // Storage full or unavailable: the history is a convenience only.
  }
}

export function recordMigrationHistory(
  userId: string,
  organizationId: string | null,
  entry: Omit<MigrationHistoryEntry, 'id' | 'at'>,
): MigrationHistoryEntry[] {
  const source = entry.source && entry.source.length <= MIGRATION_HISTORY_SOURCE_LIMIT ? entry.source : null;
  const next: MigrationHistoryEntry = {
    ...entry, source, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: new Date().toISOString(),
  };
  // Converting the same source again replaces its earlier entry.
  const entries = [next, ...readMigrationHistory(userId, organizationId).filter(item =>
    !(item.provider === next.provider && item.fileName === next.fileName && item.source === next.source))]
    .slice(0, MIGRATION_HISTORY_LIMIT);
  write(userId, organizationId, entries);
  return entries;
}

export function removeMigrationHistoryEntry(userId: string, organizationId: string | null, id: string): MigrationHistoryEntry[] {
  const entries = readMigrationHistory(userId, organizationId).filter(item => item.id !== id);
  write(userId, organizationId, entries);
  return entries;
}

export function removeMigrationHistoryWhere(
  userId: string,
  organizationId: string | null,
  predicate: (entry: MigrationHistoryEntry) => boolean,
): MigrationHistoryEntry[] {
  const entries = readMigrationHistory(userId, organizationId).filter(entry => !predicate(entry));
  write(userId, organizationId, entries);
  return entries;
}

export function clearMigrationHistory(userId: string, organizationId: string | null): void {
  write(userId, organizationId, []);
}

/** Removes the history of every user on this device (sign-out, organization change). */
export function clearAllMigrationHistory(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // Storage is unavailable.
  }
}
