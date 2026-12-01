import type { ComponentType, ReactNode } from 'react';

export interface WorkspaceRailItem {
  id: string;
  label: string;
  icon: ComponentType<{ 'aria-hidden'?: boolean | 'true' }>;
  /** True while this item's panel is shown; clicking it again collapses the panel. */
  pressed: boolean;
  disabled?: boolean;
  title?: string;
  /** Small marker such as a selection count or a pending-changes dot. */
  badge?: ReactNode;
  onClick: () => void;
}

/** Narrow icon column beside a workspace panel. It stays visible while the panel is collapsed. */
export function WorkspaceRail({ label, side, items }: { label: string; side: 'left' | 'right'; items: WorkspaceRailItem[] }) {
  return <div className={`editor-workspace-rail editor-workspace-rail--${side}`} role="group" aria-label={label}>
    {items.map(({ id, label: itemLabel, icon: Icon, pressed, disabled, title, badge, onClick }) => (
      <button key={id} type="button" data-rail-item={id} aria-pressed={pressed} disabled={disabled} title={title ?? itemLabel}
        className={pressed ? 'is-active' : undefined} onClick={onClick}>
        <Icon aria-hidden="true" />
        <span className="editor-workspace-rail-label">{itemLabel}</span>
        {badge !== undefined && badge !== null && badge !== false && <span className="editor-workspace-rail-badge" aria-hidden="true">{badge}</span>}
      </button>
    ))}
  </div>;
}
