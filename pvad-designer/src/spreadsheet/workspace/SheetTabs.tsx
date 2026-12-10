import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronUp, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useSpreadsheetStore } from '../store';
import SheetDialog from './SheetDialog';
import { useDismiss } from './useDismiss';

/** Sheet tabs with a menu per sheet; rename and delete happen in dialogs. */
const SheetTabs: React.FC = () => {
  const { t } = useTranslation('spreadsheet');
  const sheets = useSpreadsheetStore(s => s.sheets);
  const active = useSpreadsheetStore(s => s.active);
  const setActive = useSpreadsheetStore(s => s.setActive);
  const addSheet = useSpreadsheetStore(s => s.addSheet);
  const renameSheet = useSpreadsheetStore(s => s.renameSheet);
  const deleteSheet = useSpreadsheetStore(s => s.deleteSheet);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<{ index: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuFor(null), []);
  useDismiss(menuRef, menuFor !== null, closeMenu);

  const filled = (index: number) => Object.values(sheets[index]?.cells ?? {}).filter(cell => cell.type !== 'empty').length;

  return (
    <div className="sx-sheets">
      {sheets.map((sheet, index) => (
        <div key={sheet.id} className={`sx-sheet${index === active ? ' is-active' : ''}`} ref={menuFor === index ? menuRef : undefined}>
          <button
            type="button"
            aria-current={index === active ? 'true' : undefined}
            className="sx-sheet-name"
            onClick={() => setActive(index)}
            onDoubleClick={() => setRenaming({ index, name: sheet.name })}
          >
            {sheet.name}
          </button>
          <button type="button" className="sx-sheet-more" aria-haspopup="menu" aria-expanded={menuFor === index}
            aria-label={t('workspace.sheetMenu.options', { name: sheet.name })} onClick={() => setMenuFor(menuFor === index ? null : index)}>
            <FiChevronUp aria-hidden="true" />
          </button>
          {menuFor === index && (
            <div className="sx-pop sx-sheet-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { setMenuFor(null); setRenaming({ index, name: sheet.name }); }}>
                <FiEdit2 aria-hidden="true" />{t('workspace.sheetMenu.rename')}
              </button>
              <button type="button" role="menuitem" className="is-danger" disabled={sheets.length <= 1} onClick={() => { setMenuFor(null); setDeleting(index); }}>
                <FiTrash2 aria-hidden="true" />{t('workspace.sheetMenu.delete')}
              </button>
            </div>
          )}
        </div>
      ))}
      <button type="button" className="sx-sheet-add" onClick={addSheet} aria-label={t('editor.addSheetTitle')} title={t('editor.addSheetTitle')}><FiPlus aria-hidden="true" /></button>

      {renaming && (
        <SheetDialog
          title={t('workspace.dialogs.renameSheet')}
          onClose={() => setRenaming(null)}
          onSubmit={() => { renameSheet(renaming.index, renaming.name.trim()); setRenaming(null); }}
          actions={<>
            <button type="button" className="sx-btn" onClick={() => setRenaming(null)}>{t('workspace.dialogs.cancel')}</button>
            <button type="submit" className="sx-btn is-primary" disabled={!renaming.name.trim()}>{t('workspace.dialogs.save')}</button>
          </>}
        >
          <label className="sx-dialog-field">{t('workspace.dialogs.sheetName')}
            <input data-autofocus value={renaming.name} maxLength={31} onChange={event => setRenaming({ ...renaming, name: event.target.value })} />
          </label>
        </SheetDialog>
      )}

      {deleting !== null && sheets[deleting] && (
        <SheetDialog
          role="alertdialog"
          title={t('workspace.dialogs.deleteSheet', { name: sheets[deleting].name })}
          onClose={() => setDeleting(null)}
          onSubmit={() => { deleteSheet(deleting); setDeleting(null); }}
          actions={<>
            <button type="button" className="sx-btn" onClick={() => setDeleting(null)} data-autofocus>{t('workspace.dialogs.cancel')}</button>
            <button type="submit" className="sx-btn is-danger">{t('workspace.dialogs.delete')}</button>
          </>}
        >
          <p>{t('workspace.dialogs.deleteSheetText', { count: filled(deleting) })}</p>
        </SheetDialog>
      )}
    </div>
  );
};

export default SheetTabs;
