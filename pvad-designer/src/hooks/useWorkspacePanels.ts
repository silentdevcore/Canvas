import { useCallback, useEffect, useState } from 'react';

export const LEFT_PANELS = ['elements', 'pages', 'layers'] as const;
export type LeftPanel = typeof LEFT_PANELS[number];
export type PanelSide = 'left' | 'right';
export interface WorkspacePanels {
  /** Which panels are available at all (View menu). */
  visible: Record<LeftPanel | 'properties' | 'guides', boolean>;
  active: LeftPanel;
  /** Whether each side's panel content is expanded next to its icon rail. */
  open: Record<PanelSide, boolean>;
  smartSnapping: boolean;
}
export const defaultWorkspacePanels = (): WorkspacePanels => ({
  visible: { elements: true, pages: true, layers: true, properties: true, guides: true }, smartSnapping: true, active: 'elements',
  open: { left: true, right: true },
});
function read(key: string | null): WorkspacePanels {
  const defaults = defaultWorkspacePanels();
  if (!key) return defaults;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!value || typeof value.visible !== 'object' || !value.visible) return defaults;
    for (const panel of [...LEFT_PANELS, 'properties', 'guides'] as const) {
      if (typeof value.visible[panel] === 'boolean') defaults.visible[panel] = value.visible[panel];
    }
    if (typeof value.smartSnapping === 'boolean') defaults.smartSnapping = value.smartSnapping;
    if (value.open && typeof value.open === 'object') {
      for (const side of ['left', 'right'] as const) {
        if (typeof value.open[side] === 'boolean') defaults.open[side] = value.open[side];
      }
    }
    const active = LEFT_PANELS.find(panel => panel === value.active && defaults.visible[panel]);
    defaults.active = active ?? LEFT_PANELS.find(panel => defaults.visible[panel]) ?? 'elements';
  } catch { /* Storage unavailable or malformed: use the standard workspace. */ }
  return defaults;
}

/** Preferences never enter document history; account changes cannot reuse another user's state. */
export function useWorkspacePanels(userId?: string, organizationId?: string | null) {
  const key = userId ? `pvad.workspace-panels.v1:${encodeURIComponent(userId)}:${encodeURIComponent(organizationId ?? '')}` : null;
  const [stored, setStored] = useState(() => ({ key, value: read(key) }));
  const [focus, setFocus] = useState({ key, enabled: false });
  const setFocusMode = useCallback((enabled: boolean) => setFocus({ key, enabled }), [key]);
  useEffect(() => setFocus({ key, enabled: false }), [key]);
  const focusMode = focus.key === key && focus.enabled;
  const value = stored.key === key ? stored.value : read(key);
  const update = (next: WorkspacePanels) => {
    setStored({ key, value: next });
    if (key) try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session-only preferences. */ }
  };
  return {
    ...value,
    focusMode, setFocusMode,
    leftVisible: LEFT_PANELS.some(panel => value.visible[panel]),
    /** Shows a left panel and expands the left side. */
    select: (active: LeftPanel) => {
      if (value.visible[active]) update({ ...value, active, open: { ...value.open, left: true } });
    },
    setOpen: (side: PanelSide, open: boolean) => {
      if (value.open[side] !== open) update({ ...value, open: { ...value.open, [side]: open } });
    },
    toggle: (panel: LeftPanel | 'properties' | 'guides') => {
      const visible = { ...value.visible, [panel]: !value.visible[panel] };
      update({ ...value, visible, active: visible[value.active] ? value.active : LEFT_PANELS.find(item => visible[item]) ?? 'elements' });
    },
    toggleSnapping: () => update({ ...value, smartSnapping: !value.smartSnapping }),
    reset: () => update(defaultWorkspacePanels()),
  };
}
