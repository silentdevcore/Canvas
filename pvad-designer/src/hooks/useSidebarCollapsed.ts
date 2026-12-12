import { useEffect, useState } from 'react';

/** Persists a hub sidebar's collapsed/expanded state per storage key across navigation and reloads. */
const isPhone = () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 900px)').matches;

export function useSidebarCollapsed(storageKey: string, defaultCollapsed = false): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    // On phones the sidebar is an overlay menu: it always starts closed, whatever was stored on a desktop.
    if (isPhone()) return true;
    try {
      const stored = localStorage.getItem(storageKey);
      return stored === null ? defaultCollapsed : stored === '1';
    } catch {
      return defaultCollapsed;
    }
  });

  useEffect(() => {
    if (isPhone()) return;
    try {
      localStorage.setItem(storageKey, collapsed ? '1' : '0');
    } catch {
      // Storage unavailable (private browsing, etc.) — collapsed state just won't persist.
    }
  }, [storageKey, collapsed]);

  return [collapsed, () => setCollapsed(value => !value)];
}
