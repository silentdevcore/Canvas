import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronDown, FiDownload, FiLock } from 'react-icons/fi';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { useDismiss } from './useDismiss';
import { exportAllowed, type ExportTarget } from './exportRights';

export type { ExportTarget } from './exportRights';

const SECTIONS: Array<{ key: 'download' | 'document' | 'reuse'; items: ExportTarget[] }> = [
  { key: 'download', items: ['xlsx', 'xls', 'csv', 'tsv', 'json'] },
  { key: 'document', items: ['pdf', 'html', 'png'] },
  { key: 'reuse', items: ['toPdf'] },
];

const COLORS: Record<ExportTarget, string> = {
  xlsx: '#15803d', xls: '#166534', csv: '#57534e', tsv: '#57534e', json: '#7c3aed', pdf: '#dc2626', html: '#0891b2', png: '#0d9488', toPdf: '#d97706',
};

/** Export menu: every format the server offers, locked ones with the reason. */
const ExportMenu: React.FC<{ onExport: (target: ExportTarget) => void; busy: boolean }> = ({ onExport, busy }) => {
  const { t } = useTranslation('spreadsheet');
  const auth = useOptionalDesignerAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  // The same decision as the export handler (see exportRights).
  const allowed = (target: ExportTarget) => exportAllowed(auth?.user, target);

  return (
    <div className="sx-pop-anchor" ref={ref}>
      <button type="button" className="sx-btn is-primary" aria-haspopup="menu" aria-expanded={open} disabled={busy} onClick={() => setOpen(value => !value)}>
        <FiDownload aria-hidden="true" />{t('workspace.exportMenu.title')}<FiChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="sx-pop sx-export-menu" role="menu" aria-label={t('workspace.exportMenu.title')}>
          {SECTIONS.map(section => (
            <div key={section.key} role="group" aria-label={t(`workspace.exportMenu.${section.key}`)}>
              <p className="sx-pop-title" aria-hidden="true">{t(`workspace.exportMenu.${section.key}`)}</p>
              {section.items.map(target => {
                const ok = allowed(target);
                const label = t(`workspace.exportMenu.${target}`);
                return (
                  <button key={target} type="button" role="menuitem" className="sx-export-item" disabled={!ok}
                    aria-label={ok ? label : `${label}: ${t('workspace.exportMenu.locked')}`}
                    onClick={() => { setOpen(false); onExport(target); }}>
                    <span className="sx-filetag" style={{ background: ok ? COLORS[target] : '#d6d3d1' }} aria-hidden="true">{target === 'toPdf' ? 'PVADP' : target.toUpperCase()}</span>
                    <span>
                      <strong>{label}</strong>
                      <small>{ok ? t(`workspace.exportMenu.${target}Hint`) : t('workspace.exportMenu.locked')}</small>
                    </span>
                    {!ok && <FiLock className="sx-export-lock" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExportMenu;
