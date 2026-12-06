import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiCode, FiUploadCloud } from 'react-icons/fi';
import { SpreadsheetImportError } from '@/services/SpreadsheetService';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { useSpreadsheetStore } from '@/spreadsheet/store';
import { acceptAttribute, importRefusal, readSpreadsheetFile, spreadsheetImportFormats } from '@/spreadsheet/importFormats';
import { useReplaceGuard } from '@/spreadsheet/useReplaceGuard';
import { takeIncomingFiles } from '@/features/home/incomingFiles';
import '../styles/spreadsheet-area.css';

interface SpreadsheetImportPageProps {
  /**
   * 'import' (default): accepts account-allowed .xlsx/.csv/.tsv plus native .json.
   * 'edit': narrows to the native PVADE Workbook .json format.
   */
  variant?: 'import' | 'edit';
}

/**
 * Imports a spreadsheet file (.xlsx/.csv/.tsv via the backend, or a PVADE Workbook .json) into the
 * spreadsheet model and opens it in the editor. A workbook with content is protected first.
 */
const SpreadsheetImportPage: React.FC<SpreadsheetImportPageProps> = ({ variant = 'import' }) => {
  const { t } = useTranslation('spreadsheet');
  const { t: common } = useTranslation('common');
  const auth = useOptionalDesignerAuth();
  const navigate = useNavigate();
  const loadWorkbook = useSpreadsheetStore((s) => s.loadWorkbook);
  const replaceGuard = useReplaceGuard();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const isEdit = variant === 'edit';
  // The same formats and checks as the editor's File menu (see importFormats).
  const formats = spreadsheetImportFormats(auth?.user, variant);
  const accept = acceptAttribute(formats);

  const importFile = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      loadWorkbook(await readSpreadsheetFile(file));
      navigate('/spreadsheet/create');
    } catch (err) {
      const key = err instanceof SpreadsheetImportError ? ({ account: 'accountMessage', role: 'requiredMessage',
        authentication: 'signInMessage', failed: 'importFailed' } as const)[err.kind] : 'importFailed';
      setError(common(`permissions.${key}`));
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const refusal = importRefusal(file, formats);
    if (refusal) {
      setError(common(refusal));
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    replaceGuard.guard(() => { void importFile(file); });
  };

  // Files dropped on the start page.
  useEffect(() => {
    const incoming = takeIncomingFiles('spreadsheet');
    if (incoming?.[0]) void onFile(incoming[0]);
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shownFormats = isEdit ? ['JSON'] : ['XLSX', 'CSV', 'TSV', 'JSON'];

  return (
    <div className="sa-page">
      <header className="sa-head">
        <h1>{isEdit ? t('importPage.editTitle') : t('importPage.title')}</h1>
        <p>{isEdit ? t('importPage.editText') : t('importPage.text')}</p>
      </header>

      <div
        className={`sa-drop${dragOver ? ' is-over' : ''}`}
        role="group"
        aria-label={t('importPage.drop')}
        onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
        onDragLeave={() => setDragOver(false)}
        onDrop={event => { event.preventDefault(); setDragOver(false); void onFile(event.dataTransfer.files?.[0]); }}
      >
        <span className="sa-drop-icon" aria-hidden="true">{isEdit ? <FiCode /> : <FiUploadCloud />}</span>
        <div>
          <h2>{busy ? t('import.importing') : t('importPage.drop')}</h2>
          {!isEdit && <p>{t('importPage.kept')}</p>}
          <ul className="sa-formats" aria-label={t('importPage.choose')}>
            {shownFormats.map(format => (
              <li key={format} className={formats.includes(format.toLowerCase()) ? '' : 'is-locked'}>{format}</li>
            ))}
            {!isEdit && <li className="is-soon">XLS · {t('importPage.soon')}</li>}
          </ul>
        </div>
        <button type="button" className="sx-btn is-primary" disabled={busy} onClick={() => fileInput.current?.click()}>
          {t('importPage.choose')}
        </button>
        <input ref={fileInput} type="file" accept={accept} hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {error && <p className="sa-error" role="alert">{error}</p>}
      {replaceGuard.element}
    </div>
  );
};

export default SpreadsheetImportPage;
