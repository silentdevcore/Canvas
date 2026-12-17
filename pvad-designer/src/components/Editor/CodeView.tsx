import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronDown, FiChevronRight, FiChevronsLeft, FiCopy, FiDownload, FiExternalLink, FiList, FiLock, FiMinusSquare, FiPlusSquare, FiSearch } from 'react-icons/fi';
import { foldRegions, regionAt, type FoldRegion } from '@/utils/codeFolding';
import type { Page, PageSettings, SimpleElement } from '@/types';
import type { Template } from '@/store';
import { useEditorStore } from '@/store';
import { documentOutputLanguage } from '@/utils/documentLanguage';
import { generateJSONExport } from '@/services/CodeGenerator';
import { convertCodeDraft, type CodeLanguage, type SourceMapEntry } from '@/services/codeWorkspaceApi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { notify } from '@/notifications/toast';
import { WorkspaceRail } from './WorkspaceRail';
import { ZoomControls } from './ZoomControls';

type Tab = 'json' | 'csharp';
type CSharpVariant = Extract<CodeLanguage, 'csharpPdf' | 'csharpModel' | 'csharpBase64'>;
interface Range { start: number; end: number }

const CSHARP_VARIANTS: CSharpVariant[] = ['csharpPdf', 'csharpModel', 'csharpBase64'];
const CSHARP_KEYWORDS = new Set(['var', 'new', 'return', 'using', 'public', 'private', 'static', 'class', 'string', 'int', 'double', 'bool',
  'true', 'false', 'null', 'if', 'else', 'foreach', 'in', 'for', 'await', 'async', 'namespace', 'void', 'readonly', 'const']);

