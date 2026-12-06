import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiBookOpen, FiCode, FiDollarSign, FiFilePlus, FiFileText, FiGitMerge, FiGrid, FiLayout, FiLock,
  FiPlus, FiRefreshCw, FiSearch, FiUpload,
} from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasAnyDesignerPermission, hasDesignerPermission } from '@/auth/designerPermissions';
import { listDesignerTemplates, type DesignerTemplateSummary } from '@/services/designerTemplateApi';
import { TEMPLATES } from '@/data/templates';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { useRelativeTime } from '@/components/Templates/templateLabels';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';

type Group = 'actions' | 'documents' | 'templates' | 'tools' | 'help';

interface Entry {
  key: string;
  group: Group;
  label: string;
  hint?: string;
  icon: React.ComponentType;
  locked?: boolean;
  run: () => void;
}

const DOC_SECTIONS = [
  'quick-start', 'editor-overview', 'elements', 'data-binding', 'import-export', 'document-ops',
  'migrations', 'word-features', 'json-schema', 'csharp-models', 'csharp-examples', 'rest-api', 'spreadsheets',
];
const GROUP_ORDER: Group[] = ['actions', 'documents', 'tools', 'templates', 'help'];
const LIMITS: Record<Group, number> = { actions: 4, documents: 4, tools: 5, templates: 5, help: 3 };

const MIGRATION_PERMISSIONS = [
  designerPermissions.migrationRead, designerPermissions.migrationPdfRead,
  designerPermissions.migrationReportRead, designerPermissions.migrationSpreadsheetRead,
];

const normalize = (value: string) => value.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Highlights the first match of the query in a label. */
const Highlight: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const index = query ? normalize(text).indexOf(normalize(query)) : -1;
  if (index < 0) return <>{text}</>;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
};

