import { useEffect, useId, useRef, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { FiMoreHorizontal } from 'react-icons/fi';

export type InspectorSection = 'design' | 'data';

export interface InspectorHeaderAction {
  id: string;
  label: string;
  icon: ComponentType<{ 'aria-hidden'?: boolean }>;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface InspectorMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Draws a separator above the item. */
  separated?: boolean;
  onClick: () => void;
}

/**
 * Head of the page and element inspector: symbol, name (optionally renamable in place),
 * a short description, frequent actions and a ⋯ menu for the rest, including destructive ones.
 */
export function InspectorHeader({ icon: Icon, name, placeholder, onRename, subtitle, actions, menu }: {
  icon: ComponentType<{ className?: string }>;
  name: string;
  placeholder?: string;
  onRename?: (name: string) => void;
  subtitle: string;
  actions: InspectorHeaderAction[];
  menu: InspectorMenuItem[];
}) {
  const { t } = useTranslation('editor');
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="editor-inspector-identity" ref={rootRef}>
      <span className="editor-inspector-identity-icon" aria-hidden="true"><Icon /></span>
      <div className="editor-inspector-identity-text">
        {onRename
          ? <input className="editor-inspector-identity-name" value={name} placeholder={placeholder} aria-label={t('inspectorHeader.rename')}
              onChange={event => onRename(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur(); }} />
          : <strong className="editor-inspector-identity-name">{name}</strong>}
        <small>{subtitle}</small>
      </div>
      <div className="editor-inspector-identity-actions">
        {actions.map(action => (
          <button key={action.id} type="button" className="editor-inspector-identity-button" data-action={action.id}
            aria-label={action.label} title={action.label} aria-pressed={action.pressed} disabled={action.disabled} onClick={action.onClick}>
            <action.icon aria-hidden />
          </button>
        ))}
        {menu.length > 0 && (
          <span className="editor-inspector-menu-anchor">
            <button ref={buttonRef} type="button" className="editor-inspector-identity-button" aria-haspopup="menu" aria-expanded={open}
              aria-controls={open ? menuId : undefined} aria-label={t('inspectorHeader.more')} title={t('inspectorHeader.more')}
              onClick={() => setOpen(value => !value)}>
              <FiMoreHorizontal aria-hidden="true" />
            </button>
            {open && (
              <div id={menuId} className="editor-inspector-menu" role="menu"
                onKeyDown={event => {
                  if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); return; }
                  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                  event.preventDefault();
                  const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')];
                  const index = items.indexOf(document.activeElement as HTMLButtonElement);
                  items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus();
                }}>
                {menu.map(item => (
                  <button key={item.id} type="button" role="menuitem" data-menu-item={item.id} disabled={item.disabled}
                    className={`${item.danger ? 'is-danger' : ''}${item.separated ? ' is-separated' : ''}`}
                    onClick={() => { setOpen(false); item.onClick(); }}>
                    <span>{item.label}</span>{item.shortcut && <kbd>{item.shortcut}</kbd>}
                  </button>
                ))}
              </div>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

/** Gestalten / Daten; the number shows how much is set in that tab. Languages have their own sidebar entry. */
export function InspectorTabs({ value, onChange, counts }: {
  value: InspectorSection;
  onChange: (section: InspectorSection) => void;
  counts: Partial<Record<InspectorSection, number>>;
}) {
  const { t } = useTranslation('editor');
  const sections: InspectorSection[] = ['design', 'data'];
  return (
    <div className="editor-inspector-sections" role="tablist" aria-label={t('inspectorHeader.sections')}
      onKeyDown={event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const rtl = document.documentElement.dir === 'rtl';
        const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        const next = sections[(sections.indexOf(value) + step + sections.length) % sections.length];
        onChange(next);
        requestAnimationFrame(() => event.currentTarget.querySelector<HTMLButtonElement>(`[data-section-tab="${next}"]`)?.focus());
      }}>
      {sections.map(section => (
        <button key={section} type="button" role="tab" data-section-tab={section} aria-selected={value === section} tabIndex={value === section ? 0 : -1}
          onClick={() => onChange(section)}>
          {t(`inspectorHeader.tabs.${section}`)}
          {Boolean(counts[section]) && <span className="editor-inspector-section-count" aria-label={t('inspectorHeader.setCount', { count: counts[section] })}>{counts[section]}</span>}
        </button>
      ))}
    </div>
  );
}
