/**
 * What a user without the e-invoice right sees: what the area does, why it is closed for them,
 * and where to go next. The technical permission name stays available, but folded away.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiExternalLink, FiEye, FiLock } from 'react-icons/fi';
import { accountPageUrl } from '@/auth/designerAuth';

const EInvoiceLocked: React.FC<{ denial: 'role' | 'account' | 'approval'; permissions: readonly string[] }> = ({
  denial,
  permissions,
}) => {
  const { t } = useTranslation('eInvoice');
  const reason = denial === 'account' ? 'account' : 'role';
  return (
    <div className="einv-page" data-testid="einvoice-locked" data-denial={denial}>
      <section className="einv-locked">
        <span className="einv-locked-icon"><FiLock aria-hidden="true" /></span>
        <h1>{t(`locked.${reason}.title`)}</h1>
        <p>{t('locked.what')}</p>
        <p>{t(`locked.${reason}.why`)}</p>
        <div className="einv-locked-actions">
          {reason === 'account' && (
            <a className="einv-btn einv-btn-primary" href={accountPageUrl('subscription')}>
              <FiExternalLink aria-hidden="true" />
              {t('locked.account.action')}
            </a>
          )}
          <Link className="einv-btn einv-btn-secondary" to="/pdf/viewer">
            <FiEye aria-hidden="true" />
            {t('locked.viewer')}
          </Link>
        </div>
        <details className="einv-locked-tech">
          <summary>{t('locked.technical')}</summary>
          <code>{permissions.join(' | ')}</code>
        </details>
      </section>
    </div>
  );
};

export default EInvoiceLocked;
