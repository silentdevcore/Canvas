import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiArrowRight, FiCode, FiDollarSign, FiFilePlus, FiFileText, FiGitMerge, FiGrid, FiLayout,
  FiLock, FiRefreshCw, FiSearch, FiUploadCloud, FiUpload,
} from 'react-icons/fi';
import { CATEGORY_CONFIG, TEMPLATES } from '@/data/templates';
import { TEMPLATE_GROUPS, groupOf } from '@/features/templates/catalog';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { accountPageUrl } from '@/auth/designerAuth';
import {
  designerPermissionDenial, designerPermissions, hasDesignerPermission,
} from '@/auth/designerPermissions';
import { listDesignerTemplates, type DesignerTemplateSummary } from '@/services/designerTemplateApi';
import { useRelativeTime } from '@/components/Templates/templateLabels';
import SavedTemplatePreview from '@/components/Templates/SavedTemplatePreview';
import AppHeader from '@/components/Layout/AppHeader';
import ShortcutsDialog from '@/components/Layout/ShortcutsDialog';
import { groupDroppedFiles, type DroppedGroup } from '@/features/home/fileRoutes';
import FileRouteDialog from '@/features/home/FileRouteDialog';
import HomeShowcase from '@/features/home/HomeShowcase';
import '../styles/home-start.css';

interface Tool {
  key: string;
  label: string;
  icon: React.ComponentType;
  path?: string;
  onOpen?: () => void;
  /** Permissions of which one is enough. */
  permissions?: readonly string[];
  soon?: boolean;
}

interface ToolGroup {
  title: string;
  tools: Tool[];
}

const CATEGORY_GROUPS = [
  { id: 'invoices', category: 'invoice' },
  { id: 'receipts', category: 'receipt' },
  { id: 'proposals', category: 'proposal' },
  { id: 'contracts', category: 'contract' },
  { id: 'letters', category: 'letter' },
  { id: 'certificates', category: 'certificate' },
  { id: 'shipping', category: 'delivery' },
] as const;

const MIGRATION_PERMISSIONS = [
  designerPermissions.migrationRead, designerPermissions.migrationPdfRead,
  designerPermissions.migrationReportRead, designerPermissions.migrationSpreadsheetRead,
];

const isTyping = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  return !!element && (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));
};

const IndexPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation('home');
  const { t: common } = useTranslation('common');
  const { t: gallery } = useTranslation('gallery');
  const { t: templatesT } = useTranslation('templates');
  const { user } = useDesignerAuth();
  const { loadBlank } = useTemplateLoader();
  const relative = useRelativeTime();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dropped, setDropped] = useState<DroppedGroup[] | null>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [saved, setSaved] = useState<DesignerTemplateSummary[] | null>(null);

  const can = (permission: string) => hasDesignerPermission(user, permission as never);
  const canReadTemplates = can(designerPermissions.pdfTemplatesRead);

  useEffect(() => {
    if (!canReadTemplates) return;
    const controller = new AbortController();
    void listDesignerTemplates('', false, controller.signal)
      .then(result => {
        const items = Array.isArray(result?.items) ? [...result.items] : [];
        items.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
        setSaved(items);
      })
      .catch(() => setSaved([]));
    return () => controller.abort();
  }, [canReadTemplates]);

  // "/" focuses the search, "?" lists the shortcuts.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '/') { event.preventDefault(); searchRef.current?.focus(); }
      if (event.key === '?') { event.preventDefault(); setShortcutsOpen(true); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const hour = new Date().getHours();
  const firstName = (user.displayName || user.username || '').split(' ')[0];
  const greeting = t(hour < 11 ? 'hello.morning' : hour < 18 ? 'hello.day' : 'hello.evening', { name: firstName });

  const takeFiles = (list: FileList | File[] | null) => {
    const files = list ? Array.from(list) : [];
    if (files.length > 0) setDropped(groupDroppedFiles(user, files));
  };

  // ---------------------------------------------------------------- tools
  const pdfGroups: ToolGroup[] = [
    { title: common('sidebar.groups.create'), tools: [
      { key: 'editor', label: common('pdfSidebar.createPdf'), icon: FiFilePlus, path: '/pdf/create', permissions: [designerPermissions.pdfCreate] },
      { key: 'code', label: common('pdfSidebar.editPdf'), icon: FiCode, path: '/pdf/edit', permissions: [designerPermissions.pdfEdit] },
      { key: 'templates', label: common('pdfSidebar.useTemplate'), icon: FiLayout, path: '/pdf/template', permissions: [designerPermissions.pdfTemplatesRead] },
    ] },
    { title: common('sidebar.groups.files'), tools: [
      { key: 'import', label: common('pdfSidebar.importPdf'), icon: FiUpload, path: '/pdf/import', permissions: [designerPermissions.pdfImport] },
      { key: 'convert', label: common('pdfSidebar.convertToPdf'), icon: FiRefreshCw, path: '/pdf/convert', permissions: [designerPermissions.pdfConvert] },
    ] },
    { title: common('sidebar.groups.check'), tools: [
      { key: 'viewer', label: common('pdfSidebar.pdfViewer'), icon: FiFileText, path: '/pdf/viewer', permissions: [designerPermissions.pdfViewerRead] },
      { key: 'e-invoice', label: common('pdfSidebar.eInvoice'), icon: FiDollarSign, path: '/pdf/e-invoice', permissions: [designerPermissions.pdfEInvoicesRead] },
    ] },
    { title: common('sidebar.groups.switch'), tools: [
      { key: 'migrations', label: common('pdfSidebar.migrations'), icon: FiGitMerge, path: '/pdf/migrations', permissions: MIGRATION_PERMISSIONS },
    ] },
  ];
  const sheetGroups: ToolGroup[] = [
    { title: common('sidebar.groups.create'), tools: [
      { key: 'sheet-new', label: t('tools.sheets.create'), icon: FiGrid, path: '/spreadsheet/create', permissions: [designerPermissions.spreadsheetCreate] },
      { key: 'sheet-json', label: t('tools.sheets.json'), icon: FiCode, path: '/spreadsheet/edit', permissions: [designerPermissions.spreadsheetEdit] },
    ] },
    { title: common('sidebar.groups.files'), tools: [
      { key: 'sheet-import', label: t('tools.sheets.import'), icon: FiUpload, path: '/spreadsheet/import', permissions: [designerPermissions.spreadsheetImport] },
      { key: 'sheet-convert', label: t('tools.sheets.convert'), icon: FiRefreshCw, soon: true },
    ] },
    { title: common('sidebar.groups.switch'), tools: [
      { key: 'sheet-migrations', label: t('tools.sheets.migrations'), icon: FiGitMerge, path: '/spreadsheet/migrations', permissions: MIGRATION_PERMISSIONS },
    ] },
  ];

  // Approval-locked migrations stay open: the overview is where access is requested.
  const denialOf = (tool: Tool) => {
    if (!tool.permissions) return null;
    const denial = designerPermissionDenial(user, tool.permissions);
    return denial === 'approval' ? null : denial;
  };
  const allTools = [...pdfGroups, ...sheetGroups].flatMap(group => group.tools);
  const accountLocked = allTools.filter(tool => denialOf(tool) === 'account');

  const renderTool = (tool: Tool) => {
    const Icon = tool.icon;
    const denial = denialOf(tool);
    if (tool.soon) {
      return (
        <span key={tool.key} className="hs-tool is-soon" aria-disabled="true">
          <Icon aria-hidden="true" />{tool.label}<small>{t('tools.soon')}</small>
        </span>
      );
    }
    if (denial) {
      const open = lockedOpen === tool.key;
      return (
        <div key={tool.key} className="hs-tool-locked">
          <button type="button" className="hs-tool is-locked" aria-disabled="true" aria-expanded={open} onClick={() => setLockedOpen(open ? null : tool.key)}>
            <Icon aria-hidden="true" />{tool.label}<FiLock className="hs-tool-lock" aria-label={common('sidebar.locked')} />
          </button>
          {open && (
            <div className="hs-explain" role="note">
              <p>{common(denial === 'account' ? 'sidebar.explain.account' : 'sidebar.explain.role')}</p>
              {denial === 'account' && <a className="hs-btn is-small is-primary" href={accountPageUrl('subscription')}>{common('sidebar.explain.accountAction')}</a>}
            </div>
          )}
        </div>
      );
    }
    return (
      <Link key={tool.key} className="hs-tool" to={tool.path ?? '/'}>
        <Icon aria-hidden="true" />{tool.label}
      </Link>
    );
  };

  const renderToolBox = (title: string, area: string, href: string, groups: ToolGroup[], className: string) => (
    <section className={`hs-toolbox ${className}`} aria-label={title}>
      <header>
        <strong>{title}</strong><small>{area}</small>
        <Link to={href}>{t('tools.openArea')} <FiArrowRight aria-hidden="true" /></Link>
      </header>
      <div className="hs-toolgrid">
        {groups.map(group => (
          <div key={group.title} className="hs-toolgroup" role="group" aria-label={group.title}>
            <span aria-hidden="true">{group.title}</span>
            {group.tools.map(renderTool)}
          </div>
        ))}
      </div>
    </section>
  );

  // ---------------------------------------------------------------- quick starts
  const quick = [
    { key: 'blank', label: t('quick.blank.label'), hint: t('quick.blank.hint'), icon: FiFilePlus, allowed: can(designerPermissions.pdfCreate), onClick: () => loadBlank() },
    { key: 'template', label: t('quick.template.label'), hint: t('quick.template.hint', { count: TEMPLATES.length }), icon: FiLayout, allowed: canReadTemplates, onClick: () => navigate('/pdf/template?view=catalog') },
    { key: 'code', label: t('quick.code.label'), hint: t('quick.code.hint'), icon: FiCode, allowed: can(designerPermissions.pdfEdit), onClick: () => loadBlank('code') },
    { key: 'sheet', label: t('quick.sheet.label'), hint: t('quick.sheet.hint'), icon: FiGrid, allowed: can(designerPermissions.spreadsheetCreate), onClick: () => navigate('/spreadsheet/create'), sheet: true },
  ];

  // ---------------------------------------------------------------- search
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const matches = (value: string) => value.toLowerCase().includes(needle);
    const own = (saved ?? []).filter(item => matches(item.name)).slice(0, 4)
      .map(item => ({ key: `doc-${item.id}`, label: item.name, kind: t('search.documents'), href: `/pdf/create?templateId=${encodeURIComponent(item.id)}` }));
    const tools = allTools.filter(tool => tool.path && !tool.soon && !denialOf(tool) && matches(tool.label)).slice(0, 3)
      .map(tool => ({ key: `tool-${tool.key}`, label: tool.label, kind: t('search.tools'), href: tool.path! }));
    const catalog = TEMPLATES
      .map(template => ({ template, name: templatesT(`template.${template.id}.name`, { defaultValue: template.name }) }))
      .filter(entry => matches(entry.name)).slice(0, 5)
      .map(entry => ({ key: `tpl-${entry.template.id}`, label: entry.name, kind: t('search.templates'), href: `/pdf/template?view=catalog&q=${encodeURIComponent(entry.name)}` }));
    return [...own, ...tools, ...catalog];
    // allTools depends on translations and permissions only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, saved, templatesT, t]);

  // ---------------------------------------------------------------- categories
  const categories = CATEGORY_GROUPS.map(entry => {
    const group = TEMPLATE_GROUPS.find(item => item.id === entry.id)!;
    const config = CATEGORY_CONFIG[entry.category];
    return {
      id: entry.id,
      label: gallery(`groups.${entry.id}`),
      count: TEMPLATES.filter(template => groupOf(template.category) === group.id).length,
      icon: config.icon,
      bg: config.bg,
      accent: config.accent,
    };
  });

  const recentItems = (saved ?? []).slice(0, 5);
  const organization = user.organizations?.find(item => item.id === user.activeOrganizationId);

  return (
    <div className="pdf-home hs-page">
      <AppHeader activePage="home" />

      <main className="hs-main">
        <div className="hs-hello">
          <div>
            <h1>{greeting}</h1>
            <p>{t('hello.sub')}</p>
          </div>
          <div className="hs-search" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setSearchOpen(false); }}>
            <FiSearch aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              placeholder={t('search.placeholder')}
              aria-label={t('search.label')}
              aria-expanded={searchOpen && query.trim() !== ''}
              aria-controls="hs-search-results"
              onChange={event => { setQuery(event.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={event => {
                if (event.key === 'Enter' && results[0]) navigate(results[0].href);
                if (event.key === 'Escape') { setQuery(''); setSearchOpen(false); }
              }}
            />
            <kbd aria-hidden="true">/</kbd>
            {searchOpen && query.trim() !== '' && (
              <div className="hs-search-results" id="hs-search-results">
                {results.length === 0 ? <p>{t('search.empty', { query: query.trim() })}</p> : (
                  <ul>
                    {results.map(result => (
                      <li key={result.key}>
                        <Link to={result.href}><span>{result.label}</span><small>{result.kind}</small></Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="hs-start">
          <div
            className={`hs-drop${dragOver ? ' is-over' : ''}`}
            role="group"
            aria-label={t('drop.label')}
            onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragOver(true); } }}
            onDragLeave={() => setDragOver(false)}
            onDrop={event => { event.preventDefault(); setDragOver(false); takeFiles(event.dataTransfer.files); }}
          >
            <span className="hs-drop-icon" aria-hidden="true"><FiUploadCloud /></span>
            <div>
              <h2>{dragOver ? t('drop.over') : t('drop.title')}</h2>
              <p>{t('drop.text')}</p>
              <div className="hs-formats" aria-hidden="true">
                {['PDF', 'DOCX', 'PPTX', 'ODT', 'MD', 'SVG', 'PNG/JPG', 'XLSX', 'CSV', 'RDL/REPX'].map(format => <span key={format}>{format}</span>)}
              </div>
            </div>
            <button type="button" className="hs-btn is-primary" onClick={() => fileInputRef.current?.click()}>{t('drop.choose')}</button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              data-testid="home-file-input"
              onChange={event => { takeFiles(event.target.files); event.target.value = ''; }}
            />
          </div>
          <div className="hs-quick">
            {quick.map(item => {
              const Icon = item.icon;
              return (
                <button key={item.key} type="button" className="hs-quick-card" disabled={!item.allowed} onClick={item.onClick}>
                  <span className={`hs-quick-icon${item.sheet ? ' is-sheet' : ''}`} aria-hidden="true"><Icon /></span>
                  <span><strong>{item.label}</strong><small>{item.allowed ? item.hint : common('sidebar.locked')}</small></span>
                </button>
              );
            })}
          </div>
        </div>

        {canReadTemplates && saved !== null && (recentItems.length > 0 ? (
          <section className="hs-section" aria-labelledby="hs-recent-title">
            <div className="hs-section-head">
              <h2 id="hs-recent-title">{t('recent.title')}</h2>
              <Link to="/pdf/template?view=mine">{t('recent.more')} <FiArrowRight aria-hidden="true" /></Link>
            </div>
            <div className="hs-recent">
              {recentItems.map(item => (
                <Link key={item.id} className="hs-doc" to={`/pdf/create?templateId=${encodeURIComponent(item.id)}`} aria-label={t('recent.open', { name: item.name })}>
                  <span className="hs-doc-preview"><SavedTemplatePreview id={item.id} revision={item.revision} width={92} /></span>
                  <span className="hs-doc-meta">
                    <strong>{item.name}</strong>
                    <small>
                      <span className="hs-tag is-pdf">PDF</span>
                      {!item.publishedVersionId && <span className="hs-tag is-draft">{t('recent.draft')}</span>}
                      {relative(item.updatedAt)}
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <section className="hs-section" aria-labelledby="hs-first-title">
            <div className="hs-section-head"><h2 id="hs-first-title">{t('first.title')}</h2></div>
            <ol className="hs-first">
              <li className="is-done"><span aria-hidden="true">✓</span><strong>{t('first.account.title')}</strong><small>{organization ? t('first.account.company', { name: organization.name }) : t('first.account.personal')}</small></li>
              <li><span aria-hidden="true">2</span><strong>{t('first.create.title')}</strong><small>{t('first.create.text')}</small>
                <Link className="hs-btn is-small is-primary" to="/pdf/template?view=catalog">{t('first.create.action')}</Link></li>
              <li><span aria-hidden="true">3</span><strong>{t('first.export.title')}</strong><small>{t('first.export.text')}</small></li>
            </ol>
          </section>
        ))}

        <section className="hs-section" aria-labelledby="hs-tools-title">
          <div className="hs-section-head"><h2 id="hs-tools-title">{t('tools.title')}</h2></div>
          <div className="hs-tools">
            {renderToolBox(t('tools.pdf'), 'PVADP', '/pdf', pdfGroups, 'is-pdf')}
            {renderToolBox(t('tools.sheets.title'), 'PVADS', '/spreadsheet', sheetGroups, 'is-sheets')}
          </div>
        </section>

        <section className="hs-section" aria-labelledby="hs-cat-title">
          <div className="hs-section-head">
            <h2 id="hs-cat-title">{t('categories.title')}</h2>
            <Link to="/pdf/template?view=catalog">{t('categories.all', { count: TEMPLATES.length })} <FiArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="hs-cats">
            {categories.map(category => {
              const Icon = category.icon;
              return (
                <Link key={category.id} className="hs-cat" to={`/pdf/template?view=catalog&category=${category.id}`}>
                  <span className="hs-cat-icon" style={{ background: category.bg, color: category.accent }} aria-hidden="true"><Icon /></span>
                  <strong>{category.label}</strong>
                  <small>{t('categories.count', { count: category.count })}</small>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="hs-account">
          {accountLocked.length > 0 && <FiLock aria-hidden="true" />}
          <span>
            <strong>{organization ? t('account.company', { name: organization.name }) : t('account.personal')}</strong>{' '}
            {accountLocked.length > 0
              ? t('account.missing', { list: accountLocked.map(tool => tool.label).join(', ') })
              : t('account.allIncluded')}
          </span>
          {accountLocked.length > 0 && <a href={accountPageUrl('subscription')}>{common('sidebar.explain.accountAction')}</a>}
          <span className="hs-account-space" />
          <Link to="/docs">{common('sidebar.help')}</Link>
          <button type="button" onClick={() => setShortcutsOpen(true)}>{common('sidebar.shortcuts')}</button>
        </div>

        <HomeShowcase />
      </main>

      {dropped && <FileRouteDialog groups={dropped} onClose={() => setDropped(null)} />}
      {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
};

export default IndexPage;
