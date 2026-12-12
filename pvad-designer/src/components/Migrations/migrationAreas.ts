import type { DesignerUser } from '@/auth/designerAuth';
import {
  designerPermissionDenial, designerPermissions, hasAccountCapability, migrationFrameworkAllowed, migrationKindPermission,
  migrationProviderPermission,
} from '@/auth/designerPermissions';
import type { MigrationApproval } from '@/services/migrationApprovalsApi';

export type MigrationAreaId = 'pdfCode' | 'spreadsheetCode' | 'reportDesigner' | 'pdfViewer' | 'viewerApi';

export type MigrationScope = 'pdf' | 'spreadsheet';

export interface MigrationArea {
  id: MigrationAreaId;
  /** Sidebar (PVADP or PVADS) whose Migration overview lists the area. */
  scope: MigrationScope;
  /** Account capability the manufacturer admin approves. */
  capability: string;
  /** Role permissions that open the workspace (any of them). */
  permissions: readonly string[];
  /** Designer workspace; areas without one are used through the API and SDK only. */
  route?: string;
  /** Anchor of the area's guide on the documentation site. */
  docsAnchor?: string;
  /** Catalog entries shown as providers on the card. */
  catalog: (provider: { domain: string; kind: string; providerKey: string }) => boolean;
}

export const MIGRATION_AREAS: readonly MigrationArea[] = [
  {
    id: 'pdfCode', scope: 'pdf', capability: 'migration.pdf.code', route: '/pdf/migrations/code',
    permissions: [designerPermissions.migrationPdfExecute, migrationKindPermission('pdf', 'code', 'execute')],
    catalog: p => p.domain === 'pdf' && p.kind === 'code',
  },
  {
    id: 'spreadsheetCode', scope: 'spreadsheet', capability: 'migration.spreadsheet.code', route: '/spreadsheet/migrations/code',
    permissions: [designerPermissions.migrationSpreadsheetExecute, migrationKindPermission('spreadsheet', 'code', 'execute')],
    catalog: p => p.domain === 'spreadsheet' && p.kind === 'code',
  },
  {
    id: 'reportDesigner', scope: 'pdf', capability: 'migration.report.designer', route: '/pdf/migrations/designer',
    permissions: [designerPermissions.migrationReportExecute, migrationKindPermission('report', 'designer', 'execute')],
    catalog: p => p.domain === 'report' && p.kind === 'designer',
  },
  {
    // The Viewer card opens the Designer conversion of Nutrient Viewer
    // projects, which runs under the PDF designer capability.
    id: 'pdfViewer', scope: 'pdf', capability: 'migration.pdf.designer', route: '/pdf/migrations/designer?provider=nutrient-viewer',
    permissions: [migrationKindPermission('pdf', 'designer', 'execute')],
    catalog: p => p.domain === 'pdf' && p.kind === 'designer',
  },
  {
    // Nutrient Viewer code → PVAD Viewer package. Licensed separately and only available via API/SDK.
    id: 'viewerApi', scope: 'pdf', capability: 'migration.pdf.viewer', docsAnchor: 'nutrient-viewer-migration',
    permissions: [migrationKindPermission('pdf', 'viewer', 'execute')],
    catalog: p => p.domain === 'pdf' && p.kind === 'viewer',
  },
];

export type MigrationAreaState =
  | 'available'      // role and account allow it (all or some frameworks)
  | 'approvedReload' // approved on the server, session still has the old rights
  | 'pending'
  | 'declined'
  | 'locked'         // approval needed, nothing requested yet
  | 'noRole';        // the organization role does not include it

/** State of an area from role, account rights and the newest request per framework. */
export function migrationAreaState(user: DesignerUser, area: MigrationArea, approvals: readonly MigrationApproval[] = []): MigrationAreaState {
  const denial = designerPermissionDenial(user, area.permissions);
  if (denial === 'role') return 'noRole';
  if (denial === null && hasAccountCapability(user, area.capability)) return 'available';
  if (approvals.some(item => item.status === 'approved' && !migrationFrameworkAllowed(user, area.capability, item.provider))) return 'approvedReload';
  if (approvals.some(item => item.status === 'pending')) return 'pending';
  if (approvals.some(item => item.status === 'declined')) return 'declined';
  return 'locked';
}

/** Finds the area a locked route belongs to from the permissions it requires. */
export function migrationAreaForPermissions(permissions: readonly string[], search = ''): MigrationArea | undefined {
  if (/provider=nutrient-viewer/.test(search)) return MIGRATION_AREAS.find(area => area.id === 'pdfViewer');
  return MIGRATION_AREAS.find(area => area.permissions.some(permission => permissions.includes(permission)));
}

export type FrameworkAccess = 'allowed' | 'pending' | 'request' | 'noRole';

/** Whether a user can migrate from one framework now, has asked for it, may ask, or lacks the role. */
export function frameworkAccess(
  user: DesignerUser,
  provider: { providerKey: string; domain: string; requiredPermission?: string },
  capability: string,
  approvals: readonly MigrationApproval[] = [],
): FrameworkAccess {
  const permissions = [
    ...(provider.requiredPermission ? [provider.requiredPermission] : []),
    migrationProviderPermission(provider.domain as 'pdf' | 'spreadsheet' | 'report', provider.providerKey),
  ];
  if (!permissions.some(permission => user.permissions.includes(permission))) return 'noRole';
  if (designerPermissionDenial(user, permissions) === null && migrationFrameworkAllowed(user, capability, provider.providerKey)) return 'allowed';
  return approvals.some(item => item.provider === provider.providerKey && item.status === 'pending') ? 'pending' : 'request';
}

export const areaForCapability = (capability: string): MigrationArea | undefined =>
  MIGRATION_AREAS.find(area => area.capability === capability);
