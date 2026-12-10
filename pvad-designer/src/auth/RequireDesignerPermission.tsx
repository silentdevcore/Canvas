import React from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import MigrationLockedPanel from '@/components/Migrations/MigrationLockedPanel';
import { migrationAreaForPermissions } from '@/components/Migrations/migrationAreas';
import { useDesignerAuth } from './DesignerAuthGate';
import { designerPermissionDenial, type DesignerPermission } from './designerPermissions';

const RequireDesignerPermission: React.FC<React.PropsWithChildren<{
  permission: DesignerPermission | readonly string[];
  /** Optional area-specific explanation shown instead of the generic restriction page. */
  renderLocked?: (denial: 'role' | 'account' | 'approval', permissions: readonly string[]) => React.ReactNode;
}>> = ({
  permission,
  renderLocked,
  children,
}) => {
  const { user } = useDesignerAuth();
  const { t } = useTranslation('common');
  const { search } = useLocation();
  const acceptedPermissions = typeof permission === 'string' ? [permission] : permission;
  const denial = designerPermissionDenial(user, acceptedPermissions);
  if (denial === null) return <>{children}</>;
  if (renderLocked) return <>{renderLocked(denial, acceptedPermissions)}</>;
  const migrationArea = denial === 'approval' ? migrationAreaForPermissions(acceptedPermissions, search) : undefined;
  if (migrationArea) return <MigrationLockedPanel area={migrationArea} />;
  const prefix = denial === 'role' ? 'required' : denial;

  return (
    <main className="designer-auth-state">
      <section>
        <p className="designer-auth-kicker">PVADE</p>
        <h1>{t(`permissions.${prefix}Title`)}</h1>
        <p>{t(`permissions.${prefix}Message`)}</p>
        <code>{acceptedPermissions.join(' | ')}</code>
      </section>
    </main>
  );
};

export default RequireDesignerPermission;
