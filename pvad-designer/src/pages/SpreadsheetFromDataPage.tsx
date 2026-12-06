import React, { useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiUpload } from 'react-icons/fi';
import { SpreadsheetService } from '@/services/SpreadsheetService';
import { useSpreadsheetStore } from '@/spreadsheet/store';
import { useReplaceGuard } from '@/spreadsheet/useReplaceGuard';
import '../styles/spreadsheet-area.css';

const SAMPLE = '[\n  { "region": "North", "q1": 12400, "q2": 13150 },\n  { "region": "South", "q1": 9800, "q2": 10020 }\n]';
const PREVIEW_ROWS = 8;

type Parsed = { rows: Array<Record<string, unknown>>; columns: string[] } | 'invalid' | null;

export function parseRows(text: string): Parsed {
  if (!text.trim()) return null;
  try {
    const value = JSON.parse(text) as unknown;
    if (!Array.isArray(value) || value.length === 0 || value.some(row => !row || typeof row !== 'object' || Array.isArray(row))) return 'invalid';
    const rows = value as Array<Record<string, unknown>>;
    const columns: string[] = [];
    rows.forEach(row => Object.keys(row).forEach(key => { if (!columns.includes(key)) columns.push(key); }));
    return { rows, columns };
  } catch {
    return 'invalid';
  }
}

const show = (value: unknown) => value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);

/** Builds a spreadsheet from JSON row objects through the server (bold header row plus one row per object). */
const SpreadsheetFromDataPage: React.FC = () => {
  const { t } = useTranslation('spreadsheet');
  const navigate = useNavigate();
  const loadWorkbook = useSpreadsheetStore(s => s.loadWorkbook);
  const replaceGuard = useReplaceGuard();
  const inputId = useId();
  const nameId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(SAMPLE);
  const [sheetName, setSheetName] = useState('Sheet1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsed = useMemo(() => parseRows(text), [text]);
  const valid = parsed && parsed !== 'invalid' ? parsed : null;

  const create = () => {
    if (!valid) return;
    replaceGuard.guard(async () => {
      setBusy(true);
      setError(null);
      try {
        loadWorkbook(await SpreadsheetService.fromData(valid.rows, sheetName.trim() || 'Sheet1'));
        navigate('/spreadsheet/create');
      } catch (err) {
        setError(err instanceof Error && err.message ? err.message : t('fromData.failed'));
      } finally {
        setBusy(false);
      }
    });
  };

  return (
    <div className="sa-page">
      <header className="sa-head">
        <h1>{t('fromData.title')}</h1>
        <p>{t('fromData.text')}</p>
      </header>

      <div className="sa-data">
        <div className="sa-data-input">
          <div className="sa-data-label">
            <label htmlFor={inputId}>{t('fromData.input')}</label>
            <button type="button" className="sx-btn is-small" onClick={() => fileRef.current?.click()}><FiUpload aria-hidden="true" />{t('fromData.upload')}</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={async event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) setText(await file.text());
            }} />
          </div>
          <textarea id={inputId} value={text} spellCheck={false} onChange={event => setText(event.target.value)} aria-invalid={parsed === 'invalid'} aria-describedby={`${inputId}-hint`} />
          <p id={`${inputId}-hint`} className={parsed === 'invalid' ? 'sa-error' : 'sa-hint'} role={parsed === 'invalid' ? 'alert' : undefined}>
            {parsed === 'invalid' ? t('fromData.invalid') : parsed === null ? t('fromData.empty') : ''}
          </p>
          <label className="sa-field" htmlFor={nameId}>{t('fromData.sheetName')}</label>
          <input id={nameId} className="sa-input" value={sheetName} onChange={event => setSheetName(event.target.value)} />
        </div>

        <section className="sa-preview" aria-label={valid ? t('fromData.preview', { count: valid.rows.length, columns: valid.columns.length }) : t('fromData.empty')}>
          {valid ? (
            <>
              <p className="sa-preview-title">{t('fromData.preview', { count: valid.rows.length, columns: valid.columns.length })}</p>
              <div className="sa-table-wrap">
                <table>
                  <thead><tr><th aria-hidden="true" />{valid.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
                  <tbody>
                    {valid.rows.slice(0, PREVIEW_ROWS).map((row, index) => (
                      <tr key={index}><th scope="row">{index + 2}</th>{valid.columns.map(column => <td key={column} className={typeof row[column] === 'number' ? 'is-number' : ''}>{show(row[column])}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {valid.rows.length > PREVIEW_ROWS && <p className="sa-hint">{t('fromData.more', { count: valid.rows.length - PREVIEW_ROWS })}</p>}
            </>
          ) : <p className="sa-hint">{t('fromData.empty')}</p>}
        </section>
      </div>

      {error && <p className="sa-error" role="alert">{error}</p>}
      <div className="sa-actions">
        <button type="button" className="sx-btn is-primary" disabled={!valid || busy} onClick={create}>{t('fromData.create')}</button>
      </div>
      {replaceGuard.element}
    </div>
  );
};

export default SpreadsheetFromDataPage;
