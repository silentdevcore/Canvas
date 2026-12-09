import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiArchive, FiCopy, FiEdit2, FiMoreVertical, FiPlus, FiRotateCcw, FiSend, FiType } from 'react-icons/fi';
import type { DesignerTemplateSummary } from '@/services/designerTemplateApi';
import type { SavedTemplateAction } from '@/features/templates/useSavedTemplates';
import SavedTemplatePreview from './SavedTemplatePreview';
import { useRelativeTime } from './templateLabels';
import { useDialogFocus } from './useDialogFocus';

export type SavedTemplateHandler = (action: SavedTemplateAction | 'open', template: DesignerTemplateSummary) => void;

export const StatusChip: React.FC<{ template: DesignerTemplateSummary }> = ({ template }) => {
  const { t } = useTranslation('gallery');
  if (template.status === 'Archived') return <span className="tv-status is-archived">{t('saved.status.archived')}</span>;
  if (template.publishedVersionId) return <span className="tv-status is-published">{t('saved.status.published')}</span>;
  return <span className="tv-status">{t('saved.status.draft')}</span>;
};

interface MenuProps {
  template: DesignerTemplateSummary;
  busy: boolean;
  onAction: SavedTemplateHandler;
}

/** Secondary actions of a saved template. */
export const SavedTemplateMenu: React.FC<MenuProps> = ({ template, busy, onAction }) => {
  const { t } = useTranslation('gallery');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const archived = template.status === 'Archived';

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const items: Array<{ action: SavedTemplateAction; icon: React.ReactNode; label: string }> = archived
    ? [{ action: 'restore', icon: <FiRotateCcw />, label: t('saved.actions.restore') }]
    : [
      { action: 'rename', icon: <FiType />, label: t('saved.actions.rename') },
      { action: 'duplicate', icon: <FiCopy />, label: t('saved.actions.duplicate') },
      { action: 'publish', icon: <FiSend />, label: t('saved.actions.publish') },
      { action: 'archive', icon: <FiArchive />, label: t('saved.actions.archive') },
    ];

  return (
    <div className="tv-menu" ref={rootRef}>
      <button
        type="button"
        className="tv-icon-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('saved.actions.more', { name: template.name })}
        disabled={busy}
        onClick={() => setOpen(value => !value)}
      >
        <FiMoreVertical aria-hidden="true" />
      </button>
      {open && (
        <div className="tv-menu-list" role="menu" id={menuId}>
          {items.map(item => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onAction(item.action, template); }}
            >
              <span aria-hidden="true">{item.icon}</span>{item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface RecentProps {
  items: DesignerTemplateSummary[];
  busyId: string | null;
  onAction: SavedTemplateHandler;
  onBlank: () => void;
}

/** The latest saved templates as cards, with a blank-document card at the end. */
export const RecentTemplates: React.FC<RecentProps> = ({ items, busyId, onAction, onBlank }) => {
  const { t } = useTranslation('gallery');
  const relative = useRelativeTime();
  return (
    <div className="tv-recent">
      {items.map(template => (
        <article key={template.id} className="tv-recent-card">
          <button type="button" className="tv-recent-open" onClick={() => onAction('open', template)} aria-label={t('saved.actions.openNamed', { name: template.name })}>
            <SavedTemplatePreview id={template.id} revision={template.revision} width={58} />
            <span className="tv-recent-text">
              <strong dir="auto">{template.name}</strong>
              <span><StatusChip template={template} /> <small>{t('saved.revision', { revision: template.revision })}</small></span>
              <small>{relative(template.updatedAt)}</small>
            </span>
          </button>
          <SavedTemplateMenu template={template} busy={busyId === template.id} onAction={onAction} />
        </article>
      ))}
      <button type="button" className="tv-recent-blank" onClick={onBlank}>
        <FiPlus aria-hidden="true" />{t('page.blank')}
      </button>
    </div>
  );
};

interface ListProps {
  items: DesignerTemplateSummary[];
  busyId: string | null;
  onAction: SavedTemplateHandler;
}

/** Saved templates as a table with status, revision, last change and actions. */
export const SavedTemplateList: React.FC<ListProps> = ({ items, busyId, onAction }) => {
  const { t } = useTranslation('gallery');
  const relative = useRelativeTime();
  return (
    <div className="tv-table-wrap">
      <table className="tv-table">
        <thead>
          <tr>
            <th scope="col"><span className="tv-sr">{t('saved.columns.preview')}</span></th>
            <th scope="col">{t('saved.columns.name')}</th>
            <th scope="col">{t('saved.columns.status')}</th>
            <th scope="col">{t('saved.columns.revision')}</th>
            <th scope="col">{t('saved.columns.updated')}</th>
            <th scope="col"><span className="tv-sr">{t('saved.columns.actions')}</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map(template => {
            const archived = template.status === 'Archived';
            const busy = busyId === template.id;
            return (
              <tr key={template.id} aria-busy={busy}>
                <td className="tv-table-thumb"><SavedTemplatePreview id={template.id} revision={template.revision} width={34} /></td>
                <td>
                  {archived ? (
                    <strong dir="auto">{template.name}</strong>
                  ) : (
                    <button type="button" className="tv-table-name" onClick={() => onAction('open', template)} dir="auto">{template.name}</button>
                  )}
                  {template.description && <small className="tv-table-desc" dir="auto">{template.description}</small>}
                </td>
                <td><StatusChip template={template} /></td>
                <td>{t('saved.revision', { revision: template.revision })}</td>
                <td><time dateTime={template.updatedAt}>{relative(template.updatedAt)}</time></td>
                <td>
                  <div className="tv-row-actions">
                    {!archived && (
                      <>
                        <button type="button" className="tv-icon-btn" disabled={busy} onClick={() => onAction('open', template)} aria-label={t('saved.actions.openNamed', { name: template.name })} title={t('saved.actions.open')}>
                          <FiEdit2 aria-hidden="true" />
                        </button>
                        <button type="button" className="tv-icon-btn" disabled={busy} onClick={() => onAction('duplicate', template)} aria-label={t('saved.actions.duplicateNamed', { name: template.name })} title={t('saved.actions.duplicate')}>
                          <FiCopy aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <SavedTemplateMenu template={template} busy={busy} onAction={onAction} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

interface RenameProps {
  template: DesignerTemplateSummary;
  busy: boolean;
  onCancel: () => void;
  onSave: (name: string) => void;
}

export const RenameDialog: React.FC<RenameProps> = ({ template, busy, onCancel, onSave }) => {
  const { t } = useTranslation('gallery');
  const [name, setName] = useState(template.name);
  const ref = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const inputId = useId();
  useDialogFocus(ref, onCancel);
  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed.length <= 200;

  return (
    <div className="tv-dialog-root">
      <div className="tv-backdrop" onClick={onCancel} aria-hidden="true" />
      <form
        ref={ref}
        className="tv-small-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={event => { event.preventDefault(); if (valid && trimmed !== template.name) onSave(trimmed); else if (valid) onCancel(); }}
      >
        <h2 id={titleId}>{t('saved.rename.title')}</h2>
        <label htmlFor={inputId}>{t('saved.rename.label')}</label>
        <input id={inputId} data-autofocus value={name} maxLength={200} onChange={event => setName(event.target.value)} dir="auto" />
        <div className="tv-small-dialog-actions">
          <button type="button" className="tv-btn" onClick={onCancel}>{t('saved.rename.cancel')}</button>
          <button type="submit" className="tv-btn tv-btn--primary" disabled={!valid || busy}>{t('saved.rename.save')}</button>
        </div>
      </form>
    </div>
  );
};
