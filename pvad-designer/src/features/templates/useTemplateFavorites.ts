import { useCallback, useEffect, useMemo, useState } from 'react';

export const TEMPLATE_FAVORITES_KEY = 'pvad.templates.favorites.v1';

export function readTemplateFavorites(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(TEMPLATE_FAVORITES_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeTemplateFavorites(ids: readonly string[]) {
  try {
    window.localStorage.setItem(TEMPLATE_FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Storage can be unavailable (private mode, quota); favorites then last for this visit.
  }
}

/** Catalog favorites, kept in this browser. */
export function useTemplateFavorites() {
  const [ids, setIds] = useState<string[]>(readTemplateFavorites);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === TEMPLATE_FAVORITES_KEY) setIds(readTemplateFavorites());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const favorites = useMemo(() => new Set(ids), [ids]);

  const toggle = useCallback((id: string) => {
    setIds(current => {
      const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
      writeTemplateFavorites(next);
      return next;
    });
  }, []);

  return { favorites, toggle };
}