/** Lightweight read-only highlighting; the code is generated, so a full parser is not needed. */
function highlight(line: string, tab: Tab): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = tab === 'json'
    ? /("(?:\\.|[^"\\])*")(\s*:)?|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|\b(true|false|null)\b/g
    : /(\/\/.*$)|("(?:\\.|[^"\\])*")|(\b\d+(?:\.\d+)?\b)|\b([A-Za-z_]\w*)\b/g;
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(line.slice(last, index));
    let className: string | null = null;
    if (tab === 'json') className = match[1] ? (match[2] ? 'tok-key' : 'tok-string') : match[3] ? 'tok-number' : 'tok-literal';
    else if (match[1]) className = 'tok-comment';
    else if (match[2]) className = 'tok-string';
    else if (match[3]) className = 'tok-number';
    else if (match[4] && CSHARP_KEYWORDS.has(match[4])) className = 'tok-keyword';
    parts.push(className ? <span key={index} className={className}>{match[0]}</span> : match[0]);
    last = index + match[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

/** Element ranges in the pretty-printed JSON: from the element's "{" to its closing "}". */
function jsonRanges(lines: string[], ids: string[]): Map<string, Range> {
  const ranges = new Map<string, Range>();
  for (const id of ids) {
    const token = `"id": ${JSON.stringify(id)}`;
    const idLine = lines.findIndex(line => line.trim().startsWith(token));
    if (idLine < 1) continue;
    const open = idLine - 1;
    const indent = lines[open].length - lines[open].trimStart().length;
    let end = idLine;
    for (let index = idLine + 1; index < lines.length; index++) {
      const line = lines[index];
      if (line.length - line.trimStart().length === indent && line.trimStart().startsWith('}')) { end = index; break; }
    }
    ranges.set(id, { start: open + 1, end: end + 1 });
  }
  return ranges;
}

/**
 * Read-only code of the current design as JSON or C#. Editing stays in the separate
 * "PDF with Code" workspace, which callers open explicitly.
 */
const CODE_ZOOM = { min: 0.6, max: 2, step: 0.1 };
const clampZoom = (value: number) => Math.min(CODE_ZOOM.max, Math.max(CODE_ZOOM.min, Math.round(value * 10) / 10));

export function CodeView({ template, pages, sharedElements, pageSettings, workspace, selectedElementId, onEdit, onSelectElement }: {
  template: Template; pages: Page[]; sharedElements: SimpleElement[]; pageSettings: PageSettings;
  workspace: { toolbarStart: React.ReactNode; toolbarActions: React.ReactNode };
  selectedElementId: string | null;
  /** Opens the editable code workspace; omitted when the account may not edit code. */
  onEdit?: () => void;
  /** Selects the element in the design as well, so the choice survives switching views. */
  onSelectElement?: (elementId: string) => void;
}) {
  const { t, i18n } = useTranslation('editor');
  const { user } = useDesignerAuth();
  const currentPreviewLanguage = useEditorStore(state => state.currentPreviewLanguage);
  const preferenceKey = user?.id ? `pvad.code-view.v1:${encodeURIComponent(user.id)}:${encodeURIComponent(user.activeOrganizationId ?? '')}` : null;
  const [preferences, setPreferences] = useState<{ outline: boolean; tab: Tab; variant: CSharpVariant; zoom: number }>(() => {
    const fallback = { outline: true, tab: 'json' as Tab, variant: 'csharpPdf' as CSharpVariant, zoom: 1 };
    if (!preferenceKey) return fallback;
    try {
      const stored = JSON.parse(localStorage.getItem(preferenceKey) ?? '{}');
      return {
        outline: typeof stored.outline === 'boolean' ? stored.outline : fallback.outline,
        tab: stored.tab === 'csharp' ? 'csharp' : 'json',
        variant: CSHARP_VARIANTS.includes(stored.variant) ? stored.variant : fallback.variant,
        zoom: typeof stored.zoom === 'number' && Number.isFinite(stored.zoom) ? clampZoom(stored.zoom) : fallback.zoom,
      };
    } catch { return fallback; }
  });
  const update = (patch: Partial<typeof preferences>) => setPreferences(previous => {
    const next = { ...previous, ...patch };
    if (preferenceKey) try { localStorage.setItem(preferenceKey, JSON.stringify(next)); } catch { /* Session-only preference. */ }
    return next;
  });
  const { outline, tab, variant, zoom } = preferences;
  const setZoom: React.Dispatch<React.SetStateAction<number>> = value =>
    update({ zoom: clampZoom(typeof value === 'function' ? value(zoom) : value) });

  const targetLanguage = documentOutputLanguage(pageSettings, currentPreviewLanguage, navigator.language.split('-')[0]);
  const json = useMemo(() => generateJSONExport(template, pages, sharedElements, pageSettings, targetLanguage),
    [template, pages, sharedElements, pageSettings, targetLanguage]);
  const templateId = template.persistence?.id;

  // C# is generated by the server from the same JSON; results are reused while the design is unchanged.
  const [csharp, setCsharp] = useState<{ key: string; code: string; map: SourceMapEntry[] } | null>(null);
  const [csharpState, setCsharpState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [csharpError, setCsharpError] = useState('');
  const [retry, setRetry] = useState(0);
  const csharpKey = `${variant}:${json}`;
  useEffect(() => {
    if (tab !== 'csharp' || !templateId || csharp?.key === csharpKey) return;
    let cancelled = false;
    setCsharpState('loading');
    const timer = setTimeout(() => {
      convertCodeDraft(templateId, 'json', variant, json)
        .then(result => { if (!cancelled) { setCsharp({ key: csharpKey, code: result.generatedSource, map: result.sourceMap ?? [] }); setCsharpState('idle'); } })
        .catch(error => { if (!cancelled) { setCsharpError(error instanceof Error ? error.message : String(error)); setCsharpState('error'); } });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [tab, templateId, csharpKey, json, variant, csharp?.key, retry]);

  const code = tab === 'json' ? json : csharp?.key === csharpKey ? csharp.code : '';
  const lines = useMemo(() => code.split('\n'), [code]);
  const elementIds = useMemo(() => [...pages.flatMap(page => page.elements), ...sharedElements].map(element => element.id), [pages, sharedElements]);
  const ranges = useMemo(() => {
    if (tab === 'json') return jsonRanges(lines, elementIds);
    const map = new Map<string, Range>();
    for (const entry of csharp?.key === csharpKey ? csharp.map : []) {
      if (entry.language === variant && !map.has(entry.elementId)) map.set(entry.elementId, { start: entry.startLine, end: entry.endLine });
    }
    return map;
  }, [tab, lines, elementIds, csharp, csharpKey, variant]);

  const [search, setSearch] = useState('');
  const [matchIndex, setMatchIndex] = useState(0);
  const matches = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query ? lines.flatMap((line, index) => line.toLocaleLowerCase().includes(query) ? [index + 1] : []) : [];
  }, [lines, search]);
  const [focusLine, setFocusLine] = useState<number | null>(null);
  const codeRef = useRef<HTMLDivElement>(null);

  // Folding: collapsed blocks are remembered per design and language for this browser session,
  // by a key that survives edits elsewhere in the code (see foldRegions).
  const regions = useMemo(() => code ? foldRegions(lines, tab) : [], [code, lines, tab]);
  const regionByStart = useMemo(() => new Map(regions.map(region => [region.start, region])), [regions]);
  const foldStorageKey = `pvad.code-folds.v1:${templateId ?? 'draft'}`;
  const [foldedKeys, setFoldedKeys] = useState<Record<Tab, string[]>>(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem(foldStorageKey) ?? '{}');
      return { json: Array.isArray(stored.json) ? stored.json : [], csharp: Array.isArray(stored.csharp) ? stored.csharp : [] };
    } catch { return { json: [], csharp: [] }; }
  });
  const folded = useMemo(() => new Set(foldedKeys[tab]), [foldedKeys, tab]);
  const setFolded = (change: (keys: Set<string>) => Set<string>) => setFoldedKeys(previous => {
    const next = { ...previous, [tab]: [...change(new Set(previous[tab]))] };
    try { sessionStorage.setItem(foldStorageKey, JSON.stringify(next)); } catch { /* Folding stays in memory only. */ }
    return next;
  });
  const toggleFold = (region: FoldRegion) => setFolded(keys => {
    if (keys.has(region.key)) keys.delete(region.key); else keys.add(region.key);
    return keys;
  });
  const foldFromDepth = (depth: number) => setFolded(() => new Set(regions.filter(region => region.depth >= depth).map(region => region.key)));
  const maxDepth = regions.reduce((max, region) => Math.max(max, region.depth), 0);
  const collapsedCount = regions.filter(region => folded.has(region.key)).length;
  const [activeFold, setActiveFold] = useState<number | null>(null);

  // Scrolling waits for the render that opens any collapsed block around the target line.
  const [pendingLine, setPendingLine] = useState<number | null>(null);
  const scrollToLine = (line: number, expandOwn = false) => {
    setFocusLine(line);
    const hiding = regions.filter(region => folded.has(region.key) && (expandOwn ? region.start <= line : region.start < line) && line <= region.end);
    if (hiding.length) setFolded(keys => { hiding.forEach(region => keys.delete(region.key)); return keys; });
    setPendingLine(line);
  };
  useLayoutEffect(() => {
    if (pendingLine === null) return;
    const row = codeRef.current?.querySelector<HTMLElement>(`[data-line="${pendingLine}"]`);
    if (row && codeRef.current) codeRef.current.scrollTop = Math.max(0, row.offsetTop - codeRef.current.clientHeight / 3);
    setPendingLine(null);
  }, [pendingLine, foldedKeys]);

  // The highlighted block follows the design selection and, immediately, clicks in the outline.
  const [highlightId, setHighlightId] = useState(selectedElementId);
  useEffect(() => { setHighlightId(selectedElementId); }, [selectedElementId]);
  const selectedRange = highlightId ? ranges.get(highlightId) : undefined;

  // ⌘/Ctrl + wheel (and trackpad pinch, which arrives as such) zooms the code, not the page.
  const setZoomRef = useRef(setZoom);
  setZoomRef.current = setZoom;
  const hasCode = Boolean(code);
  useEffect(() => {
    const node = codeRef.current;
    if (!node) return undefined;
    let pending = 0;
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      pending += event.deltaY;
      if (Math.abs(pending) < 40) return;
      const direction = pending > 0 ? -1 : 1;
      pending = 0;
      setZoomRef.current(current => current + direction * CODE_ZOOM.step);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [hasCode, tab]);
  // Show the element selected in the design when the code (or the selection) changes.
  useEffect(() => { if (selectedRange) scrollToLine(selectedRange.start, true); }, [selectedRange?.start, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  /** ⌘/Ctrl+Alt+[ collapses and ⌘/Ctrl+Alt+] expands the block around the focused line, as in VS Code. */
  const foldShortcut = (event: React.KeyboardEvent) => {
    // ⌘/Ctrl + plus, minus and 0 zoom the code instead of the browser while the code has focus.
    if ((event.metaKey || event.ctrlKey) && !event.altKey && ['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault();
      setZoom(event.key === '0' ? 1 : current => current + (event.key === '-' ? -CODE_ZOOM.step : CODE_ZOOM.step));
      return;
    }
    if (!(event.metaKey || event.ctrlKey) || !event.altKey || (event.code !== 'BracketLeft' && event.code !== 'BracketRight')) return;
    event.preventDefault();
    const line = focusLine ?? regions[0]?.start;
    if (line === undefined) return;
    if (event.code === 'BracketLeft') {
      const target = regionAt(regions.filter(region => !folded.has(region.key)), line);
      if (target) { setFolded(keys => keys.add(target.key)); setFocusLine(target.start); setActiveFold(target.start); }
    } else {
      const target = regionAt(regions.filter(region => folded.has(region.key)), line);
      if (target) setFolded(keys => { keys.delete(target.key); return keys; });
    }
  };
  /** Arrow keys move between the fold buttons, which share one tab stop. */
  const moveFoldFocus = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = [...(codeRef.current?.querySelectorAll<HTMLButtonElement>('[data-fold-start]') ?? [])];
    const next = buttons[buttons.indexOf(event.currentTarget) + (event.key === 'ArrowDown' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const nameOf = (element: SimpleElement) => element.name || element.type;
  const selectedElement = highlightId ? [...pages.flatMap(page => page.elements), ...sharedElements].find(element => element.id === highlightId) : undefined;
  const fileName = `${(template.name || 'design').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-')}.${tab === 'json' ? 'json' : 'cs'}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); notify.success(t('codeView.copied')); }
    catch { notify.error(t('codeView.copyFailed')); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: tab === 'json' ? 'application/json' : 'text/plain' }));
    const link = document.createElement('a'); link.href = url; link.download = fileName; link.click();
    URL.revokeObjectURL(url);
  };
  const bytes = new Blob([code]).size;
  const size = bytes < 1024 ? `${bytes} B` : `${new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(bytes / 1024)} KB`;

  const outlineRow = (element: SimpleElement) => {
    const range = ranges.get(element.id);
    return <li key={element.id}>
      <button type="button" disabled={!range} aria-current={element.id === highlightId ? 'true' : undefined}
        onClick={() => {
          if (!range) return;
          setHighlightId(element.id);
          onSelectElement?.(element.id);
          scrollToLine(range.start, true);
        }}>
        <span>{nameOf(element)}</span>{range && <span className="editor-code-outline-line">{t('codeView.lineShort', { line: range.start })}</span>}
      </button>
    </li>;
  };

  return <div className="editor-shell editor-shell--pdf-workspace editor-code-workspace">
    <header className="editor-topbar">
      <div className="editor-brand">{workspace.toolbarStart}</div>
      <div className="editor-topbar-actions">
        {workspace.toolbarActions}
        {onEdit && <button type="button" className="editor-preview-viewer editor-code-edit" onClick={onEdit}>
          <FiExternalLink aria-hidden="true" /><span className="editor-toolbar-label">{t('codeView.editInCodeWorkspace')}</span>
        </button>}
      </div>
    </header>

    <div className="editor-preview-body">
      <aside className="editor-preview-side editor-code-outline" aria-label={t('codeView.outline')}>
        <WorkspaceRail side="left" label={t('codeView.panels')} items={[{ id: 'outline', label: t('codeView.outline'), icon: FiList,
          pressed: outline, onClick: () => update({ outline: !outline }) }]} />
        <div className="editor-panel-body" hidden={!outline}>
          <div className="editor-panel-heading">
            <FiList aria-hidden="true" /><span>{t('codeView.outline')}</span>
            <button type="button" className="editor-panel-collapse" aria-label={t('workspacePanels.collapse')} title={t('workspacePanels.collapse')}
              onClick={() => update({ outline: false })}><FiChevronsLeft aria-hidden="true" /></button>
          </div>
          <ol className="editor-code-outline-list">
            {sharedElements.length > 0 && <li><span className="editor-code-outline-page">{t('layers.allPagesHeaderFooter')}</span>
              <ol>{sharedElements.map(outlineRow)}</ol></li>}
            {pages.map((page, index) => <li key={page.id}>
              <span className="editor-code-outline-page">{t('layers.pageHeading', { number: index + 1 })}</span>
              <ol>{page.elements.map(outlineRow)}</ol>
            </li>)}
          </ol>
        </div>
      </aside>

      <section className="editor-code-panel" aria-label={t('codeView.title')}>
        <div className="editor-code-toolbar">
          <div className="editor-code-tabs" role="tablist" aria-label={t('codeView.language')}>
            {(['json', 'csharp'] as const).map(value => <button key={value} type="button" role="tab" aria-selected={tab === value}
              onClick={() => update({ tab: value })}>{value === 'json' ? 'JSON' : 'C#'}</button>)}
          </div>
          {tab === 'csharp' && <label className="editor-code-variant">
            <span className="editor-sr-only">{t('codeView.variant')}</span>
            <select value={variant} onChange={event => update({ variant: event.target.value as CSharpVariant })} aria-label={t('codeView.variant')}>
              {CSHARP_VARIANTS.map(value => <option key={value} value={value}>{t(`codeView.variants.${value}`)}</option>)}
            </select>
          </label>}
          <span className="editor-code-readonly"><FiLock aria-hidden="true" />{t('codeView.readOnly')}</span>
          {code && regions.length > 0 && <div className="editor-code-fold-tools" role="group" aria-label={t('codeView.fold.label')}>
            <button type="button" className="editor-code-icon" onClick={() => foldFromDepth(1)}
              aria-label={t('codeView.fold.collapseAll')} title={t('codeView.fold.collapseAll')}><FiMinusSquare aria-hidden="true" /></button>
            <button type="button" className="editor-code-icon" onClick={() => setFolded(() => new Set())} disabled={collapsedCount === 0}
              aria-label={t('codeView.fold.expandAll')} title={t('codeView.fold.expandAll')}><FiPlusSquare aria-hidden="true" /></button>
            {maxDepth >= 1 && <select value="" aria-label={t('codeView.fold.level')} title={t('codeView.fold.level')}
              onChange={event => { if (event.target.value) foldFromDepth(Number(event.target.value)); }}>
              <option value="" disabled>{t('codeView.fold.level')}</option>
              {Array.from({ length: Math.min(5, maxDepth) }, (_, index) => index + 1).map(level => (
                <option key={level} value={level}>{t('codeView.fold.levelOption', { level })}</option>
              ))}
            </select>}
          </div>}
          <span className="editor-code-spacer" />
          <label className="editor-code-search">
            <FiSearch aria-hidden="true" />
            <input type="search" value={search} placeholder={t('codeView.search')} aria-label={t('codeView.search')}
              onChange={event => { setSearch(event.target.value); setMatchIndex(0); }}
              onKeyDown={event => {
                event.stopPropagation();
                if (event.key === 'Enter' && matches.length) {
                  const next = (matchIndex + (event.shiftKey ? matches.length - 1 : 1)) % matches.length;
                  setMatchIndex(next); scrollToLine(matches[next]);
                }
              }} />
            {search.trim() && <span aria-live="polite">{matches.length ? `${matchIndex + 1}/${matches.length}` : t('codeView.noMatches')}</span>}
          </label>
          <button type="button" className="editor-code-action" disabled={!code} onClick={() => void copy()}><FiCopy aria-hidden="true" />{t('codeView.copy')}</button>
          <button type="button" className="editor-code-action" disabled={!code} onClick={download}><FiDownload aria-hidden="true" />{t('codeView.download', { extension: tab === 'json' ? '.json' : '.cs' })}</button>
        </div>
        {tab === 'csharp' && !templateId ? <p className="editor-code-message">{t('codeView.saveFirst')}</p>
          : tab === 'csharp' && csharpState === 'error' && !code ? <p className="editor-code-message is-error" role="alert">
            {t('codeView.csharpFailed')} {csharpError} <button type="button" onClick={() => { setCsharp(null); setRetry(value => value + 1); }}>{t('codeView.retry')}</button></p>
          : !code ? <p className="editor-code-message" role="status">{t('codeView.generating')}</p>
          : <div ref={codeRef} className="editor-code-lines" tabIndex={0} role="region" aria-label={t('codeView.codeRegion', { language: tab === 'json' ? 'JSON' : 'C#' })}
            style={{ '--code-zoom': zoom } as React.CSSProperties} onKeyDown={foldShortcut}>
            <pre>{(() => {
              const rows: React.ReactNode[] = [];
              const firstFold = activeFold !== null && regionByStart.has(activeFold) ? activeFold : regions[0]?.start;
              let skipUntil = 0;
              lines.forEach((line, index) => {
                const number = index + 1;
                if (number <= skipUntil) return;
                const region = regionByStart.get(number);
                const isFolded = Boolean(region && folded.has(region.key));
                const last = isFolded && region ? region.end : number;
                if (isFolded && region) skipUntil = region.end;
                const selected = selectedRange && number <= selectedRange.end && last >= selectedRange.start;
                const match = isFolded ? matches.some(value => value >= number && value <= last) : matches.includes(number);
                const label = region ? t(isFolded ? 'codeView.fold.expandLines' : 'codeView.fold.collapseLines', { start: region.start, end: region.end }) : '';
                rows.push(<div key={number} data-line={number} onClick={() => setFocusLine(number)}
                  className={`editor-code-line${selected ? ' is-selected' : ''}${number === focusLine ? ' is-focus' : ''}${match ? ' is-match' : ''}${isFolded ? ' is-folded' : ''}`}>
                  <span className="editor-code-number" aria-hidden="true">{number}</span>
                  <span className="editor-code-fold">{region && <button type="button" data-fold-start={region.start} tabIndex={region.start === firstFold ? 0 : -1}
                    aria-expanded={!isFolded} aria-label={label} title={label}
                    onFocus={() => { setActiveFold(region.start); setFocusLine(region.start); }}
                    onKeyDown={moveFoldFocus}
                    onClick={event => { event.stopPropagation(); setActiveFold(region.start); toggleFold(region); }}>
                    {isFolded ? <FiChevronRight aria-hidden="true" /> : <FiChevronDown aria-hidden="true" />}
                  </button>}</span>
                  <code>{highlight(line, tab)}{isFolded && region && <>
                    <button type="button" className="editor-code-folded" tabIndex={-1} aria-label={label}
                      onClick={event => { event.stopPropagation(); toggleFold(region); }}>
                      {region.preview && <span className="editor-code-folded-preview">{region.preview}</span>}
                      <span aria-hidden="true">…</span>
                      <span className="editor-code-folded-count">{t('codeView.fold.hiddenLines', { count: region.end - region.start })}</span>
                    </button>{highlight(region.closing, tab)}</>}</code>
                </div>);
              });
              return rows;
            })()}</pre>
          </div>}
      </section>
    </div>

    <footer className="editor-code-statusbar">
      <span>{tab === 'json' ? 'JSON' : `C# · ${t(`codeView.variants.${variant}`)}`}</span>
      <span aria-hidden="true">·</span><span>{t('codeView.lineCount', { count: code ? lines.length : 0 })}</span>
      <span aria-hidden="true">·</span><span>{size}</span>
      {collapsedCount > 0 && <><span aria-hidden="true">·</span><span>{t('codeView.fold.collapsedCount', { count: collapsedCount })}</span></>}
      {selectedElement && selectedRange && <><span aria-hidden="true">·</span>
        <span>{t('codeView.selected', { name: nameOf(selectedElement), start: selectedRange.start, end: selectedRange.end })}</span></>}
      <span className="editor-code-spacer" />
      <ZoomControls zoomLevel={zoom} setZoomLevel={setZoom} min={CODE_ZOOM.min} max={CODE_ZOOM.max} step={CODE_ZOOM.step}
        onReset={() => setZoom(1)} labels={{ zoomIn: t('codeView.zoomIn'), zoomOut: t('codeView.zoomOut'), reset: t('codeView.zoomReset') }} />
      <span className="editor-code-sync"><span aria-hidden="true" />{t('codeView.followsDesign')}</span>
    </footer>
  </div>;
}
