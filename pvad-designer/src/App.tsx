import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import IndexPage from '@/pages/IndexPage';
import TemplatePage from '@/pages/TemplatePage';
import CreatePage from '@/pages/CreatePage';
import DocsPage from '@/pages/DocsPage';
import MigrationsPage from '@/pages/MigrationsPage';
import MigrationHubPage from '@/pages/MigrationHubPage';
import ImporterPage from '@/pages/ImporterPage';
import ConvertToPdfPage from '@/pages/ConvertToPdfPage';
import SpreadsheetImportPage from '@/pages/SpreadsheetImportPage';
import SpreadsheetFromDataPage from '@/pages/SpreadsheetFromDataPage';
import PdfLayout from '@/components/Layout/PdfLayout';
import SpreadsheetLayout from '@/components/Layout/SpreadsheetLayout';
import LocaleProvider from '@/components/Layout/LocaleProvider';
import DesignerAuthGate from '@/auth/DesignerAuthGate';
import ProductExperienceProvider from '@/product/ProductExperienceProvider';
import RequireDesignerPermission from '@/auth/RequireDesignerPermission';
import { designerPermissions, migrationKindPermission } from '@/auth/designerPermissions';
import StatusPage from '@/components/StatusPage';
import NativeProjectLaunchPage from '@/native/NativeProjectLaunchPage';

const PdfViewerPage = React.lazy(() => import('@/features/pdf-viewer/PdfViewerPage'));
const EInvoicePage = React.lazy(() => import('@/features/e-invoice/EInvoicePage'));
const EInvoiceHubPage = React.lazy(() => import('@/features/e-invoice/EInvoiceHubPage'));
const EInvoiceCheckPage = React.lazy(() => import('@/features/e-invoice/EInvoiceCheckPage'));
const EInvoiceAttachPage = React.lazy(() => import('@/features/e-invoice/EInvoiceAttachPage'));
const EInvoiceLocked = React.lazy(() => import('@/features/e-invoice/EInvoiceLocked'));
const SpreadsheetEditorPage = React.lazy(() => import('@/pages/SpreadsheetEditorPage'));
const visualParityEnabled = typeof __PVAD_VISUAL_PARITY_ENABLED__ !== 'undefined'
  && __PVAD_VISUAL_PARITY_ENABLED__;
const VisualParityPage = visualParityEnabled
  ? React.lazy(() => import('@/pages/VisualParityPage'))
  : null;

const PdfCreateRoute: React.FC = () => {
  const location = useLocation();
  const permission = new URLSearchParams(location.search).get('mode') === 'code'
    ? designerPermissions.pdfEdit
    : designerPermissions.pdfCreate;
  return (
    <RequireDesignerPermission permission={permission}>
      <CreatePage />
    </RequireDesignerPermission>
  );
};

const LegacyPdfViewerRedirect: React.FC = () => {
  const location = useLocation();
  return <Navigate to={{ pathname: '/pdf/viewer', search: location.search, hash: location.hash }} replace />;
};

