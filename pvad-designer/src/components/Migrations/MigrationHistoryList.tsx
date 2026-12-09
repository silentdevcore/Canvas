import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiClock, FiTrash2 } from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import type { MigrationCatalogProvider } from '@/hooks/useMigrationCatalog';
import {
  readMigrationHistory, removeMigrationHistoryEntry, removeMigrationHistoryWhere, type MigrationHistoryEntry,
} from '@/features/migrations/migrationHistory';
import { handOverMigrationSource, migrationWorkspaceUrl } from '@/features/migrations/sourceHandoff';
import { areaForCapability, frameworkAccess, type MigrationScope } from './migrationAreas';

interface Props {
  scope: MigrationScope;
  providers: MigrationCatalogProvider[] | null;
}

/** Recent migrations of this browser for the PVADP or PVADS overview. */
const MigrationHistoryList: React.FC<Props> = ({ scope, providers }) => {
  const { t, i18n } = useTranslation('migrations');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const [entries, setEntries] = useState<MigrationHistoryEntry[]>(() =>
    readMigrationHistory(user.id, user.activeOrganizationId));
  const visible = entries.filter(entry => areaForCapability(entry.capability)?.scope === scope);
  const when = (value: string) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

  const open = (entry: MigrationHistoryEntry) => {
    const area = areaForCapability(entry.capability);
    if (!area?.route || entry.source === null) return;
    try {
      handOverMigrationSource({ provider: entry.provider, fileName: entry.fileName, text: entry.source });
    } catch {
      // The workspace still opens with the framework preselected.
    }
    navigate(migrationWorkspaceUrl(area.route, entry.provider));
  };

  return (
    <section className="mig-history" aria-labelledby="mig-history-title">
      <div className="mig-history-head">
        <div>
          <h2 id="mig-history-title">{t('history.title')}</h2>
          <p>{t('history.note')}</p>
        </div>
        {visible.length > 0 && (
          <button
            type="button"
            className="mig-link-btn"
            onClick={() => setEntries(removeMigrationHistoryWhere(user.id, user.activeOrganizationId,
              // Entries of the other overview (PVADP/PVADS) stay.
              entry => areaForCapability(entry.capability)?.scope === scope))}
          >
            {t('history.clear')}
          </button>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="mig-history-empty">{t('history.empty')}</p>
      ) : (
        <ul className="mig-history-list">
          {visible.map(entry => {
            const area = areaForCapability(entry.capability);
            const provider = providers?.find(item => item.providerKey === entry.provider
              && `migration.${item.domain}.${item.kind}` === entry.capability);
            const access = provider && area ? frameworkAccess(user, provider, area.capability) : null;
            const disabledReason = entry.source === null ? t('history.noSource')
              : providers && access !== 'allowed' ? t('history.unavailable') : null;
            return (
              <li key={entry.id}>
                <FiClock className="mig-history-icon" aria-hidden="true" />
                <div className="mig-history-main">
                  <strong>{entry.fileName ?? t('drop.pasted')}</strong>
                  <span>{entry.providerName}{area && ` · ${t(`areas.${area.id}.title`)}`} · {when(entry.at)}</span>
                </div>
                <span className="mig-history-result">
                  {t('history.result', { converted: entry.converted, review: entry.review, missing: entry.missing })}
                </span>
                <div className="mig-history-actions">
                  <button
                    type="button"
                    className="mig-btn"
                    disabled={!!disabledReason || !providers}
                    title={disabledReason ?? undefined}
                    onClick={() => open(entry)}
                  >
                    {t('history.open')}
                  </button>
                  <button
                    type="button"
                    className="mig-icon-btn"
                    aria-label={t('history.remove', { name: entry.fileName ?? t('drop.pasted') })}
                    onClick={() => setEntries(removeMigrationHistoryEntry(user.id, user.activeOrganizationId, entry.id))}
                  >
                    <FiTrash2 aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default MigrationHistoryList;