/** Search over actions, saved documents, tools, catalog templates and help, reachable from every page. */
const CommandPalette: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation('common');
  const { t: templatesT } = useTranslation('templates');
  const { t: docsT } = useTranslation('docs');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const { loadBlank } = useTemplateLoader();
  const relative = useRelativeTime();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [saved, setSaved] = useState<DesignerTemplateSummary[]>([]);
  useDialogFocus(ref, onClose);

  const can = (permission: string) => hasDesignerPermission(user, permission as never);
  const canReadTemplates = can(designerPermissions.pdfTemplatesRead);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (!canReadTemplates) return;
    const controller = new AbortController();
    void listDesignerTemplates('', false, controller.signal)
      .then(result => setSaved(Array.isArray(result?.items) ? result.items : []))
      .catch(() => setSaved([]));
    return () => controller.abort();
  }, [canReadTemplates]);

  const go = (path: string) => () => navigate(path);

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = [
      { key: 'a-blank', group: 'actions', label: t('nav.search.actions.blank'), icon: FiFilePlus, locked: !can(designerPermissions.pdfCreate), run: () => loadBlank() },
      { key: 'a-template', group: 'actions', label: t('nav.search.actions.template'), icon: FiPlus, locked: !canReadTemplates, run: go('/pdf/template?view=catalog') },
      { key: 'a-code', group: 'actions', label: t('nav.search.actions.code'), icon: FiCode, locked: !can(designerPermissions.pdfEdit), run: () => loadBlank('code') },
      { key: 'a-sheet', group: 'actions', label: t('nav.search.actions.sheet'), icon: FiGrid, locked: !can(designerPermissions.spreadsheetCreate), run: go('/spreadsheet/create') },
      { key: 't-templates', group: 'tools', label: t('pdfSidebar.useTemplate'), hint: 'PDF', icon: FiLayout, locked: !canReadTemplates, run: go('/pdf/template') },
      { key: 't-import', group: 'tools', label: t('pdfSidebar.importPdf'), hint: 'PDF', icon: FiUpload, locked: !can(designerPermissions.pdfImport), run: go('/pdf/import') },
      { key: 't-convert', group: 'tools', label: t('pdfSidebar.convertToPdf'), hint: 'PDF', icon: FiRefreshCw, locked: !can(designerPermissions.pdfConvert), run: go('/pdf/convert') },
      { key: 't-viewer', group: 'tools', label: t('pdfSidebar.pdfViewer'), hint: 'PDF', icon: FiFileText, locked: !can(designerPermissions.pdfViewerRead), run: go('/pdf/viewer') },
      { key: 't-einvoice', group: 'tools', label: t('pdfSidebar.eInvoice'), hint: 'PDF', icon: FiDollarSign, locked: !can(designerPermissions.pdfEInvoicesRead), run: go('/pdf/e-invoice') },
      { key: 't-migrations', group: 'tools', label: t('pdfSidebar.migrations'), hint: 'PDF', icon: FiGitMerge, locked: !hasAnyDesignerPermission(user, MIGRATION_PERMISSIONS), run: go('/pdf/migrations') },
      { key: 't-sheet-import', group: 'tools', label: t('nav.areas.spreadsheet'), hint: 'PVADS', icon: FiGrid, locked: !can(designerPermissions.spreadsheetAccess), run: go('/spreadsheet') },
      ...saved.map(item => ({
        key: `d-${item.id}`, group: 'documents' as const, label: item.name, hint: relative(item.updatedAt), icon: FiFileText,
        run: go(`/pdf/create?templateId=${encodeURIComponent(item.id)}`),
      })),
      ...TEMPLATES.map(template => {
        const name = templatesT(`template.${template.id}.name`, { defaultValue: template.name });
        return { key: `c-${template.id}`, group: 'templates' as const, label: name, icon: FiLayout, locked: !canReadTemplates,
          run: go(`/pdf/template?view=catalog&q=${encodeURIComponent(name)}`) };
      }),
      ...DOC_SECTIONS.map(id => ({
        key: `h-${id}`, group: 'help' as const, label: docsT(`sections.${id}`), hint: t('nav.help.docs'), icon: FiBookOpen, run: go(`/docs#${id}`),
      })),
    ];
    return list;
    // `can` and `go` only depend on the user and navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, t, templatesT, docsT, relative, user, canReadTemplates]);

  const results = useMemo(() => {
    const needle = normalize(query.trim());
    const matching = needle ? entries.filter(entry => normalize(entry.label).includes(needle)) : entries.filter(entry => entry.group === 'actions' || entry.group === 'documents');
    return GROUP_ORDER.flatMap(group => matching.filter(entry => entry.group === group).slice(0, needle ? LIMITS[group] : 4));
  }, [entries, query]);

  useEffect(() => { setActive(index => Math.min(index, Math.max(0, results.length - 1))); }, [results.length]);
  useEffect(() => { setActive(0); }, [query]);

  const run = (entry: Entry | undefined) => {
    if (!entry || entry.locked) return;
    onClose();
    entry.run();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => (index + 1) % Math.max(1, results.length)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => (index - 1 + results.length) % Math.max(1, results.length)); }
    if (event.key === 'Enter') { event.preventDefault(); run(results[active]); }
  };

  useEffect(() => {
    ref.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  let lastGroup: Group | null = null;
  return (
    <div className="cmdk-root">
      <div className="cmdk-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="cmdk-dialog" role="dialog" aria-modal="true" aria-label={t('nav.search.open')} tabIndex={-1}>
        <div className="cmdk-input">
          <FiSearch aria-hidden="true" />
          <input
            ref={inputRef}
            data-autofocus
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-label={t('nav.search.open')}
            placeholder={t('nav.search.placeholder')}
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
          />
          <kbd aria-hidden="true">Esc</kbd>
        </div>
        <ul className="cmdk-list" id={listId} role="listbox" aria-label={t('nav.search.hint')}>
          {results.length === 0 && <li className="cmdk-empty" role="presentation">{t('nav.search.empty', { query: query.trim() })}</li>}
          {results.map((entry, index) => {
            const Icon = entry.icon;
            const heading = entry.group !== lastGroup ? t(`nav.search.groups.${entry.group}`) : null;
            lastGroup = entry.group;
            return (
              <React.Fragment key={entry.key}>
                {heading && <li className="cmdk-group" role="presentation">{heading}</li>}
                <li
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={index === active}
                  aria-disabled={entry.locked || undefined}
                  className={`cmdk-item${index === active ? ' is-active' : ''}${entry.locked ? ' is-locked' : ''}`}
                  onMouseMove={() => setActive(index)}
                  onClick={() => run(entry)}
                >
                  <Icon aria-hidden="true" />
                  <span><Highlight text={entry.label} query={query.trim()} /></span>
                  {entry.locked
                    ? <small><FiLock aria-hidden="true" />{t('nav.search.locked')}</small>
                    : entry.hint && <small>{entry.hint}</small>}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
        <div className="cmdk-foot" aria-hidden="true">
          <span>{t('nav.search.keys.move')}</span><span>{t('nav.search.keys.open')}</span><span>{t('nav.search.keys.close')}</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
