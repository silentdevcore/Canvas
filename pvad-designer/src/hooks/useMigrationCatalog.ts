import { useEffect, useState } from 'react';

export interface MigrationCatalogProvider {
  providerKey: string;
  displayName: string;
  domain: string;
  kind: string;
  providerFamily?: string;
  requiredPermission?: string;
  inputs?: Array<{ id: string; fileExtensions: string[] }>;
}

/** Migration frameworks from the server catalog (readable without approval). */
export function useMigrationCatalog(): { providers: MigrationCatalogProvider[] | null; failed: boolean } {
  const [providers, setProviders] = useState<MigrationCatalogProvider[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetch('/api/pvad/v1/migrations/catalog', { credentials: 'include' })
      .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
      .then((body: { providers?: MigrationCatalogProvider[] }) => {
        if (active) setProviders((body.providers ?? []).filter(provider => provider.providerKey !== 'auto'));
      })
      .catch(() => { if (active) { setProviders([]); setFailed(true); } });
    return () => { active = false; };
  }, []);
  return { providers, failed };
}