const App: React.FC = () => {
  const currentLocation = useLocation();
  if (currentLocation.pathname === '/open-project') {
    return <LocaleProvider><NativeProjectLaunchPage /></LocaleProvider>;
  }
  if (visualParityEnabled && VisualParityPage && location.pathname === '/__visual-parity') {
    return (
      <LocaleProvider>
        <Suspense fallback={null}><VisualParityPage /></Suspense>
      </LocaleProvider>
    );
  }

  return (
    <LocaleProvider>
    <DesignerAuthGate>
      <ProductExperienceProvider>
      <Routes>
      <Route path="/" element={<IndexPage />} />
      <Route path="/docs" element={<DocsPage />} />

      <Route path="/pdf" element={(
        <RequireDesignerPermission permission={designerPermissions.pdfAccess}>
          <PdfLayout />
        </RequireDesignerPermission>
      )}>
        <Route index element={<Navigate to="template" replace />} />
        <Route path="create" element={<PdfCreateRoute />} />
        <Route path="edit" element={<Navigate to="/pdf/create?mode=code" replace />} />
        <Route path="template" element={(
          <RequireDesignerPermission permission={designerPermissions.pdfTemplatesRead}>
            <TemplatePage />
          </RequireDesignerPermission>
        )} />
        <Route path="import" element={(
          <RequireDesignerPermission permission={designerPermissions.pdfImport}>
            <ImporterPage />
          </RequireDesignerPermission>
        )} />
        <Route path="convert" element={(
          <RequireDesignerPermission permission={designerPermissions.pdfConvert}>
            <ConvertToPdfPage />
          </RequireDesignerPermission>
        )} />
        <Route
          path="viewer"
          element={(
            <RequireDesignerPermission permission={designerPermissions.pdfViewerRead}>
              <Suspense fallback={<div className="route-loading">Loading PDF viewer...</div>}>
                <PdfViewerPage />
              </Suspense>
            </RequireDesignerPermission>
          )}
        />
        {([
          ['e-invoice', designerPermissions.pdfEInvoicesRead, <EInvoiceHubPage />],
          ['e-invoice/create', designerPermissions.pdfEInvoicesRead, <EInvoicePage />],
          ['e-invoice/check', designerPermissions.pdfEInvoicesRead, <EInvoiceCheckPage />],
          ['e-invoice/attach', designerPermissions.pdfEInvoicesAttach, <EInvoiceAttachPage />],
        ] as const).map(([path, permission, page]) => (
          <Route
            key={path}
            path={path}
            element={(
              <Suspense fallback={<div className="route-loading">Loading electronic invoice...</div>}>
                <RequireDesignerPermission
                  permission={permission}
                  renderLocked={(denial, permissions) => <EInvoiceLocked denial={denial} permissions={permissions} />}
                >
                  {page}
                </RequireDesignerPermission>
              </Suspense>
            )}
          />
        ))}
        {/* Distinct `key` per route forces a fresh MigrationsPage instance so each
            sub-tab is its own view (no cross-route state bleed). */}
        <Route path="migrations" element={<MigrationHubPage scope="pdf" />} />
        <Route path="migrations/code" element={(
          <RequireDesignerPermission permission={[designerPermissions.migrationPdfExecute, migrationKindPermission('pdf', 'code', 'execute')]}>
            <MigrationsPage key="pdf-code" mode="code" codeKind="pdf" />
          </RequireDesignerPermission>
        )} />
        <Route path="migrations/viewer" element={(
          <Navigate to="/pdf/migrations/designer?provider=nutrient-viewer" replace />
        )} />
        <Route path="migrations/designer" element={(
          <RequireDesignerPermission permission={[
            designerPermissions.migrationReportExecute,
            migrationKindPermission('report', 'designer', 'execute'),
            migrationKindPermission('pdf', 'designer', 'execute'),
          ]}>
            <MigrationsPage key="report-designer" mode="designer" />
          </RequireDesignerPermission>
        )} />
      </Route>

      <Route path="/spreadsheet" element={(
        <RequireDesignerPermission permission={designerPermissions.spreadsheetAccess}>
          <SpreadsheetLayout />
        </RequireDesignerPermission>
      )}>
        <Route index element={<Navigate to="create" replace />} />
        <Route
          path="create"
          element={(
            <RequireDesignerPermission permission={designerPermissions.spreadsheetCreate}>
              <Suspense fallback={<div className="route-loading">Loading spreadsheet...</div>}>
                <SpreadsheetEditorPage />
              </Suspense>
            </RequireDesignerPermission>
          )}
        />
        <Route path="edit" element={(
          <RequireDesignerPermission permission={designerPermissions.spreadsheetEdit}>
            <SpreadsheetImportPage variant="edit" />
          </RequireDesignerPermission>
        )} />
        <Route path="import" element={(
          <RequireDesignerPermission permission={designerPermissions.spreadsheetImport}>
            <SpreadsheetImportPage variant="import" />
          </RequireDesignerPermission>
        )} />
        <Route path="convert" element={(
          <RequireDesignerPermission permission={designerPermissions.spreadsheetCreate}>
            <SpreadsheetFromDataPage />
          </RequireDesignerPermission>
        )} />
        <Route path="migrations" element={<MigrationHubPage scope="spreadsheet" />} />
        <Route path="migrations/code" element={(
          <RequireDesignerPermission permission={[designerPermissions.migrationSpreadsheetExecute, migrationKindPermission('spreadsheet', 'code', 'execute')]}>
            <MigrationsPage key="spreadsheet-code" mode="code" codeKind="spreadsheet" />
          </RequireDesignerPermission>
        )} />
      </Route>

      {/* Back-compat redirects from the old flat route tree */}
      <Route path="/template" element={<Navigate to="/pdf/template" replace />} />
      <Route path="/create" element={<Navigate to="/pdf/create" replace />} />
      <Route path="/importer" element={<Navigate to="/pdf/import" replace />} />
      <Route path="/pdf-viewer" element={<LegacyPdfViewerRedirect />} />
      <Route path="/migrations" element={<Navigate to="/pdf/migrations" replace />} />
      <Route path="/migrations/pdf" element={<Navigate to="/pdf/migrations/code" replace />} />
      <Route path="/migrations/pdf/code" element={<Navigate to="/pdf/migrations/code" replace />} />
      <Route path="/report" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/report/migrations" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/report/migrations/designer" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/pdf/designer" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/pdf/viewer" element={<Navigate to="/pdf/migrations/viewer" replace />} />
      <Route path="/migrations/spreadsheet" element={<Navigate to="/spreadsheet/migrations/code" replace />} />
      <Route path="/migrations/spreadsheet/code" element={<Navigate to="/spreadsheet/migrations/code" replace />} />
      <Route path="/migrations/spreadsheet/datasource" element={<Navigate to="/spreadsheet/import" replace />} />
      <Route path="/migrations/code" element={<Navigate to="/pdf/migrations/code" replace />} />
      <Route path="/migrations/code/pdf" element={<Navigate to="/pdf/migrations/code" replace />} />
      <Route path="/migrations/code/spreadsheet" element={<Navigate to="/spreadsheet/migrations/code" replace />} />
      <Route path="/migrations/designer" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/report" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/report/designer" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/format" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/format/designer" element={<Navigate to="/pdf/migrations/designer" replace />} />
      <Route path="/migrations/format/spreadsheet" element={<Navigate to="/spreadsheet/import" replace />} />
      <Route path="/migrations/format/documents" element={<Navigate to="/pdf/import" replace />} />
      <Route path="*" element={<StatusPage statusKey="notFound" />} />
      </Routes>
      </ProductExperienceProvider>
    </DesignerAuthGate>
    </LocaleProvider>
  );
};

export default App;
