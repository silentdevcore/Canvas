import React, { Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PDFDocument } from 'pdf-lib';
import {
  FiAlertTriangle, FiArrowLeft, FiArrowRight, FiCamera, FiCheck, FiDownload, FiEye, FiImage, FiLayout, FiPlus,
  FiRotateCw, FiTrash2, FiX,
} from 'react-icons/fi';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { hasAccountCapability } from '@/auth/designerPermissions';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { blobToDataUrl, writePdfViewerHandoff } from '@/features/pdf-viewer/handoff';
import { classifyError, downloadBlob, OCR_LANGUAGE_CODES, type ConvertFailure } from './convertFiles';
import {
  appendPdf, IMAGE_LIMITS, imageToPdfBytes, isBrowserDecodable, readImageSize, supportsOcr, toPdfBlob,
  type ImageEntry, type ImageMargin, type ImageOrientation, type ImagePageSize, type ImageQuality, type ImageRotation,
} from './imagePdf';
import { FileGlyph, IMAGE_FORMATS } from './FormatGallery';

const PdfFirstPage = React.lazy(() => import('./PdfFirstPage'));

type EntryStatus = 'waiting' | 'working' | 'done' | 'error';

interface Entry extends ImageEntry {
  preview: string | null;
  status: EntryStatus;
  failure?: ConvertFailure;
  message?: string;
}

interface Output {
  name: string;
  blob: Blob;
}

export interface IncomingImages {
  id: number;
  files: File[];
}

let entrySequence = 0;

const formatSize = (bytes: number, locale: string) => {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mb)} MB`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.max(1, bytes / 1024))} KB`;
};

