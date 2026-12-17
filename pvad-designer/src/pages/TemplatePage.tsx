import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiFilter, FiInbox, FiPlus, FiSearch, FiStar, FiUpload, FiX } from 'react-icons/fi';
import { TEMPLATES, type TemplateDefinition } from '@/data/templates';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import {
  activeFilterCount,
  EMPTY_FILTER,
  parseProfiles,
  filterCatalog,
  groupOf,
  sortCatalog,
  TEMPLATE_GROUPS,
  templateFacts,
  type CatalogEntry,
  type CatalogFilter,
  type TemplateExportProfile,
  type TemplateFormat,
  type TemplateGroupId,
  type TemplateSort,
} from '@/features/templates/catalog';
import { useTemplateFavorites } from '@/features/templates/useTemplateFavorites';
import { useSavedTemplates, type SavedTemplateAction } from '@/features/templates/useSavedTemplates';
import type { DesignerTemplateSummary } from '@/services/designerTemplateApi';
import TemplateCatalogCard from '@/components/Templates/TemplateCatalogCard';
import TemplateFilters from '@/components/Templates/TemplateFilters';
import TemplateDetailDialog from '@/components/Templates/TemplateDetailDialog';
import TemplateMiniPreview from '@/components/Gallery/TemplateMiniPreview';
import { RecentTemplates, RenameDialog, SavedTemplateList } from '@/components/Templates/SavedTemplates';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';

type View = 'overview' | 'mine' | 'catalog' | 'favorites';
const VIEWS: View[] = ['overview', 'mine', 'catalog', 'favorites'];
const RECENT_LIMIT = 3;
const FORMAT_ORDER: TemplateFormat[] = ['portrait', 'landscape', 'square', 'widescreen'];
const GROUP_IDS = new Set<string>(TEMPLATE_GROUPS.map(group => group.id));

interface Notice { ok: boolean; text: string }

const MobileFilterSheet: React.FC<{
  count: number;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ count, onClose, children }) => {
  const { t } = useTranslation('gallery');
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(ref, onClose);
  return (
    <div className="tv-dialog-root tv-sheet-root">
      <div className="tv-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="tv-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="tv-sheet-head">
          <h2 id={titleId}>{t('filters.title')}</h2>
          <button type="button" className="tv-icon-btn" onClick={onClose} aria-label={t('filters.close')}><FiX aria-hidden="true" /></button>
        </div>
        <div className="tv-sheet-body">{children}</div>
        <button type="button" className="tv-btn tv-btn--primary tv-btn--lg" data-autofocus onClick={onClose}>
          {t('filters.apply', { count })}
        </button>
      </div>
    </div>
  );
};

