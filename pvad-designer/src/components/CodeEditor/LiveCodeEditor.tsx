import { validateDocumentLayers } from '@/utils/layerTree';
import { displayDiagnosticCode, displaySystemMessage } from '@/utils/presentation';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheck,
  FiChevronDown,
  FiCopy,
  FiDownload,
  FiFileText,
  FiInfo,
  FiMonitor,
  FiMoreHorizontal,
  FiPlay,
  FiRefreshCw,
  FiRepeat,
  FiRotateCcw,
  FiShield,
  FiAlignLeft,
  FiArrowLeft,
  FiSave,
} from 'react-icons/fi';
import JsonEditorPane, { type CodeEditorHandle } from './JsonEditorPane';
import CodePreviewPane, { type ParsedDesign, type ValidationResult } from './CodePreviewPane';
import { STARTER_TEMPLATES, type StarterKey } from './starterTemplates';
import { ExportService } from '@/services/ExportService';
import {
  applyCodeDraft,
  compareCodeDraft,
  convertCodeDraft,
  executeCodeDraft,
  getCodeWorkspace,
  restoreCodeDraft,
  saveCodeDraft,
  validateCodeDraft,
  type CodeConversionResult,
  type CodeDiagnostic,
  type CodeLanguage,
  type CodeWorkspace,
  type CodeWorkspaceComparison,
  type DraftStatus,
} from '@/services/codeWorkspaceApi';
import { notify } from '@/notifications/toast';
import { leftCodeDraftKey, leftCodeDrafts } from './leftCodeDrafts';
import { createPortal } from 'react-dom';
import { LeaveDialog } from '@/components/Editor/LeaveGuard';
import { isSessionLeaving, registerSessionLeaveGuard } from '@/components/Editor/sessionLeave';
import '../../styles/code-workspace.css';

const LEGACY_STORAGE_KEY = 'pvad-code-editor-draft-v2';
const LANGUAGES: CodeLanguage[] = ['json', 'csharpModel', 'csharpPdf', 'csharpBase64'];
const STARTERS: StarterKey[] = ['blank', 'hello', 'invoice', 'multipage'];

const languageLabelKey = (language: CodeLanguage) => language === 'json'
  ? 'lang.json'
  : language === 'csharpModel'
    ? 'lang.csharpDto'
    : language === 'csharpPdf'
      ? 'lang.csharpCode'
      : 'lang.csharpBase64';
const sourceOf = (workspace: CodeWorkspace, language: CodeLanguage) => (language === 'json' ? workspace.json
  : language === 'csharpModel' ? workspace.cSharpModel
    : language === 'csharpPdf' ? workspace.cSharpPdf : workspace.cSharpBase64).source;
const sourceExtension = (language: CodeLanguage) => (language === 'json' ? 'json' : 'cs');
const EMPTY_DRAFTS: Record<CodeLanguage, string> = { json: '', csharpModel: '', csharpPdf: '', csharpBase64: '' };
const EMPTY_STATUS: Record<CodeLanguage, DraftStatus> = { json: 'Saved', csharpModel: 'Outdated', csharpPdf: 'Outdated', csharpBase64: 'Outdated' };

export type EditorLanguage = CodeLanguage;

type Busy = 'loading' | 'saving' | 'validating' | 'running' | 'converting' | 'comparing' | 'applying';

interface Props {
  /** Fallback way back when no header is supplied. */
  onBack: () => void;
  templateId?: string;
  templateRevision?: number;
  initialDesign: ParsedDesign;
  onApply: (design: ParsedDesign, templateRevision: number) => void;
  onBeforeCompare?: () => Promise<void>;
  /** Start of the header: the way back to the design and the document name. */
  headerStart?: React.ReactNode;
  /** Saves the template so server actions become available. */
  onSaveTemplate?: () => Promise<void>;
  /**
   * Receives a function that stores every unsaved code source (including keystrokes the editor has not
   * reported yet) and resolves once the server has them. It rejects, keeping the drafts, when saving fails.
   */
  flushRef?: React.MutableRefObject<(() => Promise<void>) | null>;
  /**
   * Signed-in user and organization. Code left unsaved is kept per scope and template while the tab
   * stays open, so it is only ever offered back to the same person in the same organization.
   */
  draftScope?: string;
}

/** Code from an earlier visit that is offered back, and what the person can do with it. */
type RestoreNotice = {
  kind: 'retry' | 'conflict' | 'unsaved';
  sources: CodeLanguage[];
  /** What the server holds for those sources, for "Use the saved version". */
  server: Partial<Record<CodeLanguage, string>>;
};

function parseAndValidate(raw: string, t: TFunction): { validation: ValidationResult; parsed: ParsedDesign | null } {
  if (!raw.trim()) return { validation: { valid: false, errors: [] }, parsed: null };
  try {
    const obj = JSON.parse(raw);
    const errors: string[] = [];
    if (!Array.isArray(obj.pages) || obj.pages.length === 0) errors.push(t('errors.pagesMustHaveOne'));
    else obj.pages.forEach((page: any, pageIndex: number) => {
      if (!page.id) errors.push(t('errors.pageIdRequired', { i: pageIndex }));
      if (!Array.isArray(page.elements)) errors.push(t('errors.pageElementsMustBeArray', { i: pageIndex }));
      else page.elements.forEach((element: any, elementIndex: number) => {
        if (!element.id) errors.push(t('errors.elementIdRequired', { i: pageIndex, j: elementIndex }));
        if (!element.type) errors.push(t('errors.elementTypeRequired', { i: pageIndex, j: elementIndex }));
        for (const property of ['x', 'y', 'width', 'height']) {
          if (typeof element[property] !== 'number') errors.push(`${page.id}/${element.id}: ${property} must be a number.`);
        }
      });
    });
    try { validateDocumentLayers(obj); } catch (error) { errors.push(error instanceof Error ? error.message : String(error)); }
    return { validation: { valid: errors.length === 0, errors }, parsed: errors.length ? null : obj as ParsedDesign };
  } catch (error) {
    return { validation: { valid: false, errors: [t('errors.syntaxError', { message: error instanceof Error ? error.message : String(error) })] }, parsed: null };
  }
}

export interface DesignChanges {
  added: number;
  removed: number;
  changed: number;
  settings: string[];
  pagesChanged: boolean;
  addedIds: string[];
  removedIds: string[];
  changedIds: string[];
}

/** Element-level difference between two designs, keyed by page and element id. */
export function designDiff(before: ParsedDesign | null, after: ParsedDesign | null): DesignChanges {
  const elements = (value: ParsedDesign | null) => new Map((value?.pages ?? []).flatMap(page =>
    (page.elements ?? []).map(element => [`${page.id}/${element.id}`, JSON.stringify(element)])));
  const left = elements(before); const right = elements(after);
  const fields = (left: Record<string, unknown>, right: Record<string, unknown>) =>
    [...new Set([...Object.keys(left), ...Object.keys(right)])].filter(key => JSON.stringify(left[key]) !== JSON.stringify(right[key]));
  const { pages: beforePages = [], ...beforeSettings } = before ?? {};
  const { pages: afterPages = [], ...afterSettings } = after ?? {};
  const pageSettings = (pages: typeof beforePages) => pages.map(({ elements: _elements, ...page }) => page);
  const addedIds = [...right.keys()].filter(id => !left.has(id));
  const removedIds = [...left.keys()].filter(id => !right.has(id));
  const changedIds = [...right.keys()].filter(id => left.has(id) && left.get(id) !== right.get(id));
  return {
    added: addedIds.length,
    removed: removedIds.length,
    changed: changedIds.length,
    settings: fields(beforeSettings, afterSettings),
    pagesChanged: JSON.stringify(pageSettings(beforePages)) !== JSON.stringify(pageSettings(afterPages)),
    addedIds,
    removedIds,
    changedIds,
  };
}

