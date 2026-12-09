import React, { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import {
  FiAlertTriangle, FiArrowRight, FiCheck, FiEye, FiFileText, FiLock, FiUpload, FiX,
} from 'react-icons/fi';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { hasAccountCapability } from '@/auth/designerPermissions';
import {
  attentionDiagnostics, diagnosticPage, formatPageRange, keepPages, parsePageRange, PdfImportError,
  summarizeDesign, uploadPdfForImport,
  type ChartRecognition, type ImportedDesign, type PdfImportFailure,
} from '@/features/importer/pdfImport';
import { takeIncomingFiles } from '@/features/home/incomingFiles';

const ImportPageGrid = React.lazy(() => import('@/features/importer/ImportPageGrid'));

type Step = 'choose' | 'pages' | 'running' | 'result';
const MAX_TEXT_SCAN_PAGES = 400;

const formatSize = (bytes: number, locale: string) => {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mb)} MB`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(bytes / 1024)} KB`;
};

const ImporterPage: React.FC = () => {
  const { t, i18n } = useTranslation('importer');
  const { t: common } = useTranslation('common');
  const auth = useOptionalDesignerAuth();
  const allowed = hasAccountCapability(auth?.user, 'import.pdf');
  const { openImportedDesign } = useTemplateLoader();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const rangeId = useId();
  const nameId = useId();

  const [step, setStep] = useState<Step>('choose');
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [failure, setFailure] = useState<{ kind: PdfImportFailure; message: string } | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageSize, setPageSize] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [rangeText, setRangeText] = useState('');
  const [scanPages, setScanPages] = useState<Set<number>>(new Set());
  const [checkedPages, setCheckedPages] = useState(0);
  const [chartRecognition, setChartRecognition] = useState<ChartRecognition>('safe');
  const [name, setName] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [design, setDesign] = useState<ImportedDesign | null>(null);

  const reset = () => {
    abortRef.current?.abort();
    setStep('choose');
    setFile(null);
    setFailure(null);
    setPdf(null);
    setPageCount(0);
    setPageSize(null);
    setSelected(new Set());
    setRangeText('');
    setScanPages(new Set());
    setCheckedPages(0);
    setDesign(null);
    setUploadProgress(0);
  };

  const acceptFile = (next: File | null) => {
    if (!next || !allowed) return;
    reset();
    if (!/\.pdf$/i.test(next.name) && next.type !== 'application/pdf') {
      setFailure({ kind: 'damaged', message: t('errors.notPdf') });
      return;
    }
    setFile(next);
    setName(next.name.replace(/\.pdf$/i, ''));
    setStep('pages');
  };

  const onLoaded = (document: PDFDocumentProxy) => {
    setPdf(document);
    setPageCount(document.numPages);
    const all = new Set(Array.from({ length: document.numPages }, (_, index) => index + 1));
    setSelected(all);
    setRangeText(formatPageRange([...all]));
  };

  // Page size of the first page, and which pages carry no text (scans).
  useEffect(() => {
    if (!pdf) return;
    let active = true;
    void (async () => {
      try {
        const first = await pdf.getPage(1);
        const viewport = first.getViewport({ scale: 1 });
        const mm = (points: number) => Math.round(points / 72 * 25.4);
        if (active) setPageSize(`${mm(viewport.width)} × ${mm(viewport.height)} mm`);
      } catch {
        // Informational only.
      }
      const scans = new Set<number>();
      const limit = Math.min(pdf.numPages, MAX_TEXT_SCAN_PAGES);
      for (let pageNumber = 1; pageNumber <= limit && active; pageNumber += 1) {
        try {
          const page = await pdf.getPage(pageNumber);
          const content = await page.getTextContent();
          const hasText = content.items.some(item => 'str' in item && item.str.trim().length > 0);
          if (!hasText) scans.add(pageNumber);
        } catch {
          // A page that cannot be read is left to the server import.
        }
        if (active && (pageNumber % 8 === 0 || pageNumber === limit)) {
          setScanPages(new Set(scans));
          setCheckedPages(pageNumber);
        }
      }
    })();
    return () => { active = false; };
  }, [pdf]);

  const selection = useMemo(() => [...selected].sort((a, b) => a - b), [selected]);
  const allScans = checkedPages >= Math.min(pageCount, MAX_TEXT_SCAN_PAGES) && pageCount > 0
    && selection.length > 0 && selection.every(page => scanPages.has(page));
  const selectedScans = selection.filter(page => scanPages.has(page));

  const setSelection = (pages: number[]) => {
    setSelected(new Set(pages));
    setRangeText(formatPageRange(pages));
  };

  const togglePage = (pageNumber: number) => {
    const next = new Set(selected);
    if (next.has(pageNumber)) next.delete(pageNumber); else next.add(pageNumber);
    setSelection([...next]);
  };

  const runImport = useCallback(async () => {
    if (!file || selection.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStep('running');
    setFailure(null);
    setUploadProgress(0);
    try {
      const imported = await uploadPdfForImport(file, {
        chartRecognition,
        onProgress: setUploadProgress,
        signal: controller.signal,
      });
      const kept = keepPages({ ...imported, name: name.trim() || imported.name }, selection);
      const wanted = new Set(selection);
      const relevant = (kept.importDiagnostics ?? []).filter(item => {
        const page = diagnosticPage(item);
        return page == null || wanted.has(page);
      });
      const result = { ...kept, importDiagnostics: relevant };
      if (attentionDiagnostics(result).length === 0) {
        openImportedDesign(result, file.name, relevant.length ? { pdfImport: { diagnostics: relevant } } : {});
        return;
      }
      setDesign(result);
      setStep('result');
    } catch (error) {
      if (error instanceof PdfImportError && error.kind === 'cancelled') {
        setStep('pages');
        return;
      }
      setFailure(error instanceof PdfImportError
        ? { kind: error.kind, message: error.message }
        : { kind: 'failed', message: error instanceof Error ? error.message : String(error) });
      setStep('pages');
    } finally {
      abortRef.current = null;
    }
  }, [chartRecognition, file, name, openImportedDesign, selection]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const openResult = (originalPage?: number | null) => {
    if (!design || !file) return;
    const index = originalPage ? Math.max(0, selection.indexOf(originalPage)) : 0;
    openImportedDesign(design, file.name, { pdfImport: { diagnostics: design.importDiagnostics ?? [] } }, index);
  };

  const steps = [t('steps.choose'), t('steps.pages'), t('steps.import'), t('steps.edit')];
  const stepIndex = step === 'choose' ? 0 : step === 'pages' ? 1 : step === 'running' ? 2 : 3;

  const failureBox = failure && (
    <div className={`imp-failure is-${failure.kind}`} role="alert">
      <span className="imp-failure-icon" aria-hidden="true">{failure.kind === 'password' || failure.kind === 'forbidden' ? <FiLock /> : <FiAlertTriangle />}</span>
      <div>
        <strong>{t(`errors.${failure.kind}.title`)}</strong>
        <p>{t(`errors.${failure.kind}.text`)}</p>
        <div className="imp-row">
          <button type="button" className="imp-btn imp-btn--primary" onClick={() => inputRef.current?.click()}>{t('otherFile')}</button>
          {(failure.kind === 'damaged' || failure.kind === 'password') && <Link className="imp-btn" to="/pdf/viewer">{t('openViewer')}</Link>}
          {(failure.kind === 'offline' || failure.kind === 'failed') && file && <button type="button" className="imp-btn" onClick={() => void runImport()}>{t('retry')}</button>}
        </div>
        {failure.message && failure.message !== t(`errors.${failure.kind}.text`) && (
          <details className="imp-technical"><summary>{t('technicalDetails')}</summary><span>{failure.message}</span></details>
        )}
      </div>
    </div>
  );

  // Files dropped on the start page.
  useEffect(() => {
    const incoming = takeIncomingFiles('import');
    if (incoming?.[0]) acceptFile(incoming[0]);
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="importer-page">
      <main className="imp-main">
        <header className="imp-head">
          <div>
            <h1>{t('heading')}</h1>
            <p>{t('subheading')}</p>
          </div>
          {step !== 'choose' && step !== 'running' && (
            <button type="button" className="imp-btn" onClick={() => inputRef.current?.click()}>{t('otherFile')}</button>
          )}
        </header>

        <ol className="imp-steps" aria-label={t('steps.label')}>
          {steps.map((label, index) => (
            <li key={label} className={index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : ''} aria-current={index === stepIndex ? 'step' : undefined}>
              <b>{index < stepIndex ? <FiCheck aria-hidden="true" /> : index + 1}</b><span>{label}</span>
            </li>
          ))}
        </ol>

        {!allowed && <p role="status" className="imp-note">{common('permissions.accountMessage')}</p>}

        {step === 'choose' && allowed && (
          <div className="imp-grid">
            <div
              className={dragOver ? 'imp-drop is-over' : 'imp-drop'}
              onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
              onDragLeave={() => setDragOver(false)}
              onDrop={event => { event.preventDefault(); setDragOver(false); acceptFile(event.dataTransfer.files?.[0] ?? null); }}
            >
              <span className="imp-drop-icon"><FiUpload aria-hidden="true" /></span>
              <strong>{t('dropTitle')}</strong>
              <span className="imp-muted">{t('or')}</span>
              <button type="button" className="imp-btn imp-btn--primary" onClick={() => inputRef.current?.click()}>{t('chooseFile')}</button>
              <small>{t('dropHint')}</small>
            </div>
            <aside className="imp-side">
              <section className="imp-card">
                <h2>{t('keeps.title')}</h2>
                <ul className="imp-keeps">
                  <li className="is-yes"><FiCheck aria-hidden="true" />{t('keeps.text')}</li>
                  <li className="is-yes"><FiCheck aria-hidden="true" />{t('keeps.graphics')}</li>
                  <li className="is-yes"><FiCheck aria-hidden="true" />{t('keeps.charts')}</li>
                  <li className="is-warn"><FiAlertTriangle aria-hidden="true" />{t('keeps.scans')}</li>
                  <li className="is-no"><FiLock aria-hidden="true" />{t('keeps.password')}</li>
                </ul>
              </section>
              <section className="imp-card">
                <h2>{t('alternatives.title')}</h2>
                <Link className="imp-alt" to="/pdf/viewer">
                  <span className="imp-alt-icon"><FiEye aria-hidden="true" /></span>
                  <span><strong>{t('alternatives.viewer')}</strong><small>{t('alternatives.viewerHint')}</small></span>
                  <FiArrowRight aria-hidden="true" />
                </Link>
                <Link className="imp-alt" to="/pdf/convert">
                  <span className="imp-alt-icon"><FiFileText aria-hidden="true" /></span>
                  <span><strong>{t('alternatives.convert')}</strong><small>{t('alternatives.convertHint')}</small></span>
                  <FiArrowRight aria-hidden="true" />
                </Link>
              </section>
            </aside>
          </div>
        )}

        {step === 'choose' && failureBox}

        {(step === 'pages' || step === 'running') && file && (
          <>
            {failureBox}
            <div className="imp-review">
              <section className="imp-card imp-pages" aria-label={t('pages.title')}>
                <div className="imp-file">
                  <span className="imp-file-badge" aria-hidden="true">PDF</span>
                  <div>
                    <strong>{file.name}</strong>
                    <small>{[pageCount ? t('pages.count', { count: pageCount }) : null, formatSize(file.size, i18n.language), pageSize].filter(Boolean).join(' · ')}</small>
                  </div>
                  <div className="imp-row imp-select-tools">
                    <button type="button" className="imp-btn imp-btn--sm" onClick={() => setSelection(Array.from({ length: pageCount }, (_, index) => index + 1))} disabled={!pageCount}>{t('pages.all')}</button>
                    <button type="button" className="imp-btn imp-btn--sm" onClick={() => setSelection([])} disabled={!pageCount}>{t('pages.none')}</button>
                    <label className="imp-range" htmlFor={rangeId}>
                      <span>{t('pages.range')}</span>
                      <input
                        id={rangeId}
                        value={rangeText}
                        placeholder="1-3, 5"
                        onChange={event => setRangeText(event.target.value)}
                        onBlur={() => setSelection(parsePageRange(rangeText, pageCount))}
                        onKeyDown={event => { if (event.key === 'Enter') setSelection(parsePageRange(rangeText, pageCount)); }}
                        disabled={!pageCount}
                      />
                    </label>
                  </div>
                </div>
                <Suspense fallback={<p className="imp-muted">{t('pages.reading')}</p>}>
                  <ImportPageGrid
                    file={file}
                    pageCount={pageCount}
                    selected={selected}
                    scanPages={scanPages}
                    onLoaded={onLoaded}
                    onFailure={(kind, message) => setFailure({ kind, message })}
                    onToggle={togglePage}
                    labels={{ reading: t('pages.reading'), damaged: t('errors.damaged.title'), scan: t('pages.scan'), page: pageNumber => t('pages.page', { page: pageNumber }) }}
                  />
                </Suspense>
                {pageCount > 0 && (
                  <p className="imp-muted" aria-live="polite">
                    {t('pages.selected', { count: selection.length, total: pageCount })}
                    {selectedScans.length > 0 ? ` · ${t('pages.scansSelected', { count: selectedScans.length })}` : ''}
                    {checkedPages < Math.min(pageCount, MAX_TEXT_SCAN_PAGES) ? ` · ${t('pages.checking')}` : ''}
                  </p>
                )}
              </section>

              <aside className="imp-card imp-options" aria-label={t('options.title')}>
                {step === 'running' ? (
                  <div className="imp-progress" role="status" aria-live="polite">
                    <strong>{t('running.title', { count: selection.length })}</strong>
                    <div className="imp-bar"><i style={{ width: `${Math.round((uploadProgress < 1 ? uploadProgress * 0.6 : 0.8) * 100)}%` }} className={uploadProgress >= 1 ? 'is-working' : ''} /></div>
                    <ul>
                      <li className={uploadProgress >= 1 ? 'is-done' : 'is-active'}>{uploadProgress >= 1 ? <FiCheck aria-hidden="true" /> : <span className="imp-spinner" aria-hidden="true" />}{t('running.upload', { percent: Math.round(uploadProgress * 100) })}</li>
                      <li className={uploadProgress >= 1 ? 'is-active' : ''}>{uploadProgress >= 1 ? <span className="imp-spinner" aria-hidden="true" /> : <span className="imp-dot" aria-hidden="true" />}{t('running.process')}</li>
                    </ul>
                    <button type="button" className="imp-btn" onClick={() => abortRef.current?.abort()}><FiX aria-hidden="true" />{t('running.cancel')}</button>
                  </div>
                ) : (
                  <>
                    <h2>{t('options.title')}</h2>
                    <fieldset className="imp-radios">
                      <legend>{t('options.charts')}</legend>
                      {(['off', 'safe', 'review'] as ChartRecognition[]).map(mode => (
                        <label key={mode}>
                          <input type="radio" name="chart-recognition" checked={chartRecognition === mode} onChange={() => setChartRecognition(mode)} />
                          <span><strong>{t(`options.chart.${mode}`)}</strong><small>{t(`options.chart.${mode}Hint`)}</small></span>
                        </label>
                      ))}
                    </fieldset>
                    <label className="imp-field" htmlFor={nameId}>
                      <span>{t('options.name')}</span>
                      <input id={nameId} value={name} maxLength={200} onChange={event => setName(event.target.value)} />
                    </label>
                    {allScans && <p className="imp-warning"><FiAlertTriangle aria-hidden="true" />{t('options.allScans')}</p>}
                    <button type="button" className="imp-btn imp-btn--primary imp-btn--lg" onClick={() => void runImport()} disabled={selection.length === 0 || !pageCount}>
                      <FiArrowRight aria-hidden="true" />{t('options.import', { count: selection.length })}
                    </button>
                    <small className="imp-muted">{t('options.privacy')}</small>
                  </>
                )}
              </aside>
            </div>
          </>
        )}

        {step === 'result' && design && file && (() => {
          const summary = summarizeDesign(design);
          const hints = attentionDiagnostics(design);
          return (
            <section className="imp-card imp-result" aria-labelledby="imp-result-title">
              <div className="imp-result-head">
                <span className="imp-done-icon" aria-hidden="true"><FiCheck /></span>
                <h2 id="imp-result-title">{t('result.title', { count: hints.length })}</h2>
                <div className="imp-row">
                  <button type="button" className="imp-btn" onClick={() => inputRef.current?.click()}>{t('otherFile')}</button>
                  <button type="button" className="imp-btn imp-btn--primary" onClick={() => openResult()} data-autofocus>{t('result.open')}<FiArrowRight aria-hidden="true" /></button>
                </div>
              </div>
              <dl className="imp-kpis">
                <div><dt>{t('result.pages')}</dt><dd>{summary.pages}</dd></div>
                <div><dt>{t('result.texts')}</dt><dd>{new Intl.NumberFormat(i18n.language).format(summary.texts)}</dd></div>
                <div><dt>{t('result.graphics')}</dt><dd>{new Intl.NumberFormat(i18n.language).format(summary.graphics)}</dd></div>
                <div><dt>{t('result.charts')}</dt><dd>{summary.charts}</dd></div>
              </dl>
              <h3>{t('result.hints')}</h3>
              <ul className="imp-hints">
                {(design.importDiagnostics ?? []).map((hint, index) => {
                  const page = diagnosticPage(hint);
                  return (
                    <li key={`${hint.code}-${index}`} data-severity={hint.severity}>
                      <span className="imp-hint-dot" aria-hidden="true">{hint.severity === 'info' ? '✓' : '!'}</span>
                      <span><strong>{hint.message}</strong>{page && <small>{t('result.page', { page })}</small>}</span>
                      {page && selection.includes(page) && (
                        <button type="button" className="imp-link" onClick={() => openResult(page)}>{t('result.show')}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })()}

      </main>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: 'none' }}
        aria-label={t('chooseFile')}
        onChange={event => { const next = event.target.files?.[0] ?? null; event.target.value = ''; acceptFile(next); }}
      />
    </div>
  );
};

export default ImporterPage;
