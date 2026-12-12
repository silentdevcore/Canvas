import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { useMigrationApprovals } from '@/hooks/useMigrationApprovals';
import { useMigrationCatalog } from '@/hooks/useMigrationCatalog';
import MigrationApprovalControl, { MigrationStateBadge } from './MigrationApprovalControl';
import { migrationAreaState, type MigrationArea } from './migrationAreas';

/** Replaces the dead-end "approval required" page of a locked Migration route. */
const MigrationLockedPanel: React.FC<{ area: MigrationArea }> = ({ area }) => {
  const { t } = useTranslation('migrations');
  const { user } = useDesignerAuth();
  const approvals = useMigrationApprovals();
  const { providers } = useMigrationCatalog();
  const [search] = useSearchParams();
  const state = migrationAreaState(user, area, approvals.forArea(area.capability));
  const frameworks = providers === null ? null : providers.filter(area.catalog);

  return (
    <main className="designer-auth-state mig-locked">
      <section>
        <p className="designer-auth-kicker">{t('hub.kicker')}</p>
        <h1>{t('approval.lockedTitle', { area: t(`areas.${area.id}.title`) })}</h1>
        <p>{t('approval.lockedMessage')}</p>
        <MigrationStateBadge state={state} />
        {approvals.error && <div className="mig-alert" role="alert">{t('approval.failed', { message: approvals.error })}</div>}
        {approvals.loading
          ? <p className="mig-approval-hint">{t('hub.loadingApprovals')}</p>
          : <MigrationApprovalControl area={area} state={state} approvals={approvals} frameworks={frameworks}
              initialProvider={search.get('provider') ?? undefined} />}
        <Link className="mig-locked-back" to={`/${area.scope}/migrations`}>{t('approval.backToOverview')}</Link>
      </section>
    </main>
  );
};

export default MigrationLockedPanel;