/** True on phones, where code is read rather than edited. */
function useReadOnlyViewport(): boolean {
  const query = '(max-width: 680px)';
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(query);
    const update = () => setMatch(media.matches);
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  return match;
}

/** A modal dialog that keeps focus, closes on Escape (unless busy) and restores focus. */
function ReviewDialog({ labelId, busy, onCancel, className = '', children }: {
  labelId: string; busy?: boolean; onCancel: () => void; className?: string; children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal?.();
    return () => { if (element?.open) element.close?.(); };
  }, []);
  return <dialog ref={dialog} role="dialog" aria-modal="true" className={`lce-dialog ${className}`} aria-labelledby={labelId}
    onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}>
    {children}
  </dialog>;
}

function ChangeCounts({ changes }: { changes: Pick<DesignChanges, 'added' | 'changed' | 'removed'> }) {
  const { t } = useTranslation('codeEditor');
  return <dl className="lce-counts">
    <div><dt>{t('workspace.added')}</dt><dd>{changes.added}</dd></div>
    <div><dt>{t('workspace.changed')}</dt><dd>{changes.changed}</dd></div>
    <div><dt>{t('workspace.removed')}</dt><dd>{changes.removed}</dd></div>
  </dl>;
}

type ApplyReview = CodeWorkspaceComparison & { language: CodeLanguage; source: string };

function CodeApplyReview({ review, busy, onConfirm, onCancel }: {
  review: ApplyReview; busy: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const { t } = useTranslation('codeEditor');
  const diff = designDiff(review.templateDesign, review.conversion.canonicalDesign);
  const stale = review.baseTemplateRevision !== review.templateRevision;
  return <ReviewDialog labelId="code-apply-title" busy={busy} onCancel={onCancel} className="lce-apply-review">
    <h2 id="code-apply-title">{t('applyReview.title')}</h2>
    <p>{t('applyReview.replaceWarning', { source: t(languageLabelKey(review.language)) })}</p>
    {stale && <p className="lce-note is-error" role="status"><FiAlertCircle aria-hidden="true" />
      <span>{t('applyReview.staleBase', { base: review.baseTemplateRevision, current: review.templateRevision })}</span></p>}
    <ChangeCounts changes={diff} />
    <ul className="lce-change-list">
      {diff.addedIds.map(id => <li key={`a-${id}`}><b>+</b> <code>{id}</code></li>)}
      {diff.changedIds.map(id => <li key={`c-${id}`}><b>~</b> <code>{id}</code></li>)}
      {diff.removedIds.map(id => <li key={`r-${id}`}><b>−</b> <code>{id}</code></li>)}
      {diff.pagesChanged && <li>{t('applyReview.pageChanges')}</li>}
      {diff.settings.length > 0 && <li>{t('applyReview.settingsChanges')}: {diff.settings.join(', ')}</li>}
    </ul>
    <p className="lce-muted">{t(`fidelity.${review.conversion.documentFidelity}`, { defaultValue: review.conversion.documentFidelity })}</p>
    <details><summary>{t('applyReview.currentDesigner')}</summary><pre>{JSON.stringify(review.templateDesign, null, 2)}</pre></details>
    <details><summary>{t('applyReview.codeResult')}</summary><pre>{JSON.stringify(review.conversion.canonicalDesign, null, 2)}</pre></details>
    <div className="lce-dialog-actions">
      <button type="button" className="lce-btn" autoFocus disabled={busy} onClick={onCancel}>{t('actions.cancel')}</button>
      <button type="button" className="lce-btn is-primary" disabled={busy} onClick={onConfirm}>{t('applyReview.confirm')}</button>
    </div>
  </ReviewDialog>;
}

function pdfUrl(base64?: string) {
  if (!base64) return null;
  const binary = atob(base64); const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}

function download(content: Blob, name: string) {
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(content);
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 0);
}

/** A button with a small menu below it; closes on Escape, outside click and after a choice. */
function MenuButton({ label, icon, className, disabled, iconOnly, children }: {
  label: string; icon: React.ReactNode; className?: string; disabled?: boolean; iconOnly?: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <div className="lce-menu-root" ref={root}>
    <button type="button" className={`lce-btn ${className ?? ''}`} disabled={disabled} aria-haspopup="menu" aria-expanded={open}
      aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined} onClick={() => setOpen(value => !value)}>
      {icon}{!iconOnly && <>{label}<FiChevronDown aria-hidden="true" /></>}
    </button>
    {open && <div className="lce-menu" role="menu">{children(() => setOpen(false))}</div>}
  </div>;
}

