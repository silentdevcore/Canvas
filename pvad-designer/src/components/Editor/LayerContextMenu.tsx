import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface LayerMenuItem { label: string; disabled?: boolean; danger?: boolean; run: () => void }

/** Pointer and keyboard menu; keep focus in the menu and restore it to the originating tree row. */
export function LayerContextMenu({ x, y, label, items, onClose }: {
  x: number; y: number; label: string; items: LayerMenuItem[]; onClose: () => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = menu.current;
    if (!node) return;
    const bounds = node.getBoundingClientRect();
    node.style.left = `${Math.max(8, Math.min(x, window.innerWidth - bounds.width - 8))}px`;
    node.style.top = `${Math.max(8, Math.min(y, window.innerHeight - bounds.height - 8))}px`;
    node.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [x, y]);
  return createPortal(<div className="editor-layer-menu-backdrop" onPointerDown={onClose}
    onContextMenu={event => { event.preventDefault(); onClose(); }}>
    <div ref={menu} role="menu" aria-label={label} className="editor-layer-context-menu" style={{ left: x, top: y }}
      onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); onClose(); return; }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const buttons = [...(menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
          : (current + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }}>
      {items.map(item => <button key={item.label} type="button" role="menuitem" disabled={item.disabled}
        className={item.danger ? 'is-danger' : undefined} onClick={() => { onClose(); item.run(); }}>{item.label}</button>)}
    </div>
  </div>, document.body);
}
