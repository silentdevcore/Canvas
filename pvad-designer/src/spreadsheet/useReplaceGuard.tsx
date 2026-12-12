import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiAlertTriangle } from 'react-icons/fi';
import { useSpreadsheetStore } from './store';
import { SpreadsheetService } from '@/services/SpreadsheetService';
import { saveSpreadsheetProject } from '@/services/designerProjectApi';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import { notify } from '@/notifications/toast';

const GuardDialog: React.FC<{ name: string; onSave: () => void; onReplace: () => void; onCancel: () => void; busy: boolean }> = ({ name, onSave, onReplace, onCancel, busy }) => {
  const { t } = useTranslation('spreadsheet');
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onCancel);
  return (
    <div className="sx-dialog-root">
      <div className="sx-dialog-backdrop" onClick={onCancel} aria-hidden="true" />
      <div ref={ref} className="sx-dialog" role="alertdialog" aria-modal="true" aria-labelledby="sx-guard-title" aria-describedby="sx-guard-text" tabIndex={-1}>
        <h2 id="sx-guard-title"><FiAlertTriangle aria-hidden="true" />{t('workspace.replaceGuard.title', { name })}</h2>
        <p id="sx-guard-text">{t('workspace.replaceGuard.text')}</p>
        <div className="sx-dialog-actions">
          <button type="button" className="sx-btn" onClick={onCancel} data-autofocus>{t('workspace.replaceGuard.cancel')}</button>
          <button type="button" className="sx-btn" onClick={onSave} disabled={busy}>{t('workspace.replaceGuard.save')}</button>
          <button type="button" className="sx-btn is-primary" onClick={onReplace} disabled={busy}>{t('workspace.replaceGuard.replace')}</button>
        </div>
      </div>
    </div>
  );
};

/**
 * Protects the current browser-only workbook before something replaces it: with content, the person
 * can save it as a project file first, replace it, or cancel.
 */
export function useReplaceGuard() {
  const { t } = useTranslation('spreadsheet');
  const hasContent = useSpreadsheetStore(s => s.hasContent);
  const name = useSpreadsheetStore(s => s.name);
  const toWire = useSpreadsheetStore(s => s.toWire);
  const [pending, setPending] = useState<{ id: number; run: () => void } | null>(null);
  const [busy, setBusy] = useState(false);
  // The request that may still run. Cancel, a newer request or unmounting clear it, so a save that
  // finishes later cannot replace the workbook anymore.
  const activeRequest = useRef<number | null>(null);
  const nextId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; activeRequest.current = null; };
  }, []);

  const open = (run: () => void) => {
    const id = ++nextId.current;
    activeRequest.current = id;
    setBusy(false);
    setPending({ id, run });
  };

  const cancel = () => {
    activeRequest.current = null;
    setPending(null);
    setBusy(false);
  };

  const guard = (run: () => void) => {
    if (!hasContent()) { activeRequest.current = null; setPending(null); run(); return; }
    open(run);
  };

  const element = pending ? (
    <GuardDialog
      name={name}
      busy={busy}
      onCancel={cancel}
      onReplace={() => { const { run } = pending; activeRequest.current = null; setPending(null); run(); }}
      onSave={async () => {
        const { id, run } = pending;
        setBusy(true);
        try {
          await saveSpreadsheetProject(await SpreadsheetService.buildPortableWorkbook(toWire()));
          if (activeRequest.current !== id) return; // cancelled or replaced meanwhile
          notify.success(t('editor.projectSaved'));
          activeRequest.current = null;
          setPending(null);
          run();
        } catch (error) {
          if (activeRequest.current !== id) return;
          notify.error(error instanceof Error ? error.message : t('editor.projectSaveFailed'));
        } finally {
          if (mounted.current && (activeRequest.current === id || activeRequest.current === null)) setBusy(false);
        }
      }}
    />
  ) : null;

  return { guard, element };
}