export default function LiveCodeEditor({
  onBack, templateId, templateRevision = 0, initialDesign, onApply, onBeforeCompare, headerStart, onSaveTemplate, flushRef,
  draftScope = 'local',
}: Props) {
  const { t } = useTranslation('codeEditor');
  const readOnlyViewport = useReadOnlyViewport();
  const [language, setLanguage] = useState<CodeLanguage>('json');
  // Code left unsaved by an earlier visit of this workspace in this tab (see leftCodeDrafts).
  const [startEntry] = useState(() => leftCodeDrafts.get(leftCodeDraftKey(draftScope, templateId)));
  // The signed-in session this visit belongs to; after a sign-out its code is not kept any more.
  const [session] = useState(() => leftCodeDrafts.session());
  const [drafts, setDrafts] = useState<Record<CodeLanguage, string>>(() => ({ ...EMPTY_DRAFTS, json: JSON.stringify(initialDesign, null, 2), ...startEntry?.texts }));
  const [statuses, setStatuses] = useState<Record<CodeLanguage, DraftStatus>>(() => (templateId || !startEntry ? EMPTY_STATUS
    : { ...EMPTY_STATUS, ...Object.fromEntries(Object.keys(startEntry.texts).map(source => [source, 'Modified'])) }));
  const [restoreNotice, setRestoreNotice] = useState<RestoreNotice | null>(() => (!templateId && startEntry
    ? { kind: 'unsaved', sources: Object.keys(startEntry.texts) as CodeLanguage[], server: {} } : null));
  const [waitingForLeftSave, setWaitingForLeftSave] = useState(false);
  const [workspaceRevision, setWorkspaceRevision] = useState(0);
  const [baseTemplateRevision, setBaseTemplateRevision] = useState(templateRevision);
  const [persisted, setPersisted] = useState(false);
  // Problems belong to the source they were reported for.
  const [diagnosticsBySource, setDiagnosticsBySource] = useState<Partial<Record<CodeLanguage, CodeDiagnostic[]>>>({});
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [previewDesign, setPreviewDesign] = useState<ParsedDesign | null>(initialDesign);
  // What "Changes to the design" compares against: the server's canonical design for this workspace.
  const [baseline, setBaseline] = useState<ParsedDesign>(initialDesign);
  const [previewProvenance, setPreviewProvenance] = useState<{ language: CodeLanguage; source: string; at: Date } | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSource, setPdfSource] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy | null>('loading');
  const [error, setError] = useState('');
  const [pendingConversion, setPendingConversion] = useState<CodeConversionResult | null>(null);
  const [pendingApply, setPendingApply] = useState<ApplyReview | null>(null);
  const [pendingStarter, setPendingStarter] = useState<StarterKey | null>(null);
  const [pendingRestore, setPendingRestore] = useState(false);
  const [legacyDraft, setLegacyDraft] = useState<string | null>(null);
  const [splitPct, setSplitPct] = useState(55);
  const [editorKey, setEditorKey] = useState(0);
  const [previewTab, setPreviewTab] = useState<'preview' | 'changes'>('preview');
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [copied, setCopied] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const saving = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const dragging = useRef(false);
  const problemIndex = useRef(-1);
  const focusEditorAfterDialog = useRef(false);
  const activeSource = drafts[language];
  const diagnostics = diagnosticsBySource[language] ?? [];
  const setDiagnosticsFor = (source: CodeLanguage, items: CodeDiagnostic[]) =>
    setDiagnosticsBySource(current => ({ ...current, [source]: items }));
  const setDiagnostics = (items: CodeDiagnostic[]) => setDiagnosticsFor(language, items);
  const latestDrafts = useRef(drafts);
  latestDrafts.current = drafts;
  // What the server has stored per source, so leaving can tell exactly what is still unsaved.
  const serverSources = useRef<Partial<Record<CodeLanguage, string>>>({});
  const revisionRef = useRef(workspaceRevision);
  revisionRef.current = workspaceRevision;
  const languageRef = useRef(language);
  languageRef.current = language;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  // Before a template exists nothing is on the server; edits are measured against what the workspace
  // started with, and carried into the workspace once "Save template" has given it an id.
  // With a template, code restored from an earlier visit is the starting point and is compared with the
  // server once it has loaded; without one, it stays an unsaved edit against the design.
  const startSources = useRef<Record<CodeLanguage, string>>({ ...EMPTY_DRAFTS, json: JSON.stringify(initialDesign, null, 2), ...(templateId ? startEntry?.texts : {}) });
  const statusesRef = useRef(statuses);
  statusesRef.current = statuses;
  const restoreConflict = useRef(false);
  restoreConflict.current = restoreNotice?.kind === 'conflict';
  const hadServerWorkspace = useRef(false);
  /** The current text of a source; the active one is read from the editor, so unreported keystrokes count. */
  const textOf = (source: CodeLanguage) => (source === languageRef.current
    ? editorRef.current?.getValue() ?? latestDrafts.current[source] : latestDrafts.current[source]);
  const serverReady = Boolean(templateId);
  const jsonState = useMemo(
    () => parseAndValidate(language === 'json' ? activeSource : '', t),
    [activeSource, language, t],
  );
  const activePreviewDesign = language === 'json'
    ? jsonState.parsed
    : previewProvenance?.language === language && previewProvenance.source === activeSource
      ? previewDesign
      : null;
  const activePdfBlobUrl = language === 'csharpPdf' && pdfSource === activeSource ? pdfBlobUrl : null;
  const parsedState = language === 'json'
    ? jsonState
    : { validation: { valid: activePreviewDesign !== null, errors: [] }, parsed: activePreviewDesign };
  const changes = useMemo(() => designDiff(baseline, activePreviewDesign), [baseline, activePreviewDesign]);
  const changeCount = activePreviewDesign
    ? changes.added + changes.changed + changes.removed + (changes.pagesChanged ? 1 : 0) + changes.settings.length
    : 0;
  const problemCounts = {
    errors: diagnostics.filter(item => item.severity === 'error').length,
    warnings: diagnostics.filter(item => item.severity === 'warning').length,
  };

  const replacePdfUrl = useCallback((next: string | null) => {
    setPdfBlobUrl(previous => { if (previous) URL.revokeObjectURL(previous); return next; });
  }, []);

  useEffect(() => () => { if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl); }, [pdfBlobUrl]);

  useEffect(() => {
    try { setLegacyDraft(localStorage.getItem(LEGACY_STORAGE_KEY)); } catch { /* storage unavailable */ }
    if (!templateId) { setBusy(null); return; }
    const controller = new AbortController();
    const key = leftCodeDraftKey(draftScope, templateId);
    const pending = leftCodeDrafts.get(key);
    setBusy('loading');
    // Changes from an earlier visit that are still being saved are waited for, so this visit starts from them.
    if (pending?.saving) setWaitingForLeftSave(true);
    (pending?.saving ? pending.settled : Promise.resolve()).then(() => {
      if (controller.signal.aborted) return null;
      setWaitingForLeftSave(false);
      return getCodeWorkspace(templateId, controller.signal);
    }).then(workspace => {
      if (!workspace) return;
      // Code written before the template was saved (or while this visit waited) stays and is then stored.
      const carried = hadServerWorkspace.current ? [] : LANGUAGES.filter(item => textOf(item) !== startSources.current[item]);
      const local = Object.fromEntries(carried.map(item => [item, textOf(item)])) as Partial<Record<CodeLanguage, string>>;
      // Still kept after waiting: the earlier visit could not store it. It comes back instead of the server text.
      const left = hadServerWorkspace.current ? undefined : leftCodeDrafts.get(key);
      let restored: CodeLanguage[] = [];
      let safe = false;
      if (left) {
        leftCodeDrafts.release(key, left);
        restored = (Object.keys(left.texts) as CodeLanguage[])
          .filter(item => !carried.includes(item) && left.texts[item] !== sourceOf(workspace, item));
        for (const item of restored) local[item] = left.texts[item];
        // Saved again automatically only when nobody stored another version since; otherwise the person decides.
        safe = !left.conflict && left.baseRevision === workspace.revision;
      }
      hadServerWorkspace.current = true;
      setDrafts({ json: workspace.json.source, csharpModel: workspace.cSharpModel.source, csharpPdf: workspace.cSharpPdf.source, csharpBase64: workspace.cSharpBase64.source, ...local });
      serverSources.current = Object.fromEntries(LANGUAGES.map(item => [item, sourceOf(workspace, item)]));
      setStatuses({ json: 'Saved', csharpModel: workspace.cSharpModel.source ? 'Saved' : 'Outdated', csharpPdf: workspace.cSharpPdf.source ? 'Saved' : 'Outdated', csharpBase64: workspace.cSharpBase64.source ? 'Saved' : 'Outdated',
        ...Object.fromEntries(carried.map(item => [item, 'Modified'])),
        ...Object.fromEntries(restored.map(item => [item, safe ? 'Modified' : 'Conflict'])) });
      setRestoreNotice(restored.length ? { kind: safe ? 'retry' : 'conflict', sources: restored,
        server: Object.fromEntries(restored.map(item => [item, sourceOf(workspace, item)])) } : null);
      setWorkspaceRevision(workspace.revision);
      setBaseTemplateRevision(workspace.baseTemplateRevision);
      setPersisted(workspace.persisted);
      setPreviewDesign(local.json !== undefined ? parseAndValidate(local.json, t).parsed : workspace.canonicalDesign as ParsedDesign);
      setBaseline(workspace.canonicalDesign as ParsedDesign);
      setPreviewProvenance(null);
      setPdfSource(null);
      setEditorKey(value => value + 1);
    }).catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : String(cause)); })
      .finally(() => { if (!controller.signal.aborted) { setBusy(null); setWaitingForLeftSave(false); } });
    return () => controller.abort();
  }, [templateId]);

  useEffect(() => {
    if (!templateId || !['Modified', 'Generated'].includes(statuses[language]) || saving.current || busy || pendingApply) return;
    const timer = window.setTimeout(async () => {
      if (saving.current) return; // leaving or resetting already saves
      saving.current = true; setBusy('saving');
      try {
        const workspace = await saveCodeDraft(templateId, workspaceRevision, language, drafts[language]);
        serverSources.current[language] = drafts[language];
        revisionRef.current = workspace.revision;
        setWorkspaceRevision(workspace.revision); setPersisted(true);
        if (latestDrafts.current[language] === drafts[language])
          setStatuses(current => ({ ...current, [language]: 'Saved' }));
      } catch (cause: any) {
        setStatuses(current => ({ ...current, [language]: cause?.status === 409 ? 'Conflict' : 'Modified' }));
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally { saving.current = false; setBusy(null); }
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [drafts, language, statuses, templateId, workspaceRevision, busy, pendingApply]);

  const handleChange = useCallback((value: string) => {
    setDrafts(current => ({ ...current, [language]: value }));
    setStatuses(current => ({ ...current, [language]: 'Modified' }));
    setError('');
    if (language === 'json') {
      const parsed = parseAndValidate(value, t);
      setPreviewDesign(parsed.parsed);
      setDiagnostics(parsed.validation.errors.map(message => ({ code: 'PVADCODE-LOCAL', severity: 'error', message })));
    } else {
      setPreviewProvenance(current => current?.language === language ? null : current);
      if (language === 'csharpPdf') { replacePdfUrl(null); setPdfSource(null); }
    }
  }, [language, replacePdfUrl, t]);

  const requireTemplate = () => {
    if (!templateId) throw new Error(t('workspace.saveFirst'));
    return templateId;
  };

  const validate = async () => {
    setBusy('validating'); setError('');
    try {
      const result = await validateCodeDraft(requireTemplate(), language, activeSource);
      const next = result.diagnostics ?? [];
      setDiagnostics(next);
      setCheckedAt(new Date());
      setStatuses(current => ({ ...current, [language]: next.some((item: CodeDiagnostic) => item.severity === 'error') ? 'Invalid' : current[language] }));
      if (result.canonicalDesign) {
        setPreviewDesign(result.canonicalDesign);
        setPreviewProvenance({ language, source: activeSource, at: new Date() });
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(null); }
  };

  const run = async () => {
    setBusy('running'); setError(''); replacePdfUrl(null); setPdfSource(null);
    try {
      const result = await executeCodeDraft(requireTemplate(), language, activeSource);
      setDiagnostics(result.diagnostics ?? []);
      setCheckedAt(new Date());
      if (!result.success) { setStatuses(current => ({ ...current, [language]: 'Invalid' })); return; }
      if (result.canonicalDesign) {
        setPreviewDesign(result.canonicalDesign);
        setPreviewProvenance({ language, source: activeSource, at: new Date() });
      }
      if (language === 'csharpPdf') {
        replacePdfUrl(pdfUrl(result.pdfBytes));
        if (result.pdfBytes) setPdfSource(activeSource);
      }
      setPreviewTab('preview');
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(null); }
  };

  const convert = async (targetLanguage: CodeLanguage) => {
    if (language === targetLanguage) return;
    setBusy('converting'); setError('');
    try {
      const result = await convertCodeDraft(requireTemplate(), language, targetLanguage, activeSource);
      setDiagnostics(result.diagnostics);
      setPendingConversion(result);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(null); }
  };

  const acceptConversion = () => {
    if (!pendingConversion) return;
    setDrafts(current => ({ ...current, [pendingConversion.targetLanguage]: pendingConversion.generatedSource }));
    setStatuses(current => ({ ...current, [pendingConversion.targetLanguage]: 'Generated' }));
    if (pendingConversion.canonicalDesign) {
      setPreviewDesign(pendingConversion.canonicalDesign);
      setPreviewProvenance({
        language: pendingConversion.targetLanguage,
        source: pendingConversion.generatedSource,
        at: new Date(),
      });
    }
    if (pendingConversion.targetLanguage === 'csharpPdf') {
      replacePdfUrl(null);
      setPdfSource(null);
    }
    setLanguage(pendingConversion.targetLanguage); setPendingConversion(null); setEditorKey(value => value + 1);
  };

  const apply = async () => {
    if (saving.current || busy) return;
    setBusy('comparing'); setError('');
    try {
      try { await onBeforeCompare?.(); }
      catch { throw new Error(t('applyReview.saveRequired')); }
      const review = await compareCodeDraft(requireTemplate(), workspaceRevision, language, activeSource);
      setDiagnostics(review.conversion.diagnostics);
      if (latestDrafts.current[language] !== activeSource) throw new Error(t('applyReview.sourceChanged'));
      setPendingApply({ ...review, language, source: activeSource });
    } catch (cause: any) {
      if (cause?.status === 409) setStatuses(current => ({ ...current, [language]: 'Conflict' }));
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally { setBusy(null); }
  };

  const confirmApply = async () => {
    if (!pendingApply || busy || saving.current) return;
    const review = pendingApply;
    setBusy('applying'); setError('');
    try {
      const result = await applyCodeDraft(requireTemplate(), review.workspaceRevision, review.templateRevision,
        review.language, review.source, review.conversion.canonicalChecksum);
      setWorkspaceRevision(result.workspaceRevision); setBaseTemplateRevision(result.templateRevision);
      setPreviewDesign(result.conversion.canonicalDesign as ParsedDesign);
      setBaseline(result.conversion.canonicalDesign as ParsedDesign);
      setPreviewProvenance({ language: review.language, source: review.source, at: new Date() });
      onApply(result.conversion.canonicalDesign as ParsedDesign, result.templateRevision);
      setStatuses(current => ({ ...current, [review.language]: latestDrafts.current[review.language] === review.source ? 'Saved' : 'Modified' }));
    } catch (cause: any) {
      if (cause?.status === 409) setStatuses(current => ({ ...current, [language]: 'Conflict' }));
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally { setPendingApply(null); setBusy(null); }
  };

  /**
   * "Reset to the design": JSON returns to the workspace's canonical design (never the edited live
   * preview), a C# source is emptied and becomes outdated. A persisted workspace is reset on the
   * server first, and the status shows "up to date" only for what the server actually stored.
   */
  const restore = async () => {
    setPendingRestore(false);
    const source = language;
    const show = (content: string) => {
      setDrafts(current => ({ ...current, [source]: content }));
      if (source === 'json') {
        const parsed = parseAndValidate(content, t);
        setPreviewDesign(parsed.parsed);
        setDiagnosticsFor('json', []);
      } else {
        setDiagnosticsFor(source, []);
        setPreviewProvenance(current => current?.language === source ? null : current);
        if (source === 'csharpPdf') { replacePdfUrl(null); setPdfSource(null); }
      }
      setEditorKey(value => value + 1);
    };
    const resetStatus = source === 'json' ? 'Saved' : 'Outdated';
    if (!templateId || !persisted) {
      // Nothing is stored yet: the server would hand out exactly this canonical state.
      show(source === 'json' ? JSON.stringify(baseline, null, 2) : '');
      setStatuses(current => ({ ...current, [source]: templateId ? resetStatus : (source === 'json' ? 'Modified' : 'Outdated') }));
      return;
    }
    // Editing stays possible while the server answers; what the person typed meanwhile must win.
    // What the person confirmed to discard is the editor's state at this moment, including keystrokes
    // the debounce has not reported yet. Only an editor state reached after this moment may overtake
    // the reset. Text comparisons cannot tell the order (undo can bring back the confirmed text while
    // React still holds an intermediate one), so the editor's undo-aware version decides, and the
    // editor's actual content wins over whatever React was told last.
    const reported = latestDrafts.current[source];
    const confirmedVersion = editorRef.current?.getVersion() ?? null;
    saving.current = true; setBusy('saving'); setError('');
    try {
      const workspace = await restoreCodeDraft(templateId, workspaceRevision, source);
      serverSources.current[source] = sourceOf(workspace, source);
      revisionRef.current = workspace.revision;
      setWorkspaceRevision(workspace.revision);
      setBaseTemplateRevision(workspace.baseTemplateRevision);
      setBaseline(workspace.canonicalDesign as ParsedDesign);
      const editor = editorRef.current;
      const version = editor?.getVersion() ?? null;
      const editedSince = confirmedVersion !== null && version !== null
        ? version !== confirmedVersion
        // Without a ready editor nobody could type; only a newer report would count.
        : latestDrafts.current[source] !== reported;
      if (editedSince) {
        const newer = version !== null && editor ? editor.getValue() : latestDrafts.current[source];
        setDrafts(current => ({ ...current, [source]: newer }));
        setStatuses(current => ({ ...current, [source]: 'Modified' }));
        if (source === 'json') {
          const parsed = parseAndValidate(newer, t);
          setPreviewDesign(parsed.parsed);
          setDiagnosticsFor('json', parsed.validation.errors.map(message => ({ code: 'PVADCODE-LOCAL', severity: 'error', message })));
        }
        return;
      }
      // Remounting the editor drops any pending debounce, so no earlier text can come back.
      show(sourceOf(workspace, source));
      setStatuses(current => ({ ...current, [source]: resetStatus }));
    } catch (cause: any) {
      if (cause?.status === 409) setStatuses(current => ({ ...current, [source]: 'Conflict' }));
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally { saving.current = false; setBusy(null); }
  };

  /**
   * Stores every source whose text differs from what the server has, before the workspace is left.
   * The active source is read from the editor itself, so keystrokes still waiting in its debounce count.
   * Waits for a running save, reset or apply first; repeats while input keeps arriving during saving.
   */
  const flushDrafts = async () => {
    // Restored code competes with another stored version: storing it now would overwrite that unasked.
    if (restoreConflict.current) throw new Error(t('restore.decideFirst'));
    if (!templateId) {
      // Nowhere to store it yet: never report unsaved code as saved; the person stays and saves the template.
      if (LANGUAGES.some(source => textOf(source) !== startSources.current[source])) throw new Error(t('leave.saveTemplateFirst'));
      return;
    }
    while (saving.current || busyRef.current === 'applying' || busyRef.current === 'loading')
      await new Promise(resolve => window.setTimeout(resolve, 50));
    saving.current = true; setBusy('saving'); setError('');
    let current: CodeLanguage = languageRef.current;
    try {
      for (let round = 0; round < 5; round += 1) {
        const unsaved = LANGUAGES.filter(source => textOf(source) !== (serverSources.current[source] ?? ''));
        if (unsaved.length === 0) return;
        for (const source of unsaved) {
          current = source;
          const text = textOf(source);
          const workspace = await saveCodeDraft(templateId, revisionRef.current, source, text);
          serverSources.current[source] = text;
          revisionRef.current = workspace.revision;
          setWorkspaceRevision(workspace.revision); setPersisted(true);
          setDrafts(drafts => ({ ...drafts, [source]: text }));
          setStatuses(statuses => ({ ...statuses, [source]: textOf(source) === text ? 'Saved' : 'Modified' }));
        }
      }
      throw new Error(t('leave.stillChanging'));
    } catch (cause: any) {
      if (cause?.status === 409) setStatuses(statuses => ({ ...statuses, [current]: 'Conflict' }));
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      throw new Error(t('leave.saveFailed', { message }));
    } finally { saving.current = false; setBusy(null); }
  };
  useEffect(() => {
    if (!flushRef) return undefined;
    flushRef.current = flushDrafts;
    return () => { flushRef.current = null; };
  });

  /**
   * Sources whose text is not stored yet. Before the server workspace has loaded, only edits against the
   * starting text count, because nothing on the server can be compared yet.
   */
  const unsavedSources = () => (templateId && hadServerWorkspace.current
    ? LANGUAGES.filter(source => textOf(source) !== (serverSources.current[source] ?? ''))
    : LANGUAGES.filter(source => textOf(source) !== startSources.current[source]));
  const unsavedRef = useRef(unsavedSources);
  unsavedRef.current = unsavedSources;

  /**
   * Signing out and switching the organization end this session and reload the page, so the code is asked about
   * before anything on the server changes, also while the workspace is hidden behind the Design view. Save stores
   * every source (keystrokes still waiting in the editor included) and goes on only when the server confirmed it;
   * Discard goes on without storing, but nothing is thrown away unless the session really changes.
   */
  const [sessionLeave, setSessionLeave] = useState<{ resolve: (outcome: 'saved' | 'discarded' | null) => void } | null>(null);
  const [sessionLeaveBusy, setSessionLeaveBusy] = useState(false);
  const [sessionLeaveError, setSessionLeaveError] = useState('');
  useEffect(() => registerSessionLeaveGuard(async () => {
    if (unsavedRef.current().length === 0) return 'clean';
    setSessionLeaveError('');
    return new Promise<'saved' | 'discarded' | null>(resolve => setSessionLeave({ resolve }));
  }), []);
  const finishSessionLeave = (outcome: 'saved' | 'discarded' | null) => {
    sessionLeave?.resolve(outcome);
    setSessionLeave(null);
    setSessionLeaveError('');
  };
  const saveForSessionLeave = async () => {
    setSessionLeaveBusy(true);
    setSessionLeaveError('');
    try {
      await flushDrafts();
      finishSessionLeave('saved');
    } catch (cause) {
      // 409, offline, no template yet: the person stays with the code, and the session stays as it is.
      setSessionLeaveError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSessionLeaveBusy(false);
    }
  };

  // Closing or reloading the tab cannot wait for a save: the browser asks first while code is unsaved.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      // Sign-out or organization switch already asked about this code before the session changed.
      if (isSessionLeaving() || unsavedRef.current().length === 0) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  /**
   * Leaving inside the app (sidebar, browser Back, header links) unmounts the workspace without asking.
   * The texts are taken while the editor still exists and kept outside the component for this tab
   * (`leftCodeDrafts`), then stored in the background. Whatever cannot be stored stays kept and is
   * offered back when the same template is opened again; a visit opened meanwhile waits for the save.
   */
  const leaveRef = useRef<() => void>(() => {});
  leaveRef.current = () => {
    const unsaved = unsavedSources();
    if (unsaved.length === 0) return;
    const key = leftCodeDraftKey(draftScope, templateId);
    const texts = Object.fromEntries(unsaved.map(source => [source, textOf(source)])) as Partial<Record<CodeLanguage, string>>;
    const loaded = Boolean(templateId) && hadServerWorkspace.current;
    const entry = leftCodeDrafts.keep(key, texts, loaded ? revisionRef.current : null, session);
    if (!leftCodeDrafts.isKept(key, entry)) return; // the session has ended (signed out)
    if (!loaded) {
      notify.info(t(templateId ? 'leave.kept' : 'leave.keptUnsaved'));
      return;
    }
    if (entry.conflict || restoreConflict.current || unsaved.some(source => statusesRef.current[source] === 'Conflict')) {
      // Another version is stored: keep this one for a decision instead of overwriting it.
      entry.conflict = true;
      notify.warning(t('leave.keptConflict'));
      return;
    }
    if (entry.saving) return; // the running save also takes these newer texts
    const id = templateId!;
    entry.saving = true;
    entry.settled = (async () => {
      // A save of this visit that is already running finishes first; its revision is the base for the next one.
      while (saving.current) await new Promise(resolve => window.setTimeout(resolve, 50));
      saving.current = true;
      entry.baseRevision = revisionRef.current;
      try {
        for (let source = Object.keys(entry.texts)[0] as CodeLanguage | undefined; source; source = Object.keys(entry.texts)[0] as CodeLanguage | undefined) {
          if (!leftCodeDrafts.isKept(key, entry)) return; // signed out meanwhile: nothing more is sent
          const text = entry.texts[source]!;
          const workspace = await saveCodeDraft(id, entry.baseRevision!, source, text);
          entry.baseRevision = workspace.revision;
          revisionRef.current = workspace.revision;
          serverSources.current[source] = text;
          if (entry.texts[source] === text) delete entry.texts[source];
        }
        leftCodeDrafts.release(key, entry);
      } catch (cause: any) {
        entry.conflict = cause?.status === 409;
        entry.error = cause instanceof Error ? cause.message : String(cause);
        notify.error(t(entry.conflict ? 'leave.backgroundConflict' : 'leave.backgroundSaveFailed', { message: entry.error }));
      } finally { saving.current = false; entry.saving = false; }
    })();
  };
  // A layout cleanup runs before the editor below is disposed, so its latest text can still be read.
  useLayoutEffect(() => () => leaveRef.current(), []);

  // Without a template the restored code now belongs to this visit; leaving again keeps it again.
  useEffect(() => {
    if (templateId || !startEntry) return;
    leftCodeDrafts.release(leftCodeDraftKey(draftScope, templateId), startEntry);
    if (startEntry.texts.json !== undefined) setPreviewDesign(parseAndValidate(startEntry.texts.json, t).parsed);
  }, []);

  // Restored code that is safe to store (same server revision as when it was left) is stored right away,
  // for every restored source, not only the one that is open.
  const retried = useRef(false);
  useEffect(() => {
    if (restoreNotice?.kind !== 'retry' || retried.current || busy || saving.current) return;
    retried.current = true;
    void flushDrafts().catch(() => { /* the error banner and statuses already say what happened */ });
  }, [restoreNotice, busy]);
  // The notice goes once everything it restored is stored.
  useEffect(() => {
    if (restoreNotice && restoreNotice.kind !== 'conflict' && restoreNotice.sources.every(source => statuses[source] === 'Saved'))
      setRestoreNotice(null);
  }, [restoreNotice, statuses]);

  const showRestored = (texts: Partial<Record<CodeLanguage, string>>) => {
    setDrafts(current => ({ ...current, ...texts }));
    if (texts.json !== undefined) setPreviewDesign(parseAndValidate(texts.json, t).parsed);
    setEditorKey(value => value + 1);
  };
  /** Conflict: the restored code wins over the other stored version, on the person's explicit decision. */
  const keepRestored = () => {
    if (!restoreNotice) return;
    const sources = restoreNotice.sources;
    restoreConflict.current = false;
    setRestoreNotice({ ...restoreNotice, kind: 'retry' });
    setStatuses(current => ({ ...current, ...Object.fromEntries(sources.map(source => [source, 'Modified'])) }));
    void flushDrafts().catch(() => { /* shown in the error banner */ });
  };
  /** The stored version wins; the restored code is dropped. */
  const useStoredVersion = () => {
    if (!restoreNotice) return;
    const texts = restoreNotice.server;
    showRestored(texts);
    setStatuses(current => ({ ...current, ...Object.fromEntries(restoreNotice.sources.map(source =>
      [source, source === 'json' || texts[source] ? 'Saved' : 'Outdated'])) }));
    setRestoreNotice(null);
  };
  /** Without a template: back to what the workspace started with. */
  const discardRestored = () => {
    if (!restoreNotice) return;
    showRestored(Object.fromEntries(restoreNotice.sources.map(source => [source, startSources.current[source]])));
    setStatuses(current => ({ ...current, ...Object.fromEntries(restoreNotice.sources.map(source => [source, EMPTY_STATUS[source]])) }));
    setRestoreNotice(null);
  };

  const insertStarter = (key: StarterKey) => {
    const json = JSON.stringify(STARTER_TEMPLATES[key], null, 2);
    setPendingStarter(null);
    // Inserted as one edit in the open editor, so ⌘Z brings the previous draft back and ⇧⌘Z redoes it.
    if (language === 'json' && editorRef.current?.replaceContent(json)) {
      focusEditorAfterDialog.current = true;
      handleChange(json);
      return;
    }
    setLanguage('json');
    handleChange(json);
    setDrafts(current => ({ ...current, json }));
    setEditorKey(value => value + 1);
  };

  const importLegacy = () => {
    if (!legacyDraft) return;
    setDrafts(current => ({ ...current, json: legacyDraft }));
    setStatuses(current => ({ ...current, json: 'Modified' }));
    setLanguage('json'); setLegacyDraft(null); setEditorKey(value => value + 1);
    for (const key of [LEGACY_STORAGE_KEY]) {
      try {
        if (localStorage.getItem(key) === legacyDraft) localStorage.removeItem(key);
      } catch { /* Preserve different or concurrently updated recovery drafts. */ }
    }
  };

  const exportPdf = async () => {
    if (language === 'csharpPdf' && activePdfBlobUrl) {
      const anchor = document.createElement('a'); anchor.href = activePdfBlobUrl; anchor.download = 'pvad-code.pdf'; anchor.click(); return;
    }
    if (activePreviewDesign) await ExportService.exportJsonToPDF(activePreviewDesign, activePreviewDesign.name ?? 'document');
  };

  const copySource = async () => {
    try {
      await navigator.clipboard.writeText(editorRef.current?.getValue() ?? activeSource);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  };

  const downloadSource = () => download(
    new Blob([editorRef.current?.getValue() ?? activeSource], { type: 'text/plain' }),
    `${(initialDesign.name ?? 'document').replace(/[^\w.-]+/g, '-')}.${language}.${sourceExtension(language)}`,
  );

  const saveTemplate = async () => {
    if (!onSaveTemplate) return;
    setSavingTemplate(true);
    try { await onSaveTemplate(); } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setSavingTemplate(false); }
  };

  const goToProblem = (item: CodeDiagnostic) => {
    if (item.line) editorRef.current?.revealLine(item.line, item.column);
  };

  // The closing dialog hands focus back to its trigger; after an inserted example, the editor takes
  // it again so ⌘Z goes straight to the editor's undo.
  useEffect(() => {
    if (pendingStarter || !focusEditorAfterDialog.current) return;
    focusEditorAfterDialog.current = false;
    editorRef.current?.focus();
  }, [pendingStarter]);

  // F8 jumps to the next problem that has a line.
  const nextProblem = useCallback(() => {
    const located = diagnostics.filter(item => item.line);
    if (located.length === 0) return;
    problemIndex.current = (problemIndex.current + 1) % located.length;
    goToProblem(located[problemIndex.current]);
  }, [diagnostics]);

  useEffect(() => {
    const move = (event: MouseEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setSplitPct(Math.min(75, Math.max(25, ((event.clientX - rect.left) / rect.width) * 100)));
    };
    const up = () => { dragging.current = false; };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
  }, []);

  const conversionDiff = pendingConversion ? designDiff(activePreviewDesign ?? previewDesign, pendingConversion.canonicalDesign as ParsedDesign) : null;
  const disabledServer = !!busy || !serverReady || !!pendingApply;
  const lineCount = activeSource ? activeSource.split(/\r?\n/).length : 0;
  const statusKey = (status: DraftStatus) => status.toLowerCase();
  const draftState = Object.values(statuses).includes('Conflict') ? 'conflict'
    : busy === 'saving' ? 'saving'
      : Object.values(statuses).some(status => status === 'Modified' || status === 'Generated') ? 'pending' : 'saved';
  const time = (value: Date) => value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return <div className={`live-code-editor lce${readOnlyViewport ? ' is-read-only' : ''}`}
    onKeyDown={event => { if (event.key === 'F8') { event.preventDefault(); nextProblem(); } }}>
    {/* In a portal: the workspace may be hidden behind the Design view while the question is asked. */}
    {sessionLeave && createPortal(<LeaveDialog busy={sessionLeaveBusy} error={sessionLeaveError} body={t('sessionLeave.codeBody')}
      onSave={() => void saveForSessionLeave()} onDiscard={() => finishSessionLeave('discarded')}
      onCancel={() => finishSessionLeave(null)} />, document.body)}
    {/* Back to the design and the document name on the left, the one action on the right. No view switch:
        the preview sits beside the code. */}
    <header className="lce-top">
      <div className="lce-top-start">
        {headerStart ?? <button type="button" className="lce-btn is-icon" onClick={onBack} aria-label={t('back')}><FiArrowLeft aria-hidden="true" /></button>}
        <span className={`lce-draft-state is-${draftState}`} role="status">
          <i aria-hidden="true" />{t(`draftState.${draftState}`)}
        </span>
      </div>
      <div className="lce-top-end">
        {!readOnlyViewport && (
          <button type="button" className="lce-btn is-primary" onClick={apply} disabled={disabledServer || !persisted}
            title={!serverReady ? t('workspace.saveFirst') : undefined}>
            <FiCheck aria-hidden="true" />{t('actions.apply')}
          </button>
        )}
      </div>
    </header>

    <div className="lce-bar">
      <div className="lce-sources" role="tablist" aria-label={t('sources.label')}>
        {LANGUAGES.map(item => <button key={item} type="button" role="tab" aria-selected={language === item}
          disabled={!!busy || !!pendingApply}
          className={`lce-source${language === item ? ' is-active' : ''}`} onClick={() => setLanguage(item)}
          title={t(`statusHint.${statusKey(statuses[item])}`)}>
          <span className="lce-source-name">{t(languageLabelKey(item))}</span>
          <small className={`code-draft-status status-${statusKey(statuses[item])}`}>
            <i aria-hidden="true" />{t(`status.${statusKey(statuses[item])}`)}
          </small>
        </button>)}
      </div>
      <span className="lce-spacer" />
      {readOnlyViewport ? (
        <>
          <button type="button" className="lce-btn is-dark" onClick={() => void copySource()}><FiCopy aria-hidden="true" />{copied ? t('editor.copied') : t('editor.copy')}</button>
          <button type="button" className="lce-btn is-dark" onClick={downloadSource}><FiDownload aria-hidden="true" />{t('menu.downloadSource')}</button>
        </>
      ) : (
        <>
          <button type="button" className="lce-btn is-dark" onClick={validate} disabled={disabledServer}><FiShield aria-hidden="true" />{t('actions.validate')}</button>
          <button type="button" className="lce-btn is-light" onClick={run} disabled={disabledServer}>
            <FiPlay aria-hidden="true" />{t('actions.run')}<kbd>⌘↵</kbd>
          </button>
          <MenuButton label={t('actions.convertTo')} icon={<FiRepeat aria-hidden="true" />} className="is-dark" disabled={disabledServer}>
            {close => LANGUAGES.filter(item => item !== language).map(item => (
              <button key={item} type="button" role="menuitem" onClick={() => { close(); void convert(item); }}>
                {t('actions.convertInto', { target: t(languageLabelKey(item)) })}
              </button>
            ))}
          </MenuButton>
          <MenuButton label={t('menu.more')} icon={<FiMoreHorizontal aria-hidden="true" />} className="is-dark is-icon" iconOnly>
            {close => <>
              <span className="lce-menu-group">{t('menu.edit')}</span>
              <button type="button" role="menuitem" onClick={() => { close(); editorRef.current?.format(); }}><FiAlignLeft aria-hidden="true" />{t('editor.format')}<kbd>⇧⌥F</kbd></button>
              <button type="button" role="menuitem" onClick={() => { close(); void copySource(); }}><FiCopy aria-hidden="true" />{t('editor.copy')}</button>
              {language === 'json' && <button type="button" role="menuitem" onClick={() => { close(); setPendingStarter('invoice'); }}><FiFileText aria-hidden="true" />{t('menu.insertExample')}</button>}
              <button type="button" role="menuitem" disabled={!!busy} onClick={() => { close(); setPendingRestore(true); }}><FiRotateCcw aria-hidden="true" />{t('actions.restore')}</button>
              <span className="lce-menu-group">{t('menu.output')}</span>
              <button type="button" role="menuitem" disabled={!!busy || !activePreviewDesign && !activePdfBlobUrl} onClick={() => { close(); void exportPdf(); }}><FiDownload aria-hidden="true" />{t('exportPdf')}</button>
              <button type="button" role="menuitem" onClick={() => { close(); downloadSource(); }}><FiDownload aria-hidden="true" />{t('menu.downloadSource')}</button>
            </>}
          </MenuButton>
        </>
      )}
    </div>

    {readOnlyViewport && <aside className="lce-banner is-info"><FiMonitor aria-hidden="true" /><span>{t('workspace.phoneReadOnly')}</span></aside>}
    {legacyDraft && <aside className="lce-banner is-info"><FiInfo aria-hidden="true" /><span>{t('workspace.legacy')}</span>
      <button type="button" className="lce-btn" onClick={importLegacy}>{t('actions.importLegacy')}</button>
      <button type="button" className="lce-btn" onClick={() => setLegacyDraft(null)}>{t('actions.dismiss')}</button></aside>}
    {!templateId && <aside className="lce-banner is-info code-workspace-banner"><FiSave aria-hidden="true" /><span><b>{t('workspace.saveFirstTitle')}</b> {t('workspace.waiting')}</span>
      {onSaveTemplate && <button type="button" className="lce-btn is-primary" disabled={savingTemplate} onClick={() => void saveTemplate()}>{t('workspace.saveTemplate')}</button>}</aside>}
    {templateRevision > baseTemplateRevision && <aside className="lce-banner is-warning code-workspace-banner" role="status"><FiAlertTriangle aria-hidden="true" /><span>{t('applyReview.staleBase', {
      base: baseTemplateRevision, current: templateRevision,
    })}</span></aside>}
    {statuses[language] === 'Outdated' && language !== 'json' && !activeSource && !busy && <aside className="lce-banner is-info">
      <FiRefreshCw aria-hidden="true" /><span>{t('workspace.outdatedHint', { source: t(languageLabelKey(language)) })}</span>
      {!readOnlyViewport && serverReady && <button type="button" className="lce-btn" onClick={() => { const from = language; setLanguage('json'); void convertFromJson(from); }}>{t('workspace.generate')}</button>}
    </aside>}
    {pendingApply && <CodeApplyReview review={pendingApply} busy={!!busy}
      onConfirm={() => void confirmApply()} onCancel={() => setPendingApply(null)} />}
    {waitingForLeftSave
      ? <div className="lce-progress" role="status"><i aria-hidden="true" />{t('restore.waiting')}</div>
      : busy && busy !== 'saving' && <div className="lce-progress" role="status"><i aria-hidden="true" />{t(`busy.${busy}`)}</div>}
    {restoreNotice && <aside className={`lce-banner lce-restore ${restoreNotice.kind === 'conflict' ? 'is-warning' : 'is-info'}`} role="status">
      <FiRotateCcw aria-hidden="true" />
      <span>{t(`restore.${restoreNotice.kind}`, { sources: restoreNotice.sources.map(source => t(languageLabelKey(source))).join(', ') })}</span>
      {!readOnlyViewport && restoreNotice.kind === 'conflict' && <button type="button" className="lce-btn is-primary" onClick={keepRestored}>{t('restore.keepMine')}</button>}
      {!readOnlyViewport && restoreNotice.kind !== 'unsaved' && <button type="button" className="lce-btn" onClick={useStoredVersion}>{t('restore.useSaved')}</button>}
      {!readOnlyViewport && restoreNotice.kind === 'unsaved' && <button type="button" className="lce-btn" onClick={discardRestored}>{t('restore.discard')}</button>}
    </aside>}
    {error && <div className="code-workspace-error lce-banner is-error" role="alert">{displaySystemMessage(error)}</div>}

    {pendingConversion && conversionDiff && <ReviewDialog labelId="code-convert-title" onCancel={() => setPendingConversion(null)} className="lce-convert-review">
      <h2 id="code-convert-title">{t('convertReview.title')}</h2>
      <p className="lce-arrow"><span>{t(languageLabelKey(pendingConversion.sourceLanguage))}</span>→<span>{t(languageLabelKey(pendingConversion.targetLanguage))}</span></p>
      <p className="lce-note is-info"><FiInfo aria-hidden="true" /><span>{t(`fidelity.${pendingConversion.documentFidelity ?? pendingConversion.fidelity}`, { defaultValue: String(pendingConversion.documentFidelity ?? pendingConversion.fidelity) })}</span></p>
      {drafts[pendingConversion.targetLanguage] && <p className="lce-note is-warning"><FiAlertTriangle aria-hidden="true" />
        <span>{t(`preservation.${pendingConversion.sourcePreservation}`, { defaultValue: t('preservation.regenerated'), target: t(languageLabelKey(pendingConversion.targetLanguage)) })}</span></p>}
      <ChangeCounts changes={conversionDiff} />
      <div className="lce-dialog-actions">
        <button type="button" className="lce-btn" onClick={() => setPendingConversion(null)}>{t('actions.cancel')}</button>
        <button type="button" className="lce-btn is-primary" onClick={acceptConversion}>{t('actions.accept')}</button>
      </div>
    </ReviewDialog>}

    {pendingStarter && <ReviewDialog labelId="code-example-title" onCancel={() => setPendingStarter(null)}>
      <h2 id="code-example-title">{t('examples.title')}</h2>
      <p>{t('examples.replaces')}</p>
      <div className="lce-choices" role="radiogroup" aria-labelledby="code-example-title">
        {STARTERS.map(key => <label key={key} className={`lce-choice${pendingStarter === key ? ' is-selected' : ''}`}>
          <input type="radio" name="code-example" checked={pendingStarter === key} onChange={() => setPendingStarter(key)} />
          <span><b>{t(`examples.${key}.name`)}</b><small>{t(`examples.${key}.text`)}</small></span>
        </label>)}
      </div>
      <div className="lce-dialog-actions">
        <button type="button" className="lce-btn" onClick={() => setPendingStarter(null)}>{t('actions.cancel')}</button>
        <button type="button" className="lce-btn is-primary" onClick={() => insertStarter(pendingStarter)}>{t('examples.insert', { name: t(`examples.${pendingStarter}.name`) })}</button>
      </div>
    </ReviewDialog>}

    {pendingRestore && <ReviewDialog labelId="code-restore-title" onCancel={() => setPendingRestore(false)}>
      <h2 id="code-restore-title">{t('restoreReview.title', { source: t(languageLabelKey(language)) })}</h2>
      <p>{t(language === 'json' ? 'restoreReview.json' : 'restoreReview.csharp')}</p>
      <div className="lce-dialog-actions">
        <button type="button" className="lce-btn" onClick={() => setPendingRestore(false)}>{t('actions.cancel')}</button>
        <button type="button" className="lce-btn is-danger" onClick={() => void restore()}>{t('restoreReview.confirm')}</button>
      </div>
    </ReviewDialog>}

    <div className="live-code-editor-body lce-body" ref={containerRef}>
      <div className="lce-editor" style={readOnlyViewport ? undefined : { width: `${splitPct}%` }}>
        <JsonEditorPane ref={editorRef} key={`${language}-${editorKey}`} value={activeSource} language={language}
          onChange={handleChange} onCsharpConvert={run} markers={diagnostics} readOnly={readOnlyViewport}
          label={t(languageLabelKey(language))} onCursor={(line, column) => setCursor({ line, column })} />
        <section className="lce-problems" aria-label={t('problems.title')}>
          <div className="lce-problems-head">
            <b>{t('problems.title')}</b>
            {problemCounts.errors > 0 && <span className="lce-count is-error">{t('problems.errors', { count: problemCounts.errors })}</span>}
            {problemCounts.warnings > 0 && <span className="lce-count is-warning">{t('problems.warnings', { count: problemCounts.warnings })}</span>}
            {diagnostics.length === 0 && <span className="lce-muted">{t('problems.none')}</span>}
            {checkedAt && <span className="lce-muted lce-push">{t('problems.checkedAt', { time: time(checkedAt) })}</span>}
          </div>
          {diagnostics.length > 0 && <ul>
            {diagnostics.map((item, index) => <li key={`${item.code}-${index}`}>
              <button type="button" className={`lce-problem diagnostic-${item.severity}`} onClick={() => goToProblem(item)} disabled={!item.line}
                title={item.elementId ? t('problems.element', { id: item.elementId }) : undefined}>
                {item.severity === 'error' ? <FiAlertCircle aria-hidden="true" /> : item.severity === 'warning' ? <FiAlertTriangle aria-hidden="true" /> : <FiInfo aria-hidden="true" />}
                <span className="lce-problem-line">{item.line ? t('problems.line', { line: item.line }) : '–'}</span>
                <span className="lce-problem-text">{displaySystemMessage(item.message)}</span>
                <code>{displayDiagnosticCode(item.code)}</code>
              </button>
            </li>)}
          </ul>}
        </section>
      </div>
      {!readOnlyViewport && <>
        <div className="lce-splitter" role="separator" aria-orientation="vertical" tabIndex={0}
          aria-label={t('workspace.splitter')} aria-valuemin={25} aria-valuemax={75} aria-valuenow={Math.round(splitPct)}
          onMouseDown={event => { event.preventDefault(); dragging.current = true; }}
          onKeyDown={event => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); setSplitPct(value => Math.max(25, value - 5)); }
            if (event.key === 'ArrowRight') { event.preventDefault(); setSplitPct(value => Math.min(75, value + 5)); }
          }}></div>
        <div className="lce-preview" style={{ width: `${100 - splitPct}%` }}>
          <div className="lce-preview-head">
            <div role="tablist" aria-label={t('previewTabs.label')} className="lce-preview-tabs">
              <button type="button" role="tab" aria-selected={previewTab === 'preview'} onClick={() => setPreviewTab('preview')}>{t('previewTabs.preview')}</button>
              <button type="button" role="tab" aria-selected={previewTab === 'changes'} onClick={() => setPreviewTab('changes')}>
                {t('previewTabs.changes')}{changeCount > 0 && <span className="lce-count">{changeCount}</span>}
              </button>
            </div>
            <span className="lce-muted lce-push">{language === 'json'
              ? t('previewTabs.liveJson')
              : previewProvenance?.language === language && previewProvenance.source === activeSource
                ? t('previewTabs.fromRun', { time: time(previewProvenance.at) })
                : t('previewTabs.notRun')}</span>
          </div>
          {previewTab === 'preview' ? (
            <CodePreviewPane raw={language === 'json' ? activeSource : ''} language={language}
              validation={parsedState.validation} parsed={activePreviewDesign} pdfBlobUrl={activePdfBlobUrl}
              isConverting={busy === 'running' || busy === 'converting'} convertError={error || null}
              onExport={exportPdf} isExporting={false} />
          ) : (
            <div className="lce-changes" data-testid="code-changes">
              {!activePreviewDesign ? <p className="lce-muted">{t('changes.unknown')}</p>
                : changeCount === 0 ? <p className="lce-muted">{t('changes.none')}</p> : <>
                  <ChangeCounts changes={changes} />
                  <ul className="lce-change-list">
                    {changes.addedIds.map(id => <li key={`a-${id}`}><b>+</b> <code>{id}</code></li>)}
                    {changes.changedIds.map(id => <li key={`c-${id}`}><b>~</b> <code>{id}</code></li>)}
                    {changes.removedIds.map(id => <li key={`r-${id}`}><b>−</b> <code>{id}</code></li>)}
                    {changes.pagesChanged && <li>{t('applyReview.pageChanges')}</li>}
                    {changes.settings.length > 0 && <li>{t('applyReview.settingsChanges')}: {changes.settings.join(', ')}</li>}
                  </ul>
                </>}
            </div>
          )}
        </div>
      </>}
    </div>

    <footer className="lce-status">
      <b>{t(languageLabelKey(language))}</b>
      <span>{t('statusbar.position', { line: cursor.line, column: cursor.column })}</span>
      <span>{t('editor.lineCount', { count: lineCount })}</span>
      <span className={`lce-draft-state is-${draftState}`}><i aria-hidden="true" />{t(`draftState.${draftState}`)}</span>
      <span className="lce-push">{templateRevision > baseTemplateRevision
        ? t('statusbar.baseStale', { base: baseTemplateRevision, current: templateRevision })
        : t('statusbar.base', { revision: baseTemplateRevision })}</span>
    </footer>
  </div>;

  // Regenerates an outdated C# source from the JSON design (the usual way to bring it up to date).
  async function convertFromJson(target: CodeLanguage) {
    setBusy('converting'); setError('');
    try {
      const result = await convertCodeDraft(requireTemplate(), 'json', target, latestDrafts.current.json);
      setDiagnosticsFor('json', result.diagnostics);
      setPendingConversion(result);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(null); }
  }
}
