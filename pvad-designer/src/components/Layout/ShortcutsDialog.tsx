import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FiX } from 'react-icons/fi';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Keyboard shortcuts of the hub pages. */
const ShortcutsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation('common');
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(ref, onClose);
  const rows: Array<[string, string]> = [
    [t('nav.search.open'), isMac ? '⌘ K' : 'Ctrl K'],
    [t('sidebar.shortcutList.newPdf'), 'N'],
    [t('sidebar.shortcutList.sidebar'), isMac ? '⌘ \\' : 'Ctrl \\'],
    [t('sidebar.shortcutList.search'), '/'],
    [t('sidebar.shortcutList.all'), '?'],
  ];
  return (
    <div className="hub-shortcuts-root">
      <div className="hub-shortcuts-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="hub-shortcuts" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header>
          <h2 id={titleId}>{t('sidebar.shortcuts')}</h2>
          <button type="button" onClick={onClose} aria-label={t('sidebar.close')} data-autofocus><FiX aria-hidden="true" /></button>
        </header>
        <dl>
          {rows.map(([label, key]) => (
            <div key={label}><dt>{label}</dt><dd><kbd>{key}</kbd></dd></div>
          ))}
        </dl>
        <p>{t('sidebar.shortcutList.note')}</p>
      </div>
    </div>
  );
};

export default ShortcutsDialog;