const TemplatePage: React.FC = () => {
  const { t, i18n } = useTranslation(['gallery', 'templates']);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loadTemplate, loadBlank } = useTemplateLoader();
  const { favorites, toggle: toggleFavorite } = useTemplateFavorites();
  const searchRef = useRef<HTMLInputElement>(null);
  const filterId = useId();

  const viewParam = searchParams.get('view');
  const view: View = VIEWS.includes(viewParam as View) ? viewParam as View : 'overview';
  const groupParam = searchParams.get('category');
  const initialGroup = groupParam && GROUP_IDS.has(groupParam)
    ? groupParam as TemplateGroupId
    : (groupParam ? groupOf(groupParam) : null) ?? 'all';

  // ?q= comes from the start page search; ?profile=PdfA2B,PdfUa1 from the documentation.
  // Only known profiles count; the URL follows the filter (see setParams).
  const initialProfiles = parseProfiles(searchParams.get('profile'));
  const [filter, setFilter] = useState<CatalogFilter>({
    ...EMPTY_FILTER, group: initialGroup, profiles: initialProfiles, query: searchParams.get('q') ?? '',
  });
  const [sort, setSort] = useState<TemplateSort>('popular');
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [renaming, setRenaming] = useState<DesignerTemplateSummary | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const saved = useSavedTemplates(view === 'mine' && showArchived);

  // Translated names and descriptions, so search finds what people read.
  const entries = useMemo<CatalogEntry[]>(() => TEMPLATES.map(template => ({
    template,
    name: t(`template.${template.id}.name`, { ns: 'templates', defaultValue: template.name }),
    description: t(`template.${template.id}.description`, { ns: 'templates', defaultValue: template.description }),
    keywords: t(`template.${template.id}.keywords`, { ns: 'templates', defaultValue: '' }),
    group: groupOf(template.category),
  })), [t]);

  const effectiveFilter = useMemo(
    () => ({ ...filter, favoritesOnly: view === 'favorites' }),
    [filter, view],
  );
  const visible = useMemo(
    () => sortCatalog(filterCatalog(entries, effectiveFilter, favorites), sort, i18n.language),
    [entries, effectiveFilter, favorites, sort, i18n.language],
  );
  const groupCounts = useMemo(() => {
    const base = filterCatalog(entries, effectiveFilter, favorites, 'group');
    const counts: Record<string, number> = { all: base.length };
    base.forEach(entry => { if (entry.group) counts[entry.group] = (counts[entry.group] ?? 0) + 1; });
    return counts;
  }, [entries, effectiveFilter, favorites]);
  const formats = useMemo(
    () => FORMAT_ORDER.filter(format => TEMPLATES.some(template => templateFacts(template).format === format)),
    [],
  );

  const query = filter.query.trim().toLowerCase();
  const savedItems = useMemo(() => saved.items.filter(item =>
    !query || `${item.name} ${item.description ?? ''} ${item.tags.join(' ')}`.toLowerCase().includes(query)), [saved.items, query]);

  // "/" focuses the search, as in the proposal.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const setParams = useCallback((next: { view?: View; group?: TemplateGroupId | 'all'; profiles?: TemplateExportProfile[] }) => {
    const params = new URLSearchParams(searchParams);
    if (next.profiles !== undefined) {
      if (next.profiles.length === 0) params.delete('profile'); else params.set('profile', next.profiles.join(','));
    }
    if (next.view !== undefined) {
      if (next.view === 'overview') params.delete('view'); else params.set('view', next.view);
    }
    if (next.group !== undefined) {
      if (next.group === 'all') params.delete('category'); else params.set('category', next.group);
    }
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  // A link with unknown or repeated profile values is rewritten to what the filter shows.
  useEffect(() => {
    const raw = searchParams.get('profile');
    if (raw !== null && raw !== initialProfiles.join(',')) setParams({ profiles: initialProfiles });
    // Only once for the link the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeFilter = (next: Partial<CatalogFilter>) => {
    setFilter(current => ({ ...current, ...next }));
    if (next.group !== undefined || next.profiles !== undefined) {
      setParams({ group: next.group, profiles: next.profiles && parseProfiles(next.profiles.join(',')) });
    }
  };
  const resetFilter = () => {
    setFilter(current => ({ ...EMPTY_FILTER, query: current.query }));
    setParams({ group: 'all', profiles: [] });
  };
  const resetAll = () => {
    setFilter(EMPTY_FILTER);
    setParams({ group: 'all', profiles: [] });
  };

  const openTemplate = (template: TemplateDefinition, mode: 'editor' | 'code' = 'editor') => loadTemplate(template, mode);

  const handleSaved = async (action: SavedTemplateAction | 'open', template: DesignerTemplateSummary, name?: string) => {
    if (action === 'open') {
      navigate(`/pdf/create?templateId=${encodeURIComponent(template.id)}`);
      return;
    }
    if (action === 'rename' && name === undefined) {
      setRenaming(template);
      return;
    }
    const outcome = await saved.run(action, template, action === 'duplicate' ? t('saved.copyName', { name: template.name }) : name);
    if (action === 'rename') setRenaming(null);
    setNotice({ ok: outcome.ok, text: t(outcome.message, { name: outcome.name }) });
  };

  const catalogEmpty = visible.length === 0;
  const suggestions = useMemo(() => {
    if (!catalogEmpty) return [];
    const loose = filterCatalog(entries, { ...EMPTY_FILTER, query: filter.query }, favorites);
    if (loose.length > 0) return loose.slice(0, 4);
    const firstWord = filter.query.trim().split(/\s+/)[0] ?? '';
    return firstWord ? filterCatalog(entries, { ...EMPTY_FILTER, query: firstWord }, favorites).slice(0, 4) : [];
  }, [catalogEmpty, entries, filter.query, favorites]);

  const filters = (prefix: string) => (
    <TemplateFilters
      filter={filter}
      groupCounts={groupCounts}
      formats={formats}
      onChange={changeFilter}
      onReset={resetFilter}
      idPrefix={`${filterId}-${prefix}`}
    />
  );

  const savedError = saved.error && (
    <div className="tv-alert" role="alert">
      {t(saved.error === 'offline' ? 'saved.errors.offline' : 'saved.errors.loadFailed')}
      <button type="button" className="tv-link" onClick={saved.reload}>{t('saved.retry')}</button>
    </div>
  );

  const catalogSection = (
    <section className="tv-catalog" aria-labelledby="tv-catalog-title">
      <aside className="tv-filter-column" aria-label={t('filters.title')}>{filters('side')}</aside>
      <div className="tv-catalog-main">
        <div className="tv-section-head">
          <h2 id="tv-catalog-title">{view === 'favorites' ? t('views.favorites') : t('catalog.title')}</h2>
          <small aria-live="polite">
            {visible.length === entries.length
              ? t('catalog.count', { count: entries.length })
              : t('catalog.filteredCount', { shown: visible.length, total: entries.length })}
          </small>
          <label className="tv-sort">
            <span className="tv-sr">{t('catalog.sortLabel')}</span>
            <select value={sort} onChange={event => setSort(event.target.value as TemplateSort)}>
              <option value="popular">{t('catalog.sort.popular')}</option>
              <option value="alpha">{t('catalog.sort.alpha')}</option>
              <option value="group">{t('catalog.sort.group')}</option>
            </select>
          </label>
        </div>

        <div className="tv-mobile-bar">
          <div className="tv-group-scroller" role="group" aria-label={t('filters.group')}>
            {(['all', ...TEMPLATE_GROUPS.map(group => group.id)] as Array<TemplateGroupId | 'all'>).map(group => (
              <button
                key={group}
                type="button"
                className={filter.group === group ? 'is-active' : ''}
                aria-pressed={filter.group === group}
                onClick={() => changeFilter({ group })}
              >
                {group === 'all' ? t('filters.all') : t(`groups.${group}`)}
              </button>
            ))}
          </div>
          <button type="button" className="tv-btn tv-btn--sm" onClick={() => setSheetOpen(true)}>
            <FiFilter aria-hidden="true" />
            {activeFilterCount(filter) > 0 ? t('filters.openWithCount', { count: activeFilterCount(filter) }) : t('filters.open')}
          </button>
        </div>

        {view === 'favorites' && favorites.size === 0 ? (
          <div className="tv-empty">
            <span className="tv-empty-icon"><FiStar aria-hidden="true" /></span>
            <strong>{t('favorites.emptyTitle')}</strong>
            <p>{t('favorites.emptyCopy')}</p>
            <button type="button" className="tv-btn tv-btn--primary" onClick={() => setParams({ view: 'catalog' })}>{t('saved.empty.browse')}</button>
          </div>
        ) : catalogEmpty ? (
          <div className="tv-empty">
            <span className="tv-empty-icon"><FiSearch aria-hidden="true" /></span>
            <strong>{filter.query.trim() ? t('empty.titleQuery', { query: filter.query.trim() }) : t('empty.title')}</strong>
            {suggestions.length > 0 && (
              <>
                <p>{t('empty.suggestions')}</p>
                <div className="tv-suggestions">
                  {suggestions.map(entry => (
                    <button key={entry.template.id} type="button" onClick={() => setSelected(entry)} aria-label={t('card.previewOf', { name: entry.name })}>
                      <TemplateMiniPreview template={entry.template} width={templateFacts(entry.template).width > templateFacts(entry.template).height ? 90 : 64} lazy />
                      <small dir="auto">{entry.name}</small>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="tv-empty-actions">
              <button type="button" className="tv-btn" onClick={resetAll}>{t('empty.reset')}</button>
              <button type="button" className="tv-btn" onClick={() => loadBlank()}>{t('page.blank')}</button>
            </div>
          </div>
        ) : (
          <div className="tv-grid">
            {visible.map(entry => (
              <TemplateCatalogCard
                key={entry.template.id}
                entry={entry}
                favorite={favorites.has(entry.template.id)}
                onPreview={() => setSelected(entry)}
                onUse={() => openTemplate(entry.template)}
                onToggleFavorite={() => toggleFavorite(entry.template.id)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className="tv-page-root">
      <main className="tv-main">
        <header className="tv-head">
          <h1>{t('page.title')}</h1>
          <label className="tv-search">
            <FiSearch aria-hidden="true" />
            <span className="tv-sr">{t('page.searchLabel')}</span>
            <input
              ref={searchRef}
              type="search"
              value={filter.query}
              placeholder={t('page.searchPlaceholder')}
              onChange={event => changeFilter({ query: event.target.value })}
            />
            {filter.query ? (
              <button type="button" className="tv-search-clear" onClick={() => changeFilter({ query: '' })} aria-label={t('page.clearSearch')}>
                <FiX aria-hidden="true" />
              </button>
            ) : <kbd aria-hidden="true">/</kbd>}
          </label>
          <div className="tv-head-actions">
            <button type="button" className="tv-btn" onClick={() => navigate('/pdf/import')}>
              <FiUpload aria-hidden="true" />{t('page.import')}
            </button>
            <button type="button" className="tv-btn tv-btn--primary" onClick={() => loadBlank()}>
              <FiPlus aria-hidden="true" />{t('page.blank')}
            </button>
          </div>
        </header>

        <nav className="tv-views" aria-label={t('views.label')}>
          {VIEWS.map(item => (
            <button
              key={item}
              type="button"
              className={view === item ? 'is-active' : ''}
              aria-current={view === item ? 'page' : undefined}
              onClick={() => setParams({ view: item })}
            >
              {item === 'favorites' && <FiStar aria-hidden="true" />}
              {t(`views.${item}`)}
              {item === 'mine' && !saved.loading && !showArchived && <small>{saved.items.length}</small>}
              {item === 'catalog' && <small>{entries.length}</small>}
              {item === 'favorites' && favorites.size > 0 && <small>{favorites.size}</small>}
            </button>
          ))}
        </nav>

        {notice && (
          <div className={`tv-notice${notice.ok ? '' : ' is-error'}`} role={notice.ok ? 'status' : 'alert'}>
            {notice.text}
            <button type="button" className="tv-icon-btn" onClick={() => setNotice(null)} aria-label={t('page.dismiss')}><FiX aria-hidden="true" /></button>
          </div>
        )}

        {view === 'overview' && (saved.loading || savedItems.length > 0 || saved.error) && (
          <section className="tv-recent-section" aria-labelledby="tv-recent-title">
            <div className="tv-section-head">
              <h2 id="tv-recent-title">{t('recent.title')}</h2>
              <small>{t('recent.subtitle')}</small>
              <button type="button" className="tv-link" onClick={() => setParams({ view: 'mine' })}>{t('recent.manageAll')}</button>
            </div>
            {savedError}
            {saved.loading ? (
              <div className="tv-recent tv-recent--loading" aria-busy="true"><span /><span /><span /></div>
            ) : savedItems.length > 0 && (
              <RecentTemplates
                items={savedItems.slice(0, RECENT_LIMIT)}
                busyId={saved.busyId}
                onAction={(action, template) => { void handleSaved(action, template); }}
                onBlank={() => loadBlank()}
              />
            )}
          </section>
        )}

        {view === 'mine' ? (
          <section className="tv-mine" aria-labelledby="tv-mine-title">
            <div className="tv-section-head">
              <h2 id="tv-mine-title">{t('views.mine')}</h2>
              <div className="tv-toggle" role="group" aria-label={t('saved.filterLabel')}>
                <button type="button" className={!showArchived ? 'is-active' : ''} aria-pressed={!showArchived} onClick={() => setShowArchived(false)}>{t('saved.active')}</button>
                <button type="button" className={showArchived ? 'is-active' : ''} aria-pressed={showArchived} onClick={() => setShowArchived(true)}>{t('saved.archived')}</button>
              </div>
            </div>
            {savedError}
            {saved.loading ? (
              <p className="tv-muted" aria-busy="true">{t('saved.loading')}</p>
            ) : savedItems.length > 0 ? (
              <SavedTemplateList items={savedItems} busyId={saved.busyId} onAction={(action, template) => { void handleSaved(action, template); }} />
            ) : !saved.error && (
              <div className="tv-empty">
                <span className="tv-empty-icon"><FiInbox aria-hidden="true" /></span>
                {showArchived ? (
                  <strong>{t('saved.emptyArchived')}</strong>
                ) : query ? (
                  <strong>{t('empty.titleQuery', { query: filter.query.trim() })}</strong>
                ) : (
                  <>
                    <strong>{t('saved.empty.title')}</strong>
                    <p>{t('saved.empty.copy')}</p>
                    <div className="tv-empty-actions">
                      <button type="button" className="tv-btn tv-btn--primary" onClick={() => setParams({ view: 'catalog' })}>{t('saved.empty.browse')}</button>
                      <button type="button" className="tv-btn" onClick={() => loadBlank()}>{t('page.blank')}</button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        ) : catalogSection}
      </main>

      {selected && (
        <TemplateDetailDialog
          entry={selected}
          entries={entries}
          favorite={favorites.has(selected.template.id)}
          onClose={() => setSelected(null)}
          onUse={mode => openTemplate(selected.template, mode)}
          onToggleFavorite={() => toggleFavorite(selected.template.id)}
          onSelect={entry => setSelected(entry)}
        />
      )}

      {sheetOpen && (
        <MobileFilterSheet count={visible.length} onClose={() => setSheetOpen(false)}>
          {filters('sheet')}
        </MobileFilterSheet>
      )}

      {renaming && (
        <RenameDialog
          template={renaming}
          busy={saved.busyId === renaming.id}
          onCancel={() => setRenaming(null)}
          onSave={name => { void handleSaved('rename', renaming, name); }}
        />
      )}
    </div>
  );
};

export default TemplatePage;
