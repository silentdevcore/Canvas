import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

const STORAGE_KEY = 'pvad.inspector-sections.v1';

function read(): Record<string, boolean> {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as unknown;
    return value && typeof value === 'object' ? value as Record<string, boolean> : {};
  } catch {
    return {};
  }
}

/**
 * Makes every top-level `.editor-settings-section[data-section]` inside `container` collapsible from
 * its heading (click, Enter, Space). The heading gets `role="button"` and `aria-expanded`; collapsed
 * sections get `data-collapsed`. Choices are remembered per section key across sessions.
 * Sections inside an `.editor-inspector-group` stay open: they act as sub-headings there.
 */
export function useCollapsibleSections(container: RefObject<HTMLElement | null>, collapsedByDefault: ReadonlySet<string>, enabled = true): void {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(read);
  const defaults = useRef(collapsedByDefault);
  defaults.current = collapsedByDefault;

  useLayoutEffect(() => {
    const root = container.current;
    if (!root || !enabled) return;
    root.querySelectorAll<HTMLElement>('.editor-settings-section[data-section]').forEach(section => {
      if (section.parentElement?.closest('.editor-inspector-group')) return;
      const heading = section.querySelector<HTMLElement>(':scope > .editor-settings-heading');
      if (!heading) return;
      const key = section.dataset.section!;
      const isCollapsed = collapsed[key] ?? defaults.current.has(key);
      section.toggleAttribute('data-collapsed', isCollapsed);
      heading.dataset.collapsible = key;
      heading.setAttribute('role', 'button');
      heading.setAttribute('aria-expanded', String(!isCollapsed));
      if (heading.tabIndex < 0) heading.tabIndex = 0;
    });
  });

  useEffect(() => {
    const root = container.current;
    if (!root || !enabled) return undefined;
    const toggle = (event: Event) => {
      const target = event.target as HTMLElement;
      const heading = target.closest<HTMLElement>('[data-collapsible]');
      if (!heading || !root.contains(heading)) return;
      // Controls placed inside a heading (e.g. a link toggle) keep their own behaviour.
      const control = target.closest('button, input, select, textarea, a');
      if (control && control !== heading && heading.contains(control)) return;
      if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      const key = heading.dataset.collapsible!;
      setCollapsed(previous => {
        const next = { ...previous, [key]: !(previous[key] ?? defaults.current.has(key)) };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* remembered for this session only */ }
        return next;
      });
    };
    root.addEventListener('click', toggle);
    root.addEventListener('keydown', toggle);
    return () => { root.removeEventListener('click', toggle); root.removeEventListener('keydown', toggle); };
  }, [container, enabled]);
}