const ImagesToPdf: React.FC<{ incoming: IncomingImages | null }> = ({ incoming }) => {
  const { t, i18n } = useTranslation('convert');
  const navigate = useNavigate();
  const user = useOptionalDesignerAuth()?.user;
  const { loadFromFile } = useTemplateLoader();
  const canOcr = hasAccountCapability(user, 'image.ocr');
  const canRebuild = hasAccountCapability(user, 'image.analysis');
  const pickRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const rebuildRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const nameId = useId();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropOver, setDropOver] = useState(false);
  const [single, setSingle] = useState(true);
  const [ocr, setOcr] = useState(canOcr);
  const [languages, setLanguages] = useState<string[]>(['deu', 'eng']);
  const [languageQuery, setLanguageQuery] = useState('');
  const [pageSize, setPageSize] = useState<ImagePageSize>('a4');
  const [orientation, setOrientation] = useState<ImageOrientation>('auto');
  const [margin, setMargin] = useState<ImageMargin>('narrow');
  const [quality, setQuality] = useState<ImageQuality>('medium');
  const [fileName, setFileName] = useState('');
  const [running, setRunning] = useState(false);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [previewPages, setPreviewPages] = useState<number | null>(null);
  const [rebuildError, setRebuildError] = useState<string | null>(null);
  const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  const step = outputs.length > 0 ? 3 : running ? 2 : entries.length > 0 ? 1 : 0;

  const languageNames = useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    try { names = new Intl.DisplayNames([i18n.language], { type: 'language' }); } catch { names = null; }
    return (code: string) => t(`ocrLanguages.${code}`, { defaultValue: names?.of(code.slice(0, 2)) ?? code });
  }, [i18n.language, t]);

  const addFiles = (files: File[] | FileList | null) => {
    if (!files || files.length === 0) return;
    const added: Entry[] = Array.from(files).map(file => ({
      id: `i${(entrySequence += 1)}`,
      file,
      rotation: 0,
      preview: isBrowserDecodable(file) ? URL.createObjectURL(file) : null,
      status: 'waiting',
    }));
    setOutputs([]);
    setPreviewPages(null);
    setEntries(current => [...current, ...added]);
    setFileName(current => current || added[0].file.name.replace(/\.[^.]+$/, ''));
    added.forEach(entry => {
      void readImageSize(entry.file).then(size => {
        if (size) setEntries(current => current.map(item => (item.id === entry.id ? { ...item, ...size } : item)));
      });
    });
  };

  const lastIncoming = useRef<number | null>(null);
  useEffect(() => {
    if (incoming && incoming.id !== lastIncoming.current) {
      lastIncoming.current = incoming.id;
      addFiles(incoming.files);
    }
    // addFiles only appends; it is safe to call with the latest state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  useEffect(() => () => entries.forEach(entry => entry.preview && URL.revokeObjectURL(entry.preview)),
    // Revoke object URLs only when the component goes away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []);

  const move = (id: string, delta: number) => setEntries(current => {
    const index = current.findIndex(entry => entry.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= current.length) return current;
    const next = [...current];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    return next;
  });

  const moveTo = (id: string, beforeId: string) => setEntries(current => {
    if (id === beforeId) return current;
    const next = current.filter(entry => entry.id !== id);
    const item = current.find(entry => entry.id === id);
    const index = next.findIndex(entry => entry.id === beforeId);
    if (!item || index < 0) return current;
    next.splice(index, 0, item);
    return next;
  });

  const rotate = (id: string) => setEntries(current => current.map(entry => (
    entry.id === id ? { ...entry, rotation: ((entry.rotation + 90) % 360) as ImageRotation } : entry)));

  const remove = (id: string) => setEntries(current => {
    const gone = current.find(entry => entry.id === id);
    if (gone?.preview) URL.revokeObjectURL(gone.preview);
    return current.filter(entry => entry.id !== id);
  });

  const reset = () => {
    cancelRef.current = true;
    entries.forEach(entry => entry.preview && URL.revokeObjectURL(entry.preview));
    setEntries([]);
    setOutputs([]);
    setFileName('');
    setRunning(false);
  };

  const limitProblem = (entry: Entry): string | null => {
    if (entry.file.size > IMAGE_LIMITS.maxBytes) return t('images.limitBytes');
    if (entry.width && entry.height && entry.width * entry.height > IMAGE_LIMITS.maxPixels) return t('images.limitPixels');
    if (ocr && !supportsOcr(entry.file)) return t('images.noOcrFormat');
    return null;
  };
  const blocked = entries.filter(entry => limitProblem(entry));
  const options = { ocr, languages, pageSize, orientation, margin, quality };

  const update = (id: string, patch: Partial<Entry>) =>
    setEntries(current => current.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)));

  const run = async () => {
    cancelRef.current = false;
    setRunning(true);
    setOutputs([]);
    setPreviewPages(null);
    const produced: Array<{ entry: Entry; bytes: Uint8Array }> = [];
    for (const entry of entries) {
      if (cancelRef.current) break;
      const problem = limitProblem(entry);
      if (problem) {
        update(entry.id, { status: 'error', failure: 'unsupported', message: problem });
        continue;
      }
      update(entry.id, { status: 'working', failure: undefined, message: undefined });
      try {
        const bytes = await imageToPdfBytes(entry, options);
        produced.push({ entry, bytes });
        update(entry.id, { status: 'done' });
      } catch (error) {
        const failure = classifyError(error, 'import');
        update(entry.id, { status: 'error', failure: failure.kind, message: failure.message });
      }
    }
    if (produced.length > 0) {
      if (single) {
        const merged = await PDFDocument.create();
        for (const item of produced) await appendPdf(merged, item.bytes);
        setOutputs([{ name: `${(fileName.trim() || 'images').replace(/\.pdf$/i, '')}.pdf`, blob: toPdfBlob(await merged.save()) }]);
      } else {
        setOutputs(produced.map(item => ({ name: `${item.entry.file.name.replace(/\.[^.]+$/, '')}.pdf`, blob: toPdfBlob(item.bytes) })));
      }
    }
    setRunning(false);
  };

  const openViewer = async (output: Output) => {
    writePdfViewerHandoff({ dataUrl: await blobToDataUrl(output.blob), name: output.name });
    navigate('/pdf/viewer?handoff=session');
  };

  const rebuild = async (file: File | null) => {
    if (!file) return;
    setRebuildError(null);
    try {
      await loadFromFile(file, 'image-analysis');
    } catch (error) {
      setRebuildError(t(`errors.${classifyError(error, 'import').kind}.title`));
    }
  };

  const steps = [t('images.steps.collect'), t('images.steps.options'), t('images.steps.create'), t('images.steps.download')];
  const failedCount = entries.filter(entry => entry.status === 'error').length;

  return (
    <div className="cvt-images">
      <ol className="imp-steps" aria-label={t('steps.label')}>
        {steps.map((label, index) => (
          <li key={label} className={index === step ? 'is-active' : index < step ? 'is-done' : ''} aria-current={index === step ? 'step' : undefined}>
            <b>{index < step ? <FiCheck aria-hidden="true" /> : index + 1}</b><span>{label}</span>
          </li>
        ))}
      </ol>

      {entries.length === 0 ? (
        <div className="imp-grid">
          <div
            className={dropOver ? 'imp-drop is-over' : 'imp-drop'}
            onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDropOver(true); } }}
            onDragLeave={() => setDropOver(false)}
            onDrop={event => { event.preventDefault(); setDropOver(false); addFiles(event.dataTransfer.files); }}
          >
            <span className="imp-drop-icon"><FiImage aria-hidden="true" /></span>
            <strong>{t('images.dropTitle')}</strong>
            <span className="imp-muted">{t('drop.or')}</span>
            <div className="imp-row">
              <button type="button" className="imp-btn imp-btn--primary" onClick={() => pickRef.current?.click()}>{t('images.choose')}</button>
              {touch && <button type="button" className="imp-btn" onClick={() => cameraRef.current?.click()}><FiCamera aria-hidden="true" />{t('images.camera')}</button>}
            </div>
            <ul className="cvt-image-glyphs" aria-label={t('formats.title')}>
              {IMAGE_FORMATS.map(format => <li key={format.id} title={format.extensions.join(' ')}><FileGlyph format={format} size={34} /></li>)}
            </ul>
            <small>{t('images.limits')}</small>
          </div>
          <aside className="imp-side">
            <section className="imp-card">
              <h2>{t('images.cases.title')}</h2>
              <div className="imp-alt is-static"><span className="imp-alt-icon"><FiLayout aria-hidden="true" /></span><span><strong>{t('images.cases.merge')}</strong><small>{t('images.cases.mergeHint')}</small></span><span /></div>
              <div className="imp-alt is-static"><span className="imp-alt-icon"><FiEye aria-hidden="true" /></span><span><strong>{t('images.cases.search')}</strong><small>{t('images.cases.searchHint')}</small></span><span /></div>
              <div className="imp-alt is-static"><span className="imp-alt-icon"><FiImage aria-hidden="true" /></span><span><strong>{t('images.cases.photo')}</strong><small>{t('images.cases.photoHint')}</small></span><span /></div>
            </section>
            <section className="imp-card">
              <h2>{t('images.rebuild.title')}</h2>
              <button type="button" className="imp-alt" onClick={() => rebuildRef.current?.click()} disabled={!canRebuild}>
                <span className="imp-alt-icon"><FiLayout aria-hidden="true" /></span>
                <span><strong>{t('images.rebuild.action')}</strong><small>{canRebuild ? t('images.rebuild.hint') : t('errors.forbidden.text')}</small></span>
                <FiArrowRight aria-hidden="true" />
              </button>
              {rebuildError && <p className="imp-warning" role="alert"><FiAlertTriangle aria-hidden="true" />{rebuildError}</p>}
            </section>
          </aside>
        </div>
      ) : (
        <div className="imp-review">
          <section className="imp-card" aria-label={t('images.order')}>
            <div className="cvt-list-head">
              <h2>{t('images.count', { count: entries.length })}</h2>
              <small className="imp-muted">{t('images.orderHint')}</small>
              <span className="imp-row cvt-list-actions">
                <button type="button" className="imp-btn imp-btn--sm" disabled={running} onClick={() => setEntries(current => [...current].sort((a, b) => a.file.name.localeCompare(b.file.name, i18n.language, { numeric: true })))}>{t('images.sortName')}</button>
                <button type="button" className="imp-btn imp-btn--sm" disabled={running} onClick={() => setEntries(current => [...current].reverse())}>{t('images.reverse')}</button>
                {!running && <button type="button" className="imp-btn imp-btn--sm" onClick={reset}>{t('actions.startOver')}</button>}
              </span>
            </div>
            <ol className="cvt-thumbs">
              {entries.map((entry, index) => {
                const problem = limitProblem(entry);
                const landscape = entry.width && entry.height
                  ? (entry.rotation % 180 === 0 ? entry.width > entry.height : entry.height > entry.width) : false;
                return (
                  <li
                    key={entry.id}
                    className={`cvt-thumb${dragId === entry.id ? ' is-dragging' : ''} is-${entry.status}`}
                    draggable={!running}
                    onDragStart={event => { setDragId(entry.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', entry.id); }}
                    onDragEnd={() => setDragId(null)}
                    onDragOver={event => { if (dragId) event.preventDefault(); }}
                    onDrop={event => { event.preventDefault(); if (dragId) moveTo(dragId, entry.id); setDragId(null); }}
                  >
                    <div className={`cvt-thumb-frame${landscape ? ' is-landscape' : ''}${entry.rotation % 180 ? ' is-rotated' : ''}`}>
                      {entry.preview
                        ? <img src={entry.preview} alt="" style={{ transform: `rotate(${entry.rotation}deg)` }} />
                        : <span className="cvt-thumb-none"><FiImage aria-hidden="true" /><small>{t('images.noPreview')}</small></span>}
                      <span className="cvt-thumb-num">{index + 1}</span>
                      {entry.status === 'working' && <span className="cvt-thumb-state"><span className="imp-spinner" aria-hidden="true" /></span>}
                      {entry.status === 'done' && <span className="cvt-thumb-state is-done"><FiCheck aria-hidden="true" /></span>}
                      {entry.status === 'error' && <span className="cvt-thumb-state is-error"><FiX aria-hidden="true" /></span>}
                    </div>
                    <span className="cvt-thumb-name" title={entry.file.name}>{entry.file.name}</span>
                    <small className="imp-muted">{formatSize(entry.file.size, i18n.language)}{entry.width ? ` · ${entry.width}×${entry.height}` : ''}</small>
                    {(problem || entry.status === 'error') && (
                      <small className="cvt-thumb-problem">
                        {entry.status === 'error' && !problem ? t(`errors.${entry.failure ?? 'failed'}.title`) : problem}
                        {entry.message && entry.status === 'error' && !problem && <details className="imp-technical"><summary>{t('technicalDetails')}</summary><span>{entry.message}</span></details>}
                      </small>
                    )}
                    {!running && outputs.length === 0 && (
                      <span className="cvt-thumb-tools">
                        <button type="button" onClick={() => move(entry.id, -1)} disabled={index === 0} aria-label={t('images.moveEarlier', { name: entry.file.name })}><FiArrowLeft aria-hidden="true" /></button>
                        <button type="button" onClick={() => rotate(entry.id)} disabled={!isBrowserDecodable(entry.file)} aria-label={t('images.rotate', { name: entry.file.name })} title={isBrowserDecodable(entry.file) ? undefined : t('images.noRotateTiff')}><FiRotateCw aria-hidden="true" /></button>
                        <button type="button" onClick={() => remove(entry.id)} aria-label={t('actions.remove', { name: entry.file.name })}><FiTrash2 aria-hidden="true" /></button>
                        <button type="button" onClick={() => move(entry.id, 1)} disabled={index === entries.length - 1} aria-label={t('images.moveLater', { name: entry.file.name })}><FiArrowRight aria-hidden="true" /></button>
                      </span>
                    )}
                  </li>
                );
              })}
              {!running && outputs.length === 0 && (
                <li className="cvt-thumb-add">
                  <button type="button" onClick={() => pickRef.current?.click()}><FiPlus aria-hidden="true" />{t('images.add')}</button>
                  {touch && <button type="button" onClick={() => cameraRef.current?.click()}><FiCamera aria-hidden="true" />{t('images.camera')}</button>}
                </li>
              )}
            </ol>
          </section>

          <aside className="imp-card imp-options" aria-label={t('options.title')}>
            {outputs.length > 0 ? (
              <div className="cvt-image-result">
                <h2><span className="imp-done-icon" aria-hidden="true"><FiCheck /></span>{outputs.length === 1 ? t('result.ready', { name: outputs[0].name }) : t('images.readyMany', { count: outputs.length })}</h2>
                {outputs.length === 1 && (
                  <div className="cvt-preview cvt-preview--small">
                    <Suspense fallback={null}><PdfFirstPage blob={outputs[0].blob} width={150} onPages={setPreviewPages} /></Suspense>
                  </div>
                )}
                <dl className="cvt-facts">
                  {outputs.length === 1 && previewPages != null && <div><dt>{t('result.pages')}</dt><dd>{previewPages}</dd></div>}
                  <div><dt>{t('images.searchable')}</dt><dd>{ocr ? `${t('images.yes')} · ${languages.map(languageNames).join(', ')}` : t('images.no')}</dd></div>
                  {outputs.length === 1 && <div><dt>{t('result.size')}</dt><dd>{formatSize(outputs[0].blob.size, i18n.language)}</dd></div>}
                </dl>
                {failedCount > 0 && <p className="imp-warning"><FiAlertTriangle aria-hidden="true" />{t('images.someFailed', { count: failedCount })}</p>}
                <ul className="cvt-outputs">
                  {outputs.map(output => (
                    <li key={output.name}>
                      {outputs.length > 1 && <span className="cvt-name"><strong>{output.name}</strong></span>}
                      <span className="imp-row">
                        <button type="button" className="imp-btn imp-btn--primary" onClick={() => downloadBlob(output.blob, output.name)} aria-label={t('actions.downloadNamed', { name: output.name })}><FiDownload aria-hidden="true" />{t('actions.download')}</button>
                        <button type="button" className="imp-btn" onClick={() => void openViewer(output)}><FiEye aria-hidden="true" />{t('actions.openViewer')}</button>
                      </span>
                    </li>
                  ))}
                </ul>
                <button type="button" className="imp-btn" onClick={() => { setOutputs([]); setEntries(current => current.map(entry => ({ ...entry, status: 'waiting', failure: undefined, message: undefined }))); }}>{t('images.changeSettings')}</button>
              </div>
            ) : (
              <>
                <h2>{t('images.summary', { count: entries.length, size: formatSize(entries.reduce((sum, entry) => sum + entry.file.size, 0), i18n.language) })}</h2>
                <fieldset className="cvt-goal cvt-goal--two">
                  <legend>{t('images.result')}</legend>
                  <label className={single ? 'is-active' : ''}>
                    <input type="radio" name="image-output" checked={single} onChange={() => setSingle(true)} disabled={running} />
                    <span><strong>{t('images.single')}</strong><small>{t('images.singleHint', { count: entries.length })}</small></span>
                  </label>
                  <label className={!single ? 'is-active' : ''}>
                    <input type="radio" name="image-output" checked={!single} onChange={() => setSingle(false)} disabled={running} />
                    <span><strong>{t('images.each')}</strong><small>{t('images.eachHint', { count: entries.length })}</small></span>
                  </label>
                </fieldset>
                {single && (
                  <label className="imp-field" htmlFor={nameId}>
                    <span>{t('images.fileName')}</span>
                    <input id={nameId} value={fileName} maxLength={120} onChange={event => setFileName(event.target.value)} disabled={running} />
                  </label>
                )}

                <label className="cvt-switch">
                  <input type="checkbox" role="switch" checked={ocr} disabled={!canOcr || running} onChange={event => setOcr(event.target.checked)} />
                  <span><strong>{t('images.ocr')}</strong><small>{canOcr ? t('images.ocrHint') : t('errors.forbidden.text')}</small></span>
                </label>
                {ocr && (
                  <div className="cvt-field">
                    <span className="cvt-label">{t('image.languages')}</span>
                    <div className="cvt-chips">
                      {languages.map(code => (
                        <button key={code} type="button" className="cvt-chip is-on" disabled={running} onClick={() => setLanguages(current => current.filter(value => value !== code))} aria-label={t('image.removeLanguage', { language: languageNames(code) })}>
                          {languageNames(code)}<FiX aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    <input
                      className="cvt-input"
                      list="cvt-image-language-options"
                      value={languageQuery}
                      placeholder={t('image.addLanguage')}
                      aria-label={t('image.addLanguage')}
                      disabled={running}
                      onChange={event => {
                        const value = event.target.value;
                        const match = OCR_LANGUAGE_CODES.find(code => languageNames(code).toLowerCase() === value.trim().toLowerCase());
                        if (match) { setLanguages(current => (current.includes(match) ? current : [...current, match])); setLanguageQuery(''); } else setLanguageQuery(value);
                      }}
                    />
                    <datalist id="cvt-image-language-options">
                      {OCR_LANGUAGE_CODES.filter(code => !languages.includes(code)).map(code => <option key={code} value={languageNames(code)} />)}
                    </datalist>
                  </div>
                )}

                <div className="cvt-field">
                  <span className="cvt-label">{t('images.page')}</span>
                  <div className="cvt-chips" role="radiogroup" aria-label={t('images.page')}>
                    {(['a4', 'image', 'letter', 'a5'] as ImagePageSize[]).map(size => (
                      <button key={size} type="button" role="radio" aria-checked={pageSize === size} disabled={running} className={pageSize === size ? 'cvt-chip is-on' : 'cvt-chip'} onClick={() => setPageSize(size)}>{t(`images.pageSizes.${size}`)}</button>
                    ))}
                  </div>
                  {pageSize !== 'image' && (
                    <div className="cvt-chips" role="radiogroup" aria-label={t('images.orientation')}>
                      {(['auto', 'portrait', 'landscape'] as ImageOrientation[]).map(value => (
                        <button key={value} type="button" role="radio" aria-checked={orientation === value} disabled={running} className={orientation === value ? 'cvt-chip is-on' : 'cvt-chip'} onClick={() => setOrientation(value)}>{t(`images.orientations.${value}`)}</button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cvt-field">
                  <span className="cvt-label">{t('images.marginQuality')}</span>
                  <div className="cvt-chips" role="radiogroup" aria-label={t('images.margin')}>
                    {(['none', 'narrow', 'wide'] as ImageMargin[]).map(value => (
                      <button key={value} type="button" role="radio" aria-checked={margin === value} disabled={ocr || running || pageSize === 'image'} className={margin === value ? 'cvt-chip is-on' : 'cvt-chip'} onClick={() => setMargin(value)}>{t(`images.margins.${value}`)}</button>
                    ))}
                  </div>
                  <div className="cvt-chips" role="radiogroup" aria-label={t('images.quality')}>
                    {(['high', 'medium', 'small'] as ImageQuality[]).map(value => (
                      <button key={value} type="button" role="radio" aria-checked={quality === value} disabled={ocr || running} className={quality === value ? 'cvt-chip is-on' : 'cvt-chip'} onClick={() => setQuality(value)}>{t(`images.qualities.${value}`)}</button>
                    ))}
                  </div>
                  {ocr && <small className="cvt-note">{t('images.ocrSettingsNote')}</small>}
                  {!ocr && entries.some(entry => !isBrowserDecodable(entry.file)) && <small className="cvt-note">{t('images.tiffQualityNote')}</small>}
                </div>

                {blocked.length > 0 && <p className="imp-warning"><FiAlertTriangle aria-hidden="true" />{t('images.blocked', { count: blocked.length })}</p>}
                {running ? (
                  <button type="button" className="imp-btn imp-btn--lg" onClick={() => { cancelRef.current = true; }}><FiX aria-hidden="true" />{t('actions.cancelRest')}</button>
                ) : (
                  <button type="button" className="imp-btn imp-btn--primary imp-btn--lg" onClick={() => void run()} disabled={blocked.length === entries.length || (ocr && languages.length === 0)}>
                    <FiArrowRight aria-hidden="true" />
                    {single ? t('images.createSingle', { count: entries.length - blocked.length }) : t('images.createEach', { count: entries.length - blocked.length })}
                  </button>
                )}
              </>
            )}
          </aside>
        </div>
      )}

      <input ref={pickRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/bmp,image/gif,image/tiff,.png,.jpg,.jpeg,.webp,.bmp,.gif,.tif,.tiff" style={{ display: 'none' }} aria-label={t('images.choose')}
        onChange={event => { const files = event.target.files ? Array.from(event.target.files) : null; event.target.value = ''; addFiles(files); }} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} aria-label={t('images.camera')}
        onChange={event => { const files = event.target.files ? Array.from(event.target.files) : null; event.target.value = ''; addFiles(files); }} />
      <input ref={rebuildRef} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" style={{ display: 'none' }} aria-label={t('images.rebuild.action')}
        onChange={event => { const file = event.target.files?.[0] ?? null; event.target.value = ''; void rebuild(file); }} />
    </div>
  );
};

export default ImagesToPdf;
