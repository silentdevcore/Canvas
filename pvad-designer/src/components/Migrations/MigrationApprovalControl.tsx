import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheckCircle, FiClock, FiLock, FiRefreshCw, FiSend, FiSlash, FiXCircle } from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { approvedMigrationFrameworks, migrationFrameworkAllowed } from '@/auth/designerPermissions';
import { approvalKey, type MigrationApprovalsState } from '@/hooks/useMigrationApprovals';
import type { MigrationCatalogProvider } from '@/hooks/useMigrationCatalog';
import type { MigrationArea, MigrationAreaState } from './migrationAreas';

interface Props {
  area: MigrationArea;
  state: MigrationAreaState;
  approvals: MigrationApprovalsState;
  /** Frameworks of the area from the catalog; null while loading. */
  frameworks: MigrationCatalogProvider[] | null;
  /** Framework to preselect, e.g. from a locked workspace URL. */
  initialProvider?: string;
}

const STATE_ICONS: Record<MigrationAreaState, React.ComponentType> = {
  available: FiCheckCircle, approvedReload: FiCheckCircle, pending: FiClock,
  declined: FiXCircle, locked: FiLock, noRole: FiSlash,
};

export const MigrationStateBadge: React.FC<{ state: MigrationAreaState; label?: string }> = ({ state, label }) => {
  const { t } = useTranslation('migrations');
  const Icon = STATE_ICONS[state];
  return <span className={`mig-badge mig-badge--${state}`}><Icon aria-hidden="true" />{label ?? t(`approval.state.${state}`)}</span>;
};

/** Approved frameworks, open requests and the request form of one Migration area. */
const MigrationApprovalControl: React.FC<Props> = ({ area, state, approvals, frameworks, initialProvider }) => {
  const { t, i18n } = useTranslation('migrations');
  const { user, refreshUser } = useDesignerAuth();
  const [composing, setComposing] = useState(false);
  const [provider, setProvider] = useState(initialProvider ?? '');
  const [message, setMessage] = useState('');
  const frameworkId = useId();
  const messageId = useId();
  const date = (value: string | null | undefined) => value
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(value)) : '';

  if (state === 'noRole') return <p className="mig-approval-hint">{t('approval.noRoleHint')}</p>;

  const approved = approvedMigrationFrameworks(user, area.capability);
  const nameOf = (key: string) => frameworks?.find(item => item.providerKey === key)?.displayName ?? key;
  const requests = approvals.forArea(area.capability)
    .filter(item => item.status !== 'cancelled' && !(item.status === 'approved' && migrationFrameworkAllowed(user, area.capability, item.provider)))
    .sort((a, b) => a.providerName.localeCompare(b.providerName));
  const blocked = new Set(requests.filter(item => item.status === 'pending' || item.status === 'approved').map(item => item.provider));
  const requestable = (frameworks ?? []).filter(item =>
    !migrationFrameworkAllowed(user, area.capability, item.providerKey) && !blocked.has(item.providerKey));
  const selected = requestable.some(item => item.providerKey === provider) ? provider : requestable[0]?.providerKey ?? '';
  const busy = approvals.busyKey === approvalKey(area.capability, selected);

  return (
    <div className="mig-approval">
      {approved === 'all' && state === 'available' && <p className="mig-approval-hint">{t('approval.allFrameworks')}</p>}
      {Array.isArray(approved) && approved.length > 0 && (
        <p className="mig-approval-hint">{t('approval.approvedFrameworks', { names: approved.map(nameOf).join(', ') })}</p>
      )}
      {state === 'locked' && requests.length === 0 && !composing && <p className="mig-approval-hint">{t('approval.lockedHint')}</p>}

      {requests.length > 0 && (
        <ul className="mig-requests" aria-label={t('approval.requests')}>
          {requests.map(item => (
            <li key={item.id}>
              <span className="mig-request-name">{item.providerName}</span>
              <span className={`mig-request-status mig-request-status--${item.status}`}>
                {item.status === 'pending'
                  ? (item.requestedByMe ? t('approval.requestedOn', { date: date(item.requestedAt) }) : t('approval.requestedByColleague', { date: date(item.requestedAt) }))
                  : item.status === 'declined' ? t('approval.declinedOn', { date: date(item.decidedAt) })
                    : t('approval.approvedOn', { date: date(item.decidedAt) })}
                {item.status === 'declined' && item.decisionNote && <em> {t('approval.note', { note: item.decisionNote })}</em>}
              </span>
              {item.status === 'pending' && item.requestedByMe && (
                <button type="button" className="mig-link-btn" disabled={approvals.busyKey === approvalKey(item.capability, item.provider)}
                  onClick={() => { void approvals.cancel(item); }}>
                  {t('approval.withdraw')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {state === 'approvedReload' && (
        <>
          <p className="mig-approval-hint">{t('approval.approvedHint')}</p>
          <button type="button" className="mig-btn mig-btn--primary" onClick={() => { void refreshUser().catch(() => window.location.reload()); }}>
            <FiRefreshCw aria-hidden="true" />{t('approval.reload')}
          </button>
        </>
      )}

      {composing ? (
        <form
          className="mig-approval-form"
          onSubmit={async event => {
            event.preventDefault();
            if (selected && await approvals.request(area.capability, selected, message)) { setComposing(false); setMessage(''); }
          }}
        >
          <label htmlFor={frameworkId}>{t('approval.framework')}</label>
          <select id={frameworkId} value={selected} onChange={event => setProvider(event.target.value)}>
            {requestable.map(item => <option key={item.providerKey} value={item.providerKey}>{item.displayName}</option>)}
          </select>
          <label htmlFor={messageId}>{t('approval.messageLabel')}</label>
          <textarea
            id={messageId} value={message} maxLength={2000} rows={3}
            placeholder={t('approval.messagePlaceholder')} onChange={event => setMessage(event.target.value)}
          />
          <div className="mig-approval-actions">
            <button type="submit" className="mig-btn mig-btn--primary" disabled={busy || !selected}>
              <FiSend aria-hidden="true" />{busy ? t('approval.sending') : t('approval.send')}
            </button>
            <button type="button" className="mig-btn" onClick={() => setComposing(false)} disabled={busy}>{t('approval.cancel')}</button>
          </div>
        </form>
      ) : requestable.length > 0 && (
        <button
          type="button"
          className={`mig-btn${state === 'available' ? '' : ' mig-btn--primary'}`}
          onClick={() => setComposing(true)}
        >
          <FiSend aria-hidden="true" />{state === 'available' ? t('approval.requestMore') : t('approval.request')}
        </button>
      )}
    </div>
  );
};

export default MigrationApprovalControl;
