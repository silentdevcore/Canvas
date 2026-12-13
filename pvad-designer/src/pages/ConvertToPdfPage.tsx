import React, { Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiAlertTriangle, FiArrowRight, FiCheck, FiDownload, FiEye, FiFileText, FiImage, FiInfo, FiLayout, FiPlus, FiTrash2, FiUpload, FiX,
} from 'react-icons/fi';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { formatCapability, hasAccountCapability } from '@/auth/designerPermissions';
import FormatGallery from '@/features/convert/FormatGallery';
import ImagesToPdf, { type IncomingImages } from '@/features/convert/ImagesToPdf';
import { isImageFile } from '@/features/convert/imagePdf';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import {
  classifyError, CONVERTIBLE_ACCEPT, ConvertError, detectKind, downloadBlob, extensionOf, importDocument, isConvertible,
  pdfFileName, renderDocumentPdf,
  type ConvertFailure, type ConvertGoal, type ConvertKind, type ImportedDocument,
} from '@/features/convert/convertFiles';
import { takeIncomingFiles } from '@/features/home/incomingFiles';

const PdfFirstPage = React.lazy(() => import('@/features/convert/PdfFirstPage'));

type Status = 'waiting' | 'working' | 'done' | 'note' | 'error' | 'skipped' | 'cancelled';

interface QueueItem {
  id: string;
  file: File;
  kind: ConvertKind;
  status: Status;
  failure?: ConvertFailure;
  message?: string;
  blob?: Blob;
  design?: ImportedDocument;
  notes?: string[];
}

type Step = 'choose' | 'options' | 'run';

let itemSequence = 0;

const formatSize = (bytes: number, locale: string) => {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mb)} MB`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.max(1, bytes / 1024))} KB`;
};

