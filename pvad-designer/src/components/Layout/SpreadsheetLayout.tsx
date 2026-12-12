import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiCode, FiDatabase, FiFile, FiGitMerge, FiGrid, FiUpload } from 'react-icons/fi';
import AppHeader from './AppHeader';
import HubSidebar, { type HubSidebarItem, type HubSidebarPrimary } from './HubSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import FeatureBadge from '@/product/FeatureBadge';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { accountPageUrl } from '@/auth/designerAuth';
import { designerPermissionDenial, designerPermissions, hasDesignerPermission, migrationKindPermission } from '@/auth/designerPermissions';
import { useSpreadsheetStore } from '@/spreadsheet/store';
import { useReplaceGuard } from '@/spreadsheet/useReplaceGuard';

/** Spreadsheet area: grouped sidebar with "New spreadsheet", the workbook in this browser and the tools. */
const SpreadsheetLayout: React.FC = () => {
  const { t } = useTranslation('common');
  const location = useLocation();
  const navigate = useNavigate();
  const editor = location.pathname === '/spreadsheet/create';
  const [hubCollapsed, toggleHubCollapsed] = useSidebarCollapsed('pvad-designer:spreadsheet-sidebar-collapsed');
  const [editorCollapsed, toggleEditorCollapsed] = useSidebarCollapsed('pvad-designer:spreadsheet-editor-sidebar-collapsed', true);
  const collapsed = editor ? editorCollapsed : hubCollapsed;
  const toggleCollapsed = editor ? toggleEditorCollapsed : toggleHubCollapsed;
  const toggleRef = useRef(toggleCollapsed);
  toggleRef.current = toggleCollapsed;
  const { features } = useProductExperience();
  const { user } = useDesignerAuth();
  const workbookName = useSpreadsheetStore(s => s.name);
  const hasContent = useSpreadsheetStore(s => s.hasContent);
  // Re-render when the workbook changes, so the recent entry follows its content.
  useSpreadsheetStore(s => s.sheets);
  const newWorkbook = useSpreadsheetStore(s => s.newWorkbook);
  const replaceGuard = useReplaceGuard();
  const [primaryRequest, setPrimaryRequest] = useState(0);

  const can = (permission: string) => hasDesignerPermission(user, permission as never);
  const roleText = t('sidebar.explain.role');
  const migrationPermissions = [designerPermissions.migrationSpreadsheetExecute, migrationKindPermission('spreadsheet', 'code', 'execute')];
  const migrationDenial = designerPermissionDenial(user, migrationPermissions);
  const spreadsheetFeature = features.find(feature => feature.id === 'designer.spreadsheet');
  const importDenial = designerPermissionDenial(user, [designerPermissions.spreadsheetImport]);

  const items: HubSidebarItem[] = [
    {
      path: '/spreadsheet/create', label: t('spreadsheetSidebar.createSpreadsheet'), icon: FiGrid, group: t('sidebar.groups.create'),
      badge: spreadsheetFeature ? <FeatureBadge feature={spreadsheetFeature} /> : undefined,
      disabled: (spreadsheetFeature ? !spreadsheetFeature.enabled : false) || !can(designerPermissions.spreadsheetCreate),
      disabledReason: !can(designerPermissions.spreadsheetCreate) ? roleText : undefined,
    },
    { path: '/spreadsheet/edit', label: t('spreadsheetSidebar.editSpreadsheet'), icon: FiCode, group: t('sidebar.groups.create'),
      disabled: !can(designerPermissions.spreadsheetEdit), disabledReason: roleText },
    { path: '/spreadsheet/import', label: t('spreadsheetSidebar.importSpreadsheet'), icon: FiUpload, group: t('sidebar.groups.files'),
      disabled: importDenial !== null, disabledReason: t(importDenial === 'account' ? 'sidebar.explain.account' : 'sidebar.explain.role'),
      disabledAction: importDenial === 'account' ? { label: t('sidebar.explain.accountAction'), href: accountPageUrl('subscription'), external: true } : undefined },
    { path: '/spreadsheet/convert', label: t('spreadsheetSidebar.convertToSpreadsheet'), icon: FiDatabase, group: t('sidebar.groups.files'),
      disabled: !can(designerPermissions.spreadsheetCreate), disabledReason: roleText },
    // Approval-locked users still reach the overview, where they can request access.
    { path: '/spreadsheet/migrations', label: t('spreadsheetSidebar.migrations'), icon: FiGitMerge, group: t('sidebar.groups.switch'),
      disabled: migrationDenial === 'role',
      disabledReason: t(migrationDenial === 'approval' ? 'sidebar.explain.approval' : 'sidebar.explain.role') },
  ];

  const primary: HubSidebarPrimary = {
    label: t('sidebar.newSheet.label'),
    shortcut: 'N',
    options: [
      { key: 'blank', label: t('sidebar.newSheet.blank'), hint: t('sidebar.newSheet.blankHint'), icon: FiFile,
        disabled: !can(designerPermissions.spreadsheetCreate),
        onSelect: () => replaceGuard.guard(() => { newWorkbook(); navigate('/spreadsheet/create'); }) },
      { key: 'data', label: t('sidebar.newSheet.data'), hint: t('sidebar.newSheet.dataHint'), icon: FiDatabase,
        disabled: !can(designerPermissions.spreadsheetCreate), onSelect: () => navigate('/spreadsheet/convert') },
      { key: 'file', label: t('sidebar.newSheet.file'), hint: t('sidebar.newSheet.fileHint'), icon: FiUpload,
        disabled: importDenial !== null, onSelect: () => navigate('/spreadsheet/import') },
      { key: 'json', label: t('sidebar.newSheet.json'), hint: t('sidebar.newSheet.jsonHint'), icon: FiCode,
        disabled: !can(designerPermissions.spreadsheetEdit), onSelect: () => navigate('/spreadsheet/edit') },
    ],
  };

  const recent = hasContent() ? {
    title: t('sidebar.recentSheet.title'),
    moreLabel: t('sidebar.recentSheet.more'),
    moreHref: '/spreadsheet/import',
    items: [{ id: 'local', label: workbookName, hint: t('sidebar.recentSheet.local'), href: '/spreadsheet/create' }],
  } : undefined;

  // N opens "New spreadsheet", ⌘\ / Ctrl+\ toggles the sidebar (not while typing in a cell or field).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if ((event.metaKey || event.ctrlKey) && event.key === '\\') { event.preventDefault(); toggleRef.current(); return; }
      if (editor || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'n' || event.key === 'N') { event.preventDefault(); setPrimaryRequest(value => value + 1); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editor]);

  return (
    <div className={`hub-layout${editor ? ' hub-layout--sheet-editor' : ''}`}>
      <AppHeader activePage="spreadsheet" compact={editor} />
      <div className={`hub-layout-body${collapsed ? ' is-collapsed' : ''}`}>
        <HubSidebar
          items={items}
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          brand="spreadsheet"
          primary={primary}
          primaryRequest={primaryRequest}
          recent={recent}
        />
        <main className="hub-layout-content">
          <Outlet />
        </main>
      </div>
      {replaceGuard.element}
    </div>
  );
};

export default SpreadsheetLayout;
