import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiFilePlus,
  FiCode,
  FiLayout as FiLayoutIcon,
  FiUpload,
  FiEye,
  FiFileText,
  FiGitMerge,
  FiDollarSign,
} from 'react-icons/fi';
import AppHeader from './AppHeader';
import HubSidebar, { type HubSidebarItem } from './HubSidebar';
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
  const permissionRequired = t('permissions.sidebarRequired');
  const denialHint = (permissions: readonly string[]) => {
    const denial = designerPermissionDenial(user, permissions);
    return t(denial === 'approval' ? 'permissions.approvalSidebar' : denial === 'account' ? 'permissions.accountSidebar' : 'permissions.sidebarRequired');
  };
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
      disabled: !hasDesignerPermission(user, designerPermissions.pdfEdit),
      disabledReason: permissionRequired,
      isActive: (location) => location.pathname === '/pdf/create' && new URLSearchParams(location.search).get('mode') === 'code',
    },
    { path: '/pdf/template', label: t('pdfSidebar.useTemplate'), icon: FiLayoutIcon,
      disabled: !hasDesignerPermission(user, designerPermissions.pdfTemplatesRead), disabledReason: permissionRequired },
    { path: '/pdf/import', label: t('pdfSidebar.importPdf'), icon: FiUpload,
      disabled: !hasDesignerPermission(user, designerPermissions.pdfImport), disabledReason: denialHint([designerPermissions.pdfImport]) },
    { path: '/pdf/convert', label: t('pdfSidebar.convertToPdf'), icon: FiEye,
      disabled: !hasDesignerPermission(user, designerPermissions.pdfConvert), disabledReason: permissionRequired },
    {
      path: '/pdf/viewer',
      label: t('pdfSidebar.pdfViewer'),
      icon: FiFileText,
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
      badge: eInvoiceFeature ? <FeatureBadge feature={eInvoiceFeature} /> : undefined,
      disabled: (eInvoiceFeature ? !eInvoiceFeature.enabled : false)
        || !hasDesignerPermission(user, designerPermissions.pdfEInvoicesRead),
      disabledReason: !hasDesignerPermission(user, designerPermissions.pdfEInvoicesRead)
        ? denialHint([designerPermissions.pdfEInvoicesRead])
        : undefined,
    },
    // Approval-locked users still reach the overview, where they can request access.
    { path: '/pdf/migrations', label: t('pdfSidebar.migrations'), icon: FiGitMerge,
      disabled: designerPermissionDenial(user, migrationPermissions) === 'role', disabledReason: denialHint(migrationPermissions) },
  ];

  return (
    <div className={`hub-layout${workspace ? ' hub-layout--pdf-workspace' : ''}`}>
      <AppHeader activePage="pdf" />
      <div className={`hub-layout-body${collapsed ? ' is-collapsed' : ''}`}>
        <HubSidebar items={pdfSidebarItems} collapsed={collapsed} onToggle={toggleCollapsed} />
        <main className="hub-layout-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PdfLayout;
