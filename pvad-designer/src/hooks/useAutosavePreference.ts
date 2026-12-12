import { useCallback, useEffect, useState } from 'react';

/**
 * Personal "save automatically" preference, kept per account and organization
 * like the other workspace preferences. Default: on.
 */
export function useAutosavePreference(userId?: string, organizationId?: string | null): [boolean, (enabled: boolean) => void] {
  const key = userId ? `pvad.autosave.v1:${encodeURIComponent(userId)}:${encodeURIComponent(organizationId ?? '')}` : null;
  const read = useCallback(() => {
    if (!key) return true;
    try { return localStorage.getItem(key) !== 'off'; } catch { return true; }
  }, [key]);
  const [enabled, setEnabled] = useState(read);
  useEffect(() => setEnabled(read()), [read]);
  const update = useCallback((next: boolean) => {
    setEnabled(next);
    if (key) try { localStorage.setItem(key, next ? 'on' : 'off'); } catch { /* Session-only preference. */ }
  }, [key]);
  return [enabled, update];
}
