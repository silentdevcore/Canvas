import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight, FiBookOpen, FiCode, FiEye, FiFileText, FiGrid, FiMonitor } from 'react-icons/fi';
import { designerDocumentationUrl } from '@/product/productMetadata';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { approvedMigrationFrameworks } from '@/auth/designerPermissions';
import { useMigrationApprovals } from '@/hooks/useMigrationApprovals';
import { useMigrationCatalog } from '@/hooks/useMigrationCatalog';
import MigrationApprovalControl, { MigrationStateBadge } from '@/components/Migrations/MigrationApprovalControl';
import MigrationDropZone from '@/components/Migrations/MigrationDropZone';
import MigrationHistoryList from '@/components/Migrations/MigrationHistoryList';
import {
  MIGRATION_AREAS, migrationAreaState, type MigrationAreaId, type MigrationScope,
} from '@/components/Migrations/migrationAreas';

const AREA_ICONS: Record<MigrationAreaId, React.ComponentType> = {
  pdfCode: FiCode, spreadsheetCode: FiGrid, reportDesigner: FiFileText, pdfViewer: FiEye, viewerApi: FiMonitor,
};
const VISIBLE_PROVIDERS = 6;

const MigrationHubPage: React.FC<{ scope: MigrationScope }> = ({ scope }) => {
  const { t } = useTranslation('migrations');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const approvals = useMigrationApprovals();
  const { providers, failed } = useMigrationCatalog();

  return (
    <div className="mig-hub">
      <div className="mig-hub-main">
        <header className="mig-hub-header">
          <p className="mig-kicker">{t('hub.kicker')}</p>
          <h1>{t('hub.title')}</h1>
          <p>{t('hub.description')}</p>
        </header>

        {approvals.error && <div className="mig-alert" role="alert">{t('approval.failed', { message: approvals.error })}</div>}
        {failed && <div className="mig-alert" role="status">{t('hub.catalogFailed')}</div>}

        <MigrationDropZone providers={providers} approvals={approvals} />

        <section className="mig-area-grid" aria-label={t('hub.areas')}>
          {MIGRATION_AREAS.filter(area => area.scope === scope).map(area => {
            const state = migrationAreaState(user, area, approvals.forArea(area.capability));
            const Icon = AREA_ICONS[area.id];
            const frameworks = providers === null ? null : providers.filter(area.catalog);
            const approved = approvedMigrationFrameworks(user, area.capability);
            const badge = state === 'available' && Array.isArray(approved) && frameworks
              ? t('approval.state.partial', { count: approved.length, total: frameworks.length }) : undefined;
            return (
              <article key={area.id} className={`mig-area mig-area--${state}`} aria-labelledby={`mig-area-${area.id}`}>
                <div className="mig-area-head">
                  <span className="mig-area-icon"><Icon /></span>
                  <MigrationStateBadge state={state} label={badge} />
                </div>
                <h2 id={`mig-area-${area.id}`}>{t(`areas.${area.id}.title`)}</h2>
                <p>{t(`areas.${area.id}.description`)}</p>
                {frameworks === null
                  ? <p className="mig-providers-loading">{t('hub.loadingProviders')}</p>
                  : frameworks.length > 0 && (
                    <div className="mig-providers">
                      <span className="mig-providers-count">{t('hub.providers', { count: frameworks.length })}</span>
                      <ul>
                        {frameworks.slice(0, VISIBLE_PROVIDERS).map(item => <li key={item.providerKey}>{item.displayName}</li>)}
                        {frameworks.length > VISIBLE_PROVIDERS && <li className="mig-providers-more">{t('hub.more', { count: frameworks.length - VISIBLE_PROVIDERS })}</li>}
                      </ul>
                    </div>
                  )}
                <div className="mig-area-footer">
                  {approvals.loading ? (
                    <p className="mig-approval-hint">{t('hub.loadingApprovals')}</p>
                  ) : (
                    <>
                      <MigrationApprovalControl area={area} state={state} approvals={approvals} frameworks={frameworks} />
                      {!area.route && <p className="mig-approval-hint">{t('hub.apiOnly')}</p>}
                      {state === 'available' && area.route && (
                        <button type="button" className="mig-btn mig-btn--primary mig-area-open" onClick={() => navigate(area.route!)}>
                          {t('hub.open')}<FiArrowRight aria-hidden="true" />
                        </button>
                      )}
                      {area.docsAnchor && (
                        <a
                          className="mig-btn mig-area-open"
                          href={`${designerDocumentationUrl.replace(/\/$/, '')}/#${area.docsAnchor}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FiBookOpen aria-hidden="true" />{t('hub.docs')}
                        </a>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <MigrationHistoryList scope={scope} providers={providers} />

        <section className="mig-how" aria-labelledby="mig-how-title">
          <h2 id="mig-how-title">{t('hub.howTitle')}</h2>
          <ol>
            <li><strong>{t('hub.how.request.title')}</strong><span>{t('hub.how.request.text')}</span></li>
            <li><strong>{t('hub.how.review.title')}</strong><span>{t('hub.how.review.text')}</span></li>
            <li><strong>{t('hub.how.use.title')}</strong><span>{t('hub.how.use.text')}</span></li>
          </ol>
        </section>
      </div>
    </div>
  );
};

export default MigrationHubPage;
