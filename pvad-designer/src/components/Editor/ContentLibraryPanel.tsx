import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronDown, FiChevronRight, FiFilter, FiGrid, FiInfo, FiList, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import { CONTENT_CATEGORIES, CONTENT_LIBRARY, type ContentCategory, type ContentLibraryEntry } from '@/data/contentLibrary';
import type { PageSettings } from '@/types';
import type { AutoPlacement } from '@/utils/contentInsertion';
import { contentMeta, hasProperty, type ContentMeta, type ContentProperty } from '@/utils/contentMeta';
import ContentDetailCard, { type ContentGhost, type InsertOptions, type PlacementMode } from './ContentDetailCard';
import { ContentThumbnail } from './ContentThumbnail';
import { contentSummary } from './contentSummary';

export type { ContentGhost, InsertOptions } from './ContentDetailCard';

interface Props {
  documentMode: 'pdf' | 'word';
  /** One-based number of the page new content goes to. */
  currentPage: number;
  pageSettings: PageSettings;
  planPlacement: (size: { width: number; height: number }) => AutoPlacement;
  anchorLabel: (id: string) => string;
  onInsert: (entry: ContentLibraryEntry, options: InsertOptions) => void;
  onGhost: (ghost: ContentGhost | null) => void;
  onDragContent: (meta: ContentMeta | null) => void;
}

type Kind = 'all' | 'block' | 'pageKit';
type View = 'tiles' | 'list';
interface Prefs { view: View; expanded: ContentCategory[]; placement: PlacementMode }

const PREFS_KEY = 'pvad.content-panel.v1';
export const RECENT_CONTENT_KEY = 'pvad-designer-recent-content-v1';
const DEFAULT_PREFS: Prefs = { view: 'tiles', expanded: ['forms'], placement: 'auto' };
const PROPERTIES: readonly ContentProperty[] = ['dataFields', 'formFields', 'wordComplete'];

function readPrefs(): Prefs {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
    return {
      view: stored.view === 'list' ? 'list' : 'tiles',
      expanded: Array.isArray(stored.expanded) ? stored.expanded.filter(value => (CONTENT_CATEGORIES as readonly string[]).includes(value)) : DEFAULT_PREFS.expanded,
      placement: stored.placement === 'center' ? 'center' : 'auto',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_CONTENT_KEY) ?? '[]') as unknown;
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function Highlight({ text, needle }: { text: string; needle: string }) {
  if (!needle) return <>{text}</>;
  const index = text.toLocaleLowerCase().indexOf(needle);
  if (index < 0) return <>{text}</>;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + needle.length)}</mark>{text.slice(index + needle.length)}</>;
}

