import { documentHandoffKeys, writeDocumentHandoff } from '@/auth/documentHandoff';

/** Source passed from the Migration overview (drop zone, history) to a migration workspace. */
export interface MigrationSourceHandoff {
  provider: string;
  fileName: string | null;
  /** Text sources (code, XML, JSON). */
  text?: string;
  /** Binary sources such as zipped report packages. */
  base64?: string;
}

export const base64ToBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
};

/** Workspace URL of a framework: the area route with the framework preselected. */
export const migrationWorkspaceUrl = (areaRoute: string, provider: string): string =>
  `${areaRoute.split('?')[0]}?provider=${encodeURIComponent(provider)}`;

export function handOverMigrationSource(source: MigrationSourceHandoff): void {
  writeDocumentHandoff(documentHandoffKeys.migrationSource, source);
}
