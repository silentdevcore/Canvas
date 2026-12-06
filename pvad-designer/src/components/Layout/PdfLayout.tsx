import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiFilePlus,
  FiCode,
  FiLayout as FiLayoutIcon,
  FiUpload,
  FiRefreshCw,
  FiFileText,
  FiGitMerge,
  FiDollarSign,
  FiFile,
} from 'react-icons/fi';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import { listDesignerTemplates, type DesignerTemplateSummary } from '@/services/designerTemplateApi';
import { accountPageUrl } from '@/auth/designerAuth';
import { useRelativeTime } from '@/components/Templates/templateLabels';
import ShortcutsDialog from './ShortcutsDialog';
import AppHeader from './AppHeader';
import HubSidebar, { type HubSidebarItem, type HubSidebarPrimary } from './HubSidebar';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import FeatureBadge from '@/product/FeatureBadge';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissionDenial, designerPermissions, hasDesignerPermission, migrationKindPermission } from '@/auth/designerPermissions';

const PdfLayout: React.FC = () => {
  const { t } = useTranslation('common');
  const location = useLocation();
  const workspace = location.pathname === '/pdf/create' || location.pathname === '/pdf/edit';
  const [hubCollapsed, toggleHubCollapsed] = useSidebarCollapsed('pvad-designer:pdf-sidebar-collapsed');
  const [workspaceCollapsed, toggleWorkspaceCollapsed] = useSidebarCollapsed('pvad-designer:pdf-workspace-sidebar-collapsed', true);
  const collapsed = workspace ? workspaceCollapsed : hubCollapsed;
  const toggleCollapsed = workspace ? toggleWorkspaceCollapsed : toggleHubCollapsed;
  const { features } = useProductExperience();
  const { user } = useDesignerAuth();
  const navigate = useNavigate();
  const { loadBlank } = useTemplateLoader();
  const relative = useRelativeTime();
  const [recent, setRecent] = useState<DesignerTemplateSummary[]>([]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [primaryRequest, setPrimaryRequest] = useState(0);
  const toggleRef = useRef(toggleCollapsed);
  toggleRef.current = toggleCollapsed;
  const permissionRequired = t('sidebar.explain.role');
  const denialHint = (permissions: readonly string[]) => {
    const denial = designerPermissionDenial(user, permissions);
    return t(denial === 'approval' ? 'sidebar.explain.approval' : denial === 'account' ? 'sidebar.explain.account' : 'sidebar.explain.role');
  };
  const denialAction = (permissions: readonly string[]) => {
    const denial = designerPermissionDenial(user, permissions);
    if (denial === 'account') return { label: t('sidebar.explain.accountAction'), href: accountPageUrl('subscription'), external: true };
    if (denial === 'approval') return { label: t('sidebar.explain.approvalAction'), href: '/pdf/migrations' };
    return undefined;
  };
  const canReadTemplates = hasDesignerPermission(user, designerPermissions.pdfTemplatesRead);

  // The three most recently edited saved documents, for the sidebar.
  useEffect(() => {
    if (!canReadTemplates) return;
    const controller = new AbortController();
    void listDesignerTemplates('', false, controller.signal)
      .then(result => setRecent(Array.isArray(result?.items) ? result.items.slice(0, 3) : []))
      .catch(() => setRecent([]));
    return () => controller.abort();
  }, [canReadTemplates]);

  // N opens "New PDF", ⌘\ / Ctrl+\ toggles the sidebar, ? lists the shortcuts.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.closest('.monaco-editor'))) return;
      if ((event.metaKey || event.ctrlKey) && event.key === '\\') {
        event.preventDefault();
        toggleRef.current();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
      } else if ((event.key === 'n' || event.key === 'N') && !workspace) {
        event.preventDefault();
        setPrimaryRequest(value => value + 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [workspace]);
  const migrationPermissions = [designerPermissions.migrationPdfExecute,
    migrationKindPermission('pdf', 'code', 'execute'), migrationKindPermission('pdf', 'viewer', 'execute'),
    migrationKindPermission('pdf', 'designer', 'execute'), designerPermissions.migrationReportExecute,
    migrationKindPermission('report', 'designer', 'execute')];
  const pdfViewerFeature = features.find(feature => feature.id === 'designer.pdf-viewer');
  const eInvoiceFeature = features.find(feature => feature.id === 'designer.e-invoice');

  const pdfSidebarItems: HubSidebarItem[] = [
    {
      path: '/pdf/create',
      label: t('pdfSidebar.createPdf'),
      icon: FiFilePlus,
      group: t('sidebar.groups.create'),
      disabled: !hasDesignerPermission(user, designerPermissions.pdfCreate),
      disabledReason: permissionRequired,
      // /pdf/create and /pdf/edit both land on the same route (?mode=code
      // just switches CreatePage's internal view), so pathname-only matching
      // would always highlight this item — check the query string too.
      isActive: (location) => location.pathname === '/pdf/create' && new URLSearchParams(location.search).get('mode') !== 'code',
    },
    {
      path: '/pdf/edit',
      label: t('pdfSidebar.editPdf'),
      icon: FiCode,
      group: t('sidebar.groups.create'),
      disabled: !hasDesignerPermission(user, designerPermissions.pdfEdit),
      disabledReason: permissionRequired,
      isActive: (location) => location.pathname === '/pdf/create' && new URLSearchParams(location.search).get('mode') === 'code',
    },
    { path: '/pdf/template', label: t('pdfSidebar.useTemplate'), icon: FiLayoutIcon, group: t('sidebar.groups.create'),
      disabled: !hasDesignerPermission(user, designerPermissions.pdfTemplatesRead), disabledReason: permissionRequired },
    { path: '/pdf/import', label: t('pdfSidebar.importPdf'), icon: FiUpload, group: t('sidebar.groups.files'),
      disabled: !hasDesignerPermission(user, designerPermissions.pdfImport), disabledReason: denialHint([designerPermissions.pdfImport]),
      disabledAction: denialAction([designerPermissions.pdfImport]) },
    { path: '/pdf/convert', label: t('pdfSidebar.convertToPdf'), icon: FiRefreshCw, group: t('sidebar.groups.files'),
      disabled: !hasDesignerPermission(user, designerPermissions.pdfConvert), disabledReason: permissionRequired },
    {
      path: '/pdf/viewer',
      label: t('pdfSidebar.pdfViewer'),
      icon: FiFileText,
      group: t('sidebar.groups.check'),
      badge: pdfViewerFeature ? <FeatureBadge feature={pdfViewerFeature} /> : undefined,
      disabled: (pdfViewerFeature ? !pdfViewerFeature.enabled : false)
        || !hasDesignerPermission(user, designerPermissions.pdfViewerRead),
      disabledReason: !hasDesignerPermission(user, designerPermissions.pdfViewerRead)
        ? permissionRequired
        : undefined,
    },
    {
      path: '/pdf/e-invoice',
      label: t('pdfSidebar.eInvoice'),
      icon: FiDollarSign,
      group: t('sidebar.groups.check'),
      badge: eInvoiceFeature ? <FeatureBadge feature={eInvoiceFeature} /> : undefined,
      disabled: (eInvoiceFeature ? !eInvoiceFeature.enabled : false)
        || !hasDesignerPermission(user, designerPermissions.pdfEInvoicesRead),
      disabledReason: !hasDesignerPermission(user, designerPermissions.pdfEInvoicesRead)
        ? denialHint([designerPermissions.pdfEInvoicesRead])
        : undefined,
      disabledAction: denialAction([designerPermissions.pdfEInvoicesRead]),
    },
    // Approval-locked users still reach the overview, where they can request access.
    { path: '/pdf/migrations', label: t('pdfSidebar.migrations'), icon: FiGitMerge, group: t('sidebar.groups.switch'),
      disabled: designerPermissionDenial(user, migrationPermissions) === 'role', disabledReason: denialHint(migrationPermissions) },
  ];

  const primary: HubSidebarPrimary = {
    label: t('sidebar.new.label'),
    shortcut: 'N',
    options: [
      { key: 'blank', label: t('sidebar.new.blank'), hint: t('sidebar.new.blankHint'), icon: FiFile,
        disabled: !hasDesignerPermission(user, designerPermissions.pdfCreate), onSelect: () => loadBlank() },
      { key: 'template', label: t('sidebar.new.template'), hint: t('sidebar.new.templateHint'), icon: FiLayoutIcon,
        disabled: !canReadTemplates, onSelect: () => navigate('/pdf/template?view=catalog') },
      { key: 'code', label: t('sidebar.new.code'), hint: t('sidebar.new.codeHint'), icon: FiCode,
        disabled: !hasDesignerPermission(user, designerPermissions.pdfEdit), onSelect: () => loadBlank('code') },
      { key: 'file', label: t('sidebar.new.file'), hint: t('sidebar.new.fileHint'), icon: FiUpload,
        disabled: !hasDesignerPermission(user, designerPermissions.pdfConvert) && !hasDesignerPermission(user, designerPermissions.pdfImport),
        onSelect: () => navigate(hasDesignerPermission(user, designerPermissions.pdfConvert) ? '/pdf/convert' : '/pdf/import') },
    ],
  };
  const recentSection = recent.length > 0 ? {
    title: t('sidebar.recent.title'),
    moreLabel: t('sidebar.recent.more'),
    moreHref: '/pdf/template?view=mine',
    items: recent.map(item => ({ id: item.id, label: item.name, hint: relative(item.updatedAt), href: `/pdf/create?templateId=${encodeURIComponent(item.id)}` })),
  } : undefined;

  return (
    <div className={`hub-layout${workspace ? ' hub-layout--pdf-workspace' : ''}`}>
      <AppHeader activePage="pdf" compact={workspace || location.pathname.startsWith('/pdf/viewer')} />
      <div className={`hub-layout-body${collapsed ? ' is-collapsed' : ''}`}>
        <HubSidebar
          items={pdfSidebarItems}
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          title="PVADP"
          primary={primary}
          primaryRequest={primaryRequest}
          recent={recentSection}
          onShowShortcuts={() => setShortcutsOpen(true)}
        />
        <main className="hub-layout-content">
          <Outlet />
        </main>
      </div>
      {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
};

export default PdfLayout;