const ContentLibraryPanel: React.FC<Props> = ({
  documentMode, currentPage, pageSettings, planPlacement, anchorLabel, onInsert, onGhost, onDragContent,
}) => {
  const { t, i18n } = useTranslation('editor');
  const filterId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [categories, setCategories] = useState<Set<ContentCategory>>(new Set());
  const [properties, setProperties] = useState<Set<ContentProperty>>(new Set());
  const [filterOpen, setFilterOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const [recent, setRecent] = useState<string[]>(readRecent);
  const [detailId, setDetailId] = useState<string | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  const updatePrefs = (change: Partial<Prefs>) => setPrefs(current => {
    const next = { ...current, ...change };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });

  const metas = useMemo(
    () => CONTENT_LIBRARY.filter(entry => entry.supportedModes.includes(documentMode)).map(entry => contentMeta(entry, i18n.language)),
    [documentMode, i18n.language],
  );
  const activeProperties = useMemo(
    () => new Set([...properties].filter(property => property !== 'wordComplete' || documentMode === 'word')),
    [documentMode, properties],
  );

  const needle = query.trim().toLocaleLowerCase(i18n.language);
  const title = useCallback((entry: ContentLibraryEntry) => t(`contentLibrary.items.${entry.titleKey}.title`), [t]);
  const matchesQuery = useCallback((meta: ContentMeta) => {
    if (!needle) return true;
    const { entry } = meta;
    return [title(entry), t(`contentLibrary.items.${entry.descriptionKey}`), t(`contentLibrary.categories.${entry.category}`), ...entry.keywords, ...meta.dataFields]
      .join(' ').toLocaleLowerCase(i18n.language).includes(needle);
  }, [i18n.language, needle, t, title]);
  const matchesKind = (meta: ContentMeta) => kind === 'all' || meta.entry.kind === kind;
  const matchesCategory = (meta: ContentMeta) => categories.size === 0 || categories.has(meta.entry.category);
  const matchesProperties = (meta: ContentMeta) => [...activeProperties].every(property => hasProperty(meta, property));

  const searched = metas.filter(matchesQuery);
  const results = searched.filter(meta => matchesKind(meta) && matchesCategory(meta) && matchesProperties(meta));
  const filtersActive = categories.size > 0 || activeProperties.size > 0;
  const narrowed = filtersActive || kind !== 'all';
  const hiddenByFilters = needle && narrowed ? searched.length - results.length : 0;
  const categoryCount = (category: ContentCategory) => searched.filter(meta => matchesKind(meta) && matchesProperties(meta) && meta.entry.category === category).length;
  const propertyCount = (property: ContentProperty) => results.filter(meta => hasProperty(meta, property)).length;

  const groups = CONTENT_CATEGORIES
    .map(category => ({ category, items: results.filter(meta => meta.entry.category === category) }))
    .filter(group => group.items.length > 0);
  const autoExpand = Boolean(needle) || filtersActive;
  const recentMetas = !needle && !narrowed
    ? recent.map(id => metas.find(meta => meta.entry.id === id)).filter((meta): meta is ContentMeta => Boolean(meta)).slice(0, 3)
    : [];
  const detail = detailId ? metas.find(meta => meta.entry.id === detailId) ?? null : null;

  useEffect(() => { if (detailId && !detail) setDetailId(null); }, [detail, detailId]);

  useEffect(() => {
    if (!filterOpen) return undefined;
    const close = (event: PointerEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setFilterOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [filterOpen]);

  const openDetail = (meta: ContentMeta, opener: HTMLElement | null) => {
    openerRef.current = opener;
    setDetailId(meta.entry.id);
  };
  const closeDetail = () => {
    setDetailId(null);
    onGhost(null);
    openerRef.current?.focus();
  };
  const insert = (meta: ContentMeta, options: InsertOptions) => {
    onInsert(meta.entry, options);
    setRecent(readRecent());
    setDetailId(null);
    onGhost(null);
  };
  /** Direct insert from a tile: only when the automatic spot exists; otherwise show the choice. */
  const quickInsert = (meta: ContentMeta, opener: HTMLElement | null) => {
    if (meta.entry.configurable) { openDetail(meta, opener); return; }
    if (meta.entry.kind === 'block' && prefs.placement === 'auto' && !planPlacement(meta.size).fits) { openDetail(meta, opener); return; }
    insert(meta, { placement: meta.entry.kind === 'block' ? prefs.placement : 'auto' });
  };

  const resetFilters = () => { setCategories(new Set()); setProperties(new Set()); setKind('all'); };
  const toggle = <T,>(set: Set<T>, value: T) => { const next = new Set(set); if (next.has(value)) next.delete(value); else next.add(value); return next; };

  const moveFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const tiles = [...(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-content-open]'))];
    const index = tiles.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const meta = metas.find(item => item.entry.id === tiles[index].dataset.contentOpen);
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && meta) { event.preventDefault(); quickInsert(meta, tiles[index]); return; }
    const columns = prefs.view === 'tiles' ? 2 : 1;
    const rtl = i18n.dir() === 'rtl';
    const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, Home: -index, End: tiles.length - 1 - index }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    tiles[Math.min(tiles.length - 1, Math.max(0, index + step))]?.focus();
  };

  const tagText = (meta: ContentMeta) => meta.entry.kind === 'pageKit' ? t('contentLibrary.pages', { count: meta.pageCount }) : t('contentLibrary.kinds.block');
  const wordMarker = (meta: ContentMeta) => documentMode === 'word' && meta.word !== 'native'
    ? <span className="editor-content-word" title={t('contentLibrary.word.marker')} aria-label={t('contentLibrary.word.marker')}>≈</span>
    : null;

  const dragProps = (meta: ContentMeta) => ({
    draggable: true,
    onDragStart: (event: React.DragEvent) => {
      event.dataTransfer.setData('application/x-pvad-content-block', meta.entry.id);
      event.dataTransfer.effectAllowed = 'copy';
      onDragContent(meta);
    },
    onDragEnd: () => { onDragContent(null); setRecent(readRecent()); },
  });

  const renderItem = (meta: ContentMeta) => {
    const name = title(meta.entry);
    const summary = contentSummary(meta, t);
    const active = detailId === meta.entry.id;
    const actions = (
      <span className="editor-content-actions">
        <button type="button" tabIndex={-1} onClick={event => openDetail(meta, event.currentTarget.closest('[role="listitem"]')?.querySelector('[data-content-open]') ?? null)}
          aria-label={`${t('contentLibrary.details')}: ${name}`} title={t('contentLibrary.details')}><FiInfo /></button>
        <button type="button" tabIndex={-1} className="is-primary" onClick={event => quickInsert(meta, event.currentTarget)}
          aria-label={`${t('contentLibrary.insert')}: ${name}`} title={t('contentLibrary.insert')}><FiPlus /></button>
      </span>
    );
    if (prefs.view === 'list') {
      return (
        <div key={meta.entry.id} role="listitem" className={`editor-content-row ${active ? 'is-active' : ''}`} {...dragProps(meta)}>
          <button type="button" className="editor-content-open" data-content-open={meta.entry.id} aria-haspopup="dialog" aria-expanded={active}
            onClick={event => openDetail(meta, event.currentTarget)}>
            <span className="editor-content-row-thumb"><ContentThumbnail meta={meta} /></span>
            <span className="editor-content-copy"><strong><Highlight text={name} needle={needle} /></strong><small>{summary}</small></span>
            <span className={`editor-content-kind ${meta.entry.kind === 'pageKit' ? 'is-page' : ''}`}>{tagText(meta)}</span>
            {wordMarker(meta)}
          </button>
          {actions}
        </div>
      );
    }
    return (
      <div key={meta.entry.id} role="listitem" className={`editor-content-tile ${active ? 'is-active' : ''}`} {...dragProps(meta)}>
        <button type="button" className="editor-content-open" data-content-open={meta.entry.id} aria-haspopup="dialog" aria-expanded={active}
          onClick={event => openDetail(meta, event.currentTarget)}>
          <span className="editor-content-tile-thumb">
            <ContentThumbnail meta={meta} />
            <span className={`editor-content-kind ${meta.entry.kind === 'pageKit' ? 'is-page' : ''}`}>{tagText(meta)}</span>
            {wordMarker(meta)}
          </span>
          <strong><Highlight text={name} needle={needle} /></strong>
          <small>{summary}</small>
        </button>
        {actions}
      </div>
    );
  };

  const chips = [
    ...[...categories].map(category => ({ key: `c:${category}`, label: t(`contentLibrary.categories.${category}`), remove: () => setCategories(current => toggle(current, category)) })),
    ...[...activeProperties].map(property => ({ key: `p:${property}`, label: t(`contentLibrary.properties.${property}`), remove: () => setProperties(current => toggle(current, property)) })),
  ];

  return (
    <div className="editor-content-library editor-content-panel" ref={rootRef} data-view={prefs.view}>
      <div className="editor-content-head">
      <div className="editor-content-toolbar">
        <label className="editor-library-search editor-content-search">
          <FiSearch aria-hidden="true" />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('contentLibrary.search')} aria-label={t('contentLibrary.search')}
            onKeyDown={event => { if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery(''); } }} />
          {query
            ? <button type="button" onClick={() => setQuery('')} aria-label={t('contentLibrary.clearSearch')} title={t('contentLibrary.clearSearch')}><FiX /></button>
            : <span className="editor-content-total" aria-hidden="true">{metas.length}</span>}
        </label>
        <div className="editor-content-view" role="group" aria-label={t('contentLibrary.view.label')}>
          <button type="button" aria-pressed={prefs.view === 'tiles'} onClick={() => updatePrefs({ view: 'tiles' })} aria-label={t('contentLibrary.view.tiles')} title={t('contentLibrary.view.tiles')}><FiGrid /></button>
          <button type="button" aria-pressed={prefs.view === 'list'} onClick={() => updatePrefs({ view: 'list' })} aria-label={t('contentLibrary.view.list')} title={t('contentLibrary.view.list')}><FiList /></button>
        </div>
      </div>
      <div className="editor-content-toolbar">
        <div className="editor-content-segment" role="radiogroup" aria-label={t('contentLibrary.kindFilter.label')}>
          {(['all', 'block', 'pageKit'] as const).map(value => (
            <button key={value} type="button" role="radio" aria-checked={kind === value} className={kind === value ? 'is-active' : ''} onClick={() => setKind(value)}>
              {t(`contentLibrary.kindFilter.${value}`)}
            </button>
          ))}
        </div>
        <div className="editor-content-filter" ref={filterRef}>
          <button type="button" className={`editor-content-filter-button ${filtersActive ? 'is-active' : ''}`} aria-expanded={filterOpen} aria-controls={filterId}
            aria-label={filtersActive ? t('contentLibrary.filter.activeLabel', { count: chips.length }) : t('contentLibrary.filter.open')}
            title={t('contentLibrary.filter.open')} onClick={() => setFilterOpen(open => !open)}>
            <FiFilter aria-hidden="true" />
            {filtersActive && <span className="editor-content-filter-badge" aria-hidden="true">{chips.length}</span>}
          </button>
          {filterOpen && (
            <div id={filterId} className="editor-content-filter-popover" role="group" aria-label={t('contentLibrary.filter.open')}
              onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setFilterOpen(false); } }}>
              <fieldset>
                <legend>{t('contentLibrary.filter.category')}</legend>
                {CONTENT_CATEGORIES.map(category => (
                  <label key={category}>
                    <input type="checkbox" checked={categories.has(category)} onChange={() => setCategories(current => toggle(current, category))} />
                    <span>{t(`contentLibrary.categories.${category}`)}</span><small>{categoryCount(category)}</small>
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>{t('contentLibrary.filter.properties')}</legend>
                {PROPERTIES.filter(property => property !== 'wordComplete' || documentMode === 'word').map(property => (
                  <label key={property}>
                    <input type="checkbox" checked={activeProperties.has(property)} onChange={() => setProperties(current => toggle(current, property))} />
                    <span>{t(`contentLibrary.properties.${property}`)}</span><small>{propertyCount(property)}</small>
                  </label>
                ))}
              </fieldset>
              <div className="editor-content-filter-footer">
                <button type="button" className="editor-content-link" onClick={() => { setCategories(new Set()); setProperties(new Set()); }}>{t('contentLibrary.filter.reset')}</button>
                <button type="button" className="modal-confirm-btn" onClick={() => setFilterOpen(false)}>{t('contentLibrary.filter.show', { count: results.length })}</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {(chips.length > 0 || needle) && (
        <div className="editor-content-active">
          {chips.map(chip => (
            <button key={chip.key} type="button" className="editor-content-chip" onClick={chip.remove} aria-label={t('contentLibrary.removeFilter', { name: chip.label })}>
              {chip.label}<FiX aria-hidden="true" />
            </button>
          ))}
          {chips.length > 0 && <button type="button" className="editor-content-link" onClick={resetFilters}>{t('contentLibrary.resetAll')}</button>}
          <p className="editor-content-count" role="status">{t('contentLibrary.results', { count: results.length })}</p>
        </div>
      )}
      </div>

      <div className="editor-content-scroll" onKeyDown={moveFocus}>
        {recentMetas.length > 0 && (
          <section className="editor-content-group" aria-label={t('contentLibrary.recent')}>
            <h3 className="editor-content-group-title is-static">{t('contentLibrary.recent')}<small>{recentMetas.length}</small></h3>
            <div className="editor-content-recent" role="list">
              {recentMetas.map(meta => (
                <div key={meta.entry.id} role="listitem" {...dragProps(meta)}>
                  <button type="button" className="editor-content-open" data-content-open={meta.entry.id} aria-haspopup="dialog"
                    aria-label={title(meta.entry)} title={title(meta.entry)} onClick={event => openDetail(meta, event.currentTarget)}>
                    <ContentThumbnail meta={meta} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
        {groups.map(group => {
          const open = autoExpand || prefs.expanded.includes(group.category);
          const label = t(`contentLibrary.categories.${group.category}`);
          return (
            <section key={group.category} className="editor-content-group" data-category={group.category}>
              <h3 className="editor-content-group-title">
                <button type="button" aria-expanded={open} disabled={autoExpand} onClick={() => updatePrefs({
                  expanded: open ? prefs.expanded.filter(value => value !== group.category) : [...prefs.expanded, group.category],
                })}>
                  {open ? <FiChevronDown aria-hidden="true" /> : <FiChevronRight aria-hidden="true" className="editor-flip-rtl" />}
                  {label}<small>{group.items.length}</small>
                </button>
              </h3>
              {open && <div className={prefs.view === 'tiles' ? 'editor-content-grid' : 'editor-content-list'} role="list" aria-label={label}>
                {group.items.map(renderItem)}
              </div>}
            </section>
          );
        })}
        {results.length === 0 && (
          <div className="editor-library-empty editor-content-empty">
            <p>{t('contentLibrary.empty')}</p>
            {narrowed && <button type="button" className="editor-content-link" onClick={resetFilters}>{t('contentLibrary.removeAllFilters')}</button>}
          </div>
        )}
        {hiddenByFilters > 0 && results.length > 0 && (
          <div className="editor-content-hidden-hint">
            <p>{t('contentLibrary.hiddenByFilters', { count: hiddenByFilters })}</p>
            <button type="button" className="editor-content-link" onClick={resetFilters}>{t('contentLibrary.removeAllFilters')}</button>
          </div>
        )}
      </div>
      <p className="editor-content-hint">{t('contentLibrary.dragHint')}</p>

      {detail && (
        <ContentDetailCard
          key={detail.entry.id}
          meta={detail}
          documentMode={documentMode}
          currentPage={currentPage}
          pageSettings={pageSettings}
          anchor={rootRef.current}
          placementMode={prefs.placement}
          onPlacementModeChange={placement => updatePrefs({ placement })}
          planPlacement={planPlacement}
          anchorLabel={anchorLabel}
          onGhost={onGhost}
          onInsert={options => insert(detail, options)}
          onClose={closeDetail}
        />
      )}
    </div>
  );
};

export default ContentLibraryPanel;