const ConvertToPdfPage: React.FC = () => {
  const { t, i18n } = useTranslation('convert');
  const navigate = useNavigate();
  const auth = useOptionalDesignerAuth();
  const user = auth?.user;
  const { loadFromFile, openImportedDesign } = useTemplateLoader();
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const assetId = useId();

  const [tab, setTab] = useState<'documents' | 'images'>('documents');
  const [incomingImages, setIncomingImages] = useState<IncomingImages | null>(null);
  const [splitNotice, setSplitNotice] = useState<{ documents: number; images: number } | null>(null);
  const [step, setStep] = useState<Step>('choose');
  const [items, setItems] = useState<QueueItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [goal, setGoal] = useState<ConvertGoal>('pdf');
  const [assetBaseUri, setAssetBaseUri] = useState('');
  const [running, setRunning] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [previewPages, setPreviewPages] = useState<number | null>(null);

  const convertible = items.filter(item => isConvertible(item.kind));
  const hasMarkdown = convertible.some(item => item.kind === 'markdown');
  const single = convertible.length === 1;
  const effectiveGoal: ConvertGoal = goal;
  const editorPossible = single;
  const canRender = hasAccountCapability(user, 'export.pdf');

  useEffect(() => {
    if (!editorPossible && goal === 'editor') setGoal('pdf');
  }, [editorPossible, goal]);

  const addFiles = (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const all = Array.from(files);
    const imageFiles = all.filter(file => isImageFile(file));
    const documentFiles = all.filter(file => !isImageFile(file));
    if (imageFiles.length > 0) setIncomingImages(current => ({ id: (current?.id ?? 0) + 1, files: imageFiles }));
    setSplitNotice(imageFiles.length > 0 && documentFiles.length > 0 ? { documents: documentFiles.length, images: imageFiles.length } : null);
    if (documentFiles.length === 0) {
      setTab('images');
      return;
    }
    setTab('documents');
    const next = documentFiles.map(file => {
      const kind = detectKind(file);
      return {
        id: `f${(itemSequence += 1)}`,
        file,
        kind,
        status: isConvertible(kind) ? 'waiting' : 'skipped',
      } as QueueItem;
    });
    setItems(current => (step === 'run' ? next : [...current, ...next]));
    setStep('options');
    setEditorError(null);
    setPreviewPages(null);
  };

  // Files dropped on the start page.
  useEffect(() => {
    const incoming = takeIncomingFiles('convert');
    if (incoming) addFiles(incoming);
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeItem = (id: string) => {
    setItems(current => {
      const rest = current.filter(item => item.id !== id);
      if (rest.length === 0) setStep('choose');
      return rest;
    });
  };

  const reset = () => {
    cancelRef.current = true;
    setItems([]);
    setStep('choose');
    setRunning(false);
    setEditorError(null);
    setPreviewPages(null);
  };

  const allowedFor = (item: QueueItem): boolean => {
    return hasAccountCapability(user, formatCapability('import', extensionOf(item.file)));
  };

  const update = (id: string, patch: Partial<QueueItem>) =>
    setItems(current => current.map(item => (item.id === id ? { ...item, ...patch } : item)));

  /** Opens one file in the editor (the existing supported import path). */
  const openInEditor = async (item: QueueItem) => {
    setEditorError(null);
    try {
      if (item.design) {
        openImportedDesign(item.design, item.file.name);
        return;
      }
      await loadFromFile(item.file, undefined, undefined, undefined, { markdownAssetBaseUri: assetBaseUri || undefined });
    } catch (error) {
      const failure = classifyError(error, 'import');
      setEditorError(t(`errors.${failure.kind}.title`));
      update(item.id, { status: 'error', failure: failure.kind, message: failure.message });
      setStep('run');
    }
  };

  const convertOne = async (item: QueueItem) => {
    if (!allowedFor(item)) throw new ConvertError('forbidden', t('errors.forbidden.text'));
    let design: ImportedDocument;
    try {
      design = await importDocument(item.file, item.kind, { markdownAssetBaseUri: assetBaseUri || undefined });
    } catch (error) { throw classifyError(error, 'import'); }
    if (!canRender) throw new ConvertError('renderUnavailable', t('errors.renderUnavailable.text'));
    let blob: Blob;
    try {
      blob = await renderDocumentPdf(design, item.file.name.replace(/\.[^.]+$/, ''));
    } catch (error) { throw classifyError(error, 'render'); }
    const notes = (design.importDiagnostics ?? []).filter(note => note.severity !== 'info').map(note => note.message);
    return { blob, design, notes };
  };

  const start = async () => {
    setEditorError(null);
    if (effectiveGoal === 'editor' && single) {
      await openInEditor(convertible[0]);
      return;
    }
    cancelRef.current = false;
    setRunning(true);
    setStep('run');
    setPreviewPages(null);
    for (const item of items) {
      if (!isConvertible(item.kind) || item.status === 'done' || item.status === 'note') continue;
      if (cancelRef.current) {
        update(item.id, { status: 'cancelled' });
        continue;
      }
      update(item.id, { status: 'working', failure: undefined, message: undefined });
      try {
        const result = await convertOne(item);
        update(item.id, { status: result.notes?.length ? 'note' : 'done', ...result });
      } catch (error) {
        const failure = classifyError(error, 'import');
        update(item.id, { status: 'error', failure: failure.kind, message: failure.message });
      }
    }
    setRunning(false);
  };

  const openViewer = async (item: QueueItem) => {
    if (!item.blob) return;
    writePdfViewerHandoff({ dataUrl: await blobToDataUrl(item.blob), name: pdfFileName(item.file) });
    navigate('/pdf/viewer?handoff=session');
  };

  const finished = items.filter(item => item.blob);
  const counts = {
    done: items.filter(item => item.status === 'done' || item.status === 'note').length,
    working: items.filter(item => item.status === 'working' || item.status === 'waiting').length,
    failed: items.filter(item => item.status === 'error' || item.status === 'skipped' || item.status === 'cancelled').length,
  };

  const kindLabel = (kind: ConvertKind) => t(`kinds.${kind}`);
  const stepIndex = step === 'choose' ? 0 : step === 'options' ? 1 : running ? 2 : 3;
  const steps = [t('steps.choose'), t('steps.options'), t('steps.convert'), t('steps.result')];

  const skippedHint = (item: QueueItem) => {
    if (item.kind === 'pdf') return <><Link className="cvt-link" to="/pdf/import">{t('skipped.pdfImport')}</Link> · <Link className="cvt-link" to="/pdf/viewer">{t('skipped.pdfViewer')}</Link></>;
    if (item.kind === 'spreadsheet') return <Link className="cvt-link" to="/spreadsheet/import">{t('skipped.spreadsheet')}</Link>;
    return <span>{t('skipped.unknown')}</span>;
  };

  const statusCell = (item: QueueItem) => {
    switch (item.status) {
      case 'waiting': return <span className="cvt-status">{t('status.waiting')}</span>;
      case 'working': return <span className="cvt-status is-working"><span className="imp-spinner" aria-hidden="true" />{t('status.working')}</span>;
      case 'done': return <span className="cvt-status is-done"><FiCheck aria-hidden="true" />{t('status.done')}</span>;
      case 'note': return <span className="cvt-status is-note"><FiAlertTriangle aria-hidden="true" />{t('status.note')}</span>;
      case 'cancelled': return <span className="cvt-status">{t('status.cancelled')}</span>;
      case 'skipped': return <span className="cvt-status is-skipped">{item.kind === 'pdf' ? t('status.pdf') : t('status.unsupported')}</span>;
      default: return <span className="cvt-status is-error"><FiX aria-hidden="true" />{t(`errors.${item.failure ?? 'failed'}.title`)}</span>;
    }
  };

  const fileList = (
    <ul className="cvt-list" aria-label={t('list.label')}>
      {items.map(item => (
        <li key={item.id} className={`cvt-row is-${item.status}`}>
          <span className={`cvt-badge is-${item.kind}`} aria-hidden="true">{extensionOf(item.file).toUpperCase().slice(0, 4) || '?'}</span>
          <span className="cvt-name">
            <strong>{item.file.name}</strong>
            <small>{kindLabel(item.kind)} · {formatSize(item.file.size, i18n.language)}</small>
            {item.status === 'skipped' && <small className="cvt-hint">{skippedHint(item)}</small>}
            {item.status === 'error' && (
              <small className="cvt-hint">
                {t(`errors.${item.failure ?? 'failed'}.text`)}
                {item.message && <details className="imp-technical"><summary>{t('technicalDetails')}</summary><span>{item.message}</span></details>}
              </small>
            )}
            {item.notes?.length ? <small className="cvt-hint is-note">{item.notes.join(' · ')}</small> : null}
          </span>
          {step === 'run' ? statusCell(item) : <span className="cvt-status">{isConvertible(item.kind) ? '' : statusCell(item)}</span>}
          <span className="cvt-actions">
            {item.blob && (
              <>
                <button type="button" className="imp-btn imp-btn--sm" onClick={() => void openViewer(item)}><FiEye aria-hidden="true" />{t('actions.view')}</button>
                <button type="button" className="imp-btn imp-btn--sm imp-btn--primary" onClick={() => downloadBlob(item.blob!, pdfFileName(item.file))} aria-label={t('actions.downloadNamed', { name: pdfFileName(item.file) })}><FiDownload aria-hidden="true" />PDF</button>
              </>
            )}
            {item.status === 'error' && item.failure === 'renderUnavailable' && (
              <button type="button" className="imp-btn imp-btn--sm" onClick={() => void openInEditor(item)}><FiLayout aria-hidden="true" />{t('actions.editor')}</button>
            )}
            {step !== 'run' && (
              <button type="button" className="cvt-remove" onClick={() => removeItem(item.id)} aria-label={t('actions.remove', { name: item.file.name })}><FiTrash2 aria-hidden="true" /></button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );

  const singleResult = step === 'run' && !running && convertible.length === 1 && convertible[0].blob ? convertible[0] : null;

  return (
    <div className="importer-page">
      <main className="imp-main">
        <header className="imp-head">
          <div>
            <h1>{t('heading')}</h1>
            <p>{t('subheading')}</p>
          </div>
          {step !== 'choose' && !running && (
            <button type="button" className="imp-btn" onClick={reset}>{t('actions.startOver')}</button>
          )}
        </header>

        <div className="cvt-tabs" role="tablist" aria-label={t('tabs.label')}>
          <button type="button" role="tab" id="cvt-tab-documents" aria-controls="cvt-panel-documents" aria-selected={tab === 'documents'} className={tab === 'documents' ? 'is-active' : ''} onClick={() => setTab('documents')}>
            <FiFileText aria-hidden="true" /><span><strong>{t('tabs.documents')}</strong><small>{t('tabs.documentsHint')}</small></span>
          </button>
          <button type="button" role="tab" id="cvt-tab-images" aria-controls="cvt-panel-images" aria-selected={tab === 'images'} className={tab === 'images' ? 'is-active' : ''} onClick={() => setTab('images')}>
            <FiImage aria-hidden="true" /><span><strong>{t('tabs.images')}</strong><small>{t('tabs.imagesHint')}</small></span>
            <span className="pvad-feature-badge is-beta">{t('common:productExperience.maturity.beta')}</span>
          </button>
        </div>

        {splitNotice && (
          <div className="cvt-split" role="status">
            <FiInfo aria-hidden="true" />
            <span>{t('tabs.split', { documents: splitNotice.documents, images: splitNotice.images })}</span>
            <button type="button" className="imp-btn imp-btn--sm" onClick={() => setTab(tab === 'documents' ? 'images' : 'documents')}>
              {tab === 'documents' ? t('tabs.toImages', { count: splitNotice.images }) : t('tabs.toDocuments', { count: splitNotice.documents })}
            </button>
            <button type="button" className="cvt-remove" onClick={() => setSplitNotice(null)} aria-label={t('tabs.dismiss')}><FiX aria-hidden="true" /></button>
          </div>
        )}

        {tab === 'documents' && step === 'choose' && <FormatGallery onPick={() => inputRef.current?.click()} />}

        <div id="cvt-panel-documents" role="tabpanel" aria-labelledby="cvt-tab-documents" hidden={tab !== 'documents'}>
        <ol className="imp-steps" aria-label={t('steps.label')}>
          {steps.map((label, index) => (
            <li key={label} className={index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : ''} aria-current={index === stepIndex ? 'step' : undefined}>
              <b>{index < stepIndex ? <FiCheck aria-hidden="true" /> : index + 1}</b><span>{label}</span>
            </li>
          ))}
        </ol>

        {step === 'choose' && (
          <div className="imp-grid">
            <div
              className={dragOver ? 'imp-drop is-over' : 'imp-drop'}
              onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
              onDragLeave={() => setDragOver(false)}
              onDrop={event => { event.preventDefault(); setDragOver(false); addFiles(event.dataTransfer.files); }}
            >
              <span className="imp-drop-icon"><FiUpload aria-hidden="true" /></span>
              <strong>{t('drop.title')}</strong>
              <span className="imp-muted">{t('drop.or')}</span>
              <button type="button" className="imp-btn imp-btn--primary" onClick={() => inputRef.current?.click()}>{t('drop.choose')}</button>
              <small>{t('drop.hint')}</small>
            </div>
            <aside className="imp-side">
              <section className="imp-card">
                <h2>{t('goals.title')}</h2>
                <div className="imp-alt is-static"><span className="imp-alt-icon"><FiDownload aria-hidden="true" /></span><span><strong>{t('goals.pdf')}</strong><small>{t('goals.pdfHint')}</small></span><span /></div>
                <div className="imp-alt is-static"><span className="imp-alt-icon"><FiLayout aria-hidden="true" /></span><span><strong>{t('goals.editor')}</strong><small>{t('goals.editorHint')}</small></span><span /></div>
              </section>
              <section className="imp-card">
                <h2>{t('alreadyPdf.title')}</h2>
                <Link className="imp-alt" to="/pdf/import">
                  <span className="imp-alt-icon"><FiUpload aria-hidden="true" /></span>
                  <span><strong>{t('alreadyPdf.import')}</strong><small>{t('alreadyPdf.importHint')}</small></span>
                  <FiArrowRight aria-hidden="true" />
                </Link>
                <Link className="imp-alt" to="/pdf/viewer">
                  <span className="imp-alt-icon"><FiEye aria-hidden="true" /></span>
                  <span><strong>{t('alreadyPdf.viewer')}</strong><small>{t('alreadyPdf.viewerHint')}</small></span>
                  <FiArrowRight aria-hidden="true" />
                </Link>
              </section>
            </aside>
          </div>
        )}

        {step === 'options' && (
          <div className="imp-review">
            <section className="imp-card" aria-label={t('list.label')}>
              <div className="cvt-list-head">
                <h2>{t('list.count', { count: items.length })}</h2>
                <button type="button" className="imp-btn imp-btn--sm" onClick={() => inputRef.current?.click()}><FiPlus aria-hidden="true" />{t('actions.add')}</button>
              </div>
              {fileList}
            </section>

            <aside className="imp-card imp-options" aria-label={t('options.title')}>
              <h2>{t('options.title')}</h2>
              {convertible.length === 0 ? (
                <p className="imp-muted">{t('options.nothing')}</p>
              ) : (
                <>
                  <fieldset className="cvt-goal">
                    <legend>{t('options.goal')}</legend>
                    <label className={effectiveGoal === 'pdf' ? 'is-active' : ''}>
                      <input type="radio" name="convert-goal" checked={effectiveGoal === 'pdf'} onChange={() => setGoal('pdf')} />
                      <span><strong><FiDownload aria-hidden="true" />{t('goals.pdf')}</strong><small>{t('goals.pdfHint')}</small></span>
                    </label>
                    <label className={effectiveGoal === 'editor' ? 'is-active' : ''}>
                      <input type="radio" name="convert-goal" checked={effectiveGoal === 'editor'} disabled={!editorPossible} onChange={() => setGoal('editor')} />
                      <span><strong><FiLayout aria-hidden="true" />{t('goals.editor')}</strong><small>{editorPossible ? t('goals.editorHint') : t('goals.editorOneFile')}</small></span>
                    </label>
                  </fieldset>

                  {hasMarkdown ? (
                    <details className="cvt-advanced">
                      <summary>{t('advanced.title')}</summary>
                      {hasMarkdown && (
                        <label className="imp-field" htmlFor={assetId}>
                          <span>{t('advanced.assetBaseUri')}</span>
                          <input id={assetId} value={assetBaseUri} placeholder="https://example.com/docs/" onChange={event => setAssetBaseUri(event.target.value)} />
                          <small className="imp-muted">{t('advanced.assetBaseUriHint')}</small>
                        </label>
                      )}
                    </details>
                  ) : null}

                  {effectiveGoal === 'pdf' && !canRender && <p className="imp-warning"><FiAlertTriangle aria-hidden="true" />{t('errors.renderUnavailable.text')}</p>}
                  {editorError && <p className="imp-warning" role="alert"><FiAlertTriangle aria-hidden="true" />{editorError}</p>}
                  <button type="button" className="imp-btn imp-btn--primary imp-btn--lg" onClick={() => void start()} disabled={convertible.length === 0 || (effectiveGoal === 'pdf' && !canRender)}>
                    <FiArrowRight aria-hidden="true" />
                    {effectiveGoal === 'editor' ? t('actions.openEditor') : t('actions.convert', { count: convertible.length })}
                  </button>
                </>
              )}
            </aside>
          </div>
        )}

        {step === 'run' && (
          <div className={singleResult ? 'cvt-run has-result' : 'cvt-run'}>
            <section className="imp-card" aria-label={t('list.label')}>
              <div className="cvt-list-head">
                <h2>{t('list.count', { count: items.length })}</h2>
                <small className="imp-muted" aria-live="polite">{t('list.summary', counts)}</small>
                <span className="imp-row cvt-list-actions">
                  {running ? (
                    <button type="button" className="imp-btn imp-btn--sm" onClick={() => { cancelRef.current = true; }}><FiX aria-hidden="true" />{t('actions.cancelRest')}</button>
                  ) : (
                    <>
                      <button type="button" className="imp-btn imp-btn--sm" onClick={() => inputRef.current?.click()}><FiPlus aria-hidden="true" />{t('actions.more')}</button>
                      {finished.length > 1 && (
                        <button type="button" className="imp-btn imp-btn--sm imp-btn--primary" onClick={() => finished.forEach((item, index) => window.setTimeout(() => downloadBlob(item.blob!, pdfFileName(item.file)), index * 400))}>
                          <FiDownload aria-hidden="true" />{t('actions.downloadAll', { count: finished.length })}
                        </button>
                      )}
                    </>
                  )}
                </span>
              </div>
              {fileList}
            </section>

            {singleResult && singleResult.blob && (
              <section className="imp-card cvt-result" aria-labelledby="cvt-result-title">
                <div className="cvt-preview">
                  <Suspense fallback={null}><PdfFirstPage blob={singleResult.blob} width={180} onPages={setPreviewPages} /></Suspense>
                </div>
                <div className="cvt-result-body">
                  <h2 id="cvt-result-title"><span className="imp-done-icon" aria-hidden="true"><FiCheck /></span>{t('result.ready', { name: pdfFileName(singleResult.file) })}</h2>
                  <dl className="cvt-facts">
                    {previewPages != null && <div><dt>{t('result.pages')}</dt><dd>{previewPages}</dd></div>}
                    <div><dt>{t('result.size')}</dt><dd>{formatSize(singleResult.blob.size, i18n.language)}</dd></div>
                  </dl>
                  <div className="imp-row">
                    <button type="button" className="imp-btn imp-btn--primary" onClick={() => downloadBlob(singleResult.blob!, pdfFileName(singleResult.file))}><FiDownload aria-hidden="true" />{t('actions.download')}</button>
                    <button type="button" className="imp-btn" onClick={() => void openViewer(singleResult)}><FiEye aria-hidden="true" />{t('actions.openViewer')}</button>
                    {singleResult.design && (
                      <button type="button" className="imp-btn" onClick={() => void openInEditor(singleResult)}><FiLayout aria-hidden="true" />{t('actions.editor')}</button>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        </div>
        <div id="cvt-panel-images" role="tabpanel" aria-labelledby="cvt-tab-images" hidden={tab !== 'images'}>
          <ImagesToPdf incoming={incomingImages} />
        </div>
      </main>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={CONVERTIBLE_ACCEPT}
        style={{ display: 'none' }}
        aria-label={t('drop.choose')}
        onChange={event => { const files = event.target.files ? Array.from(event.target.files) : null; event.target.value = ''; addFiles(files); }}
      />
    </div>
  );
};

export default ConvertToPdfPage;
