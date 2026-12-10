import React, { useEffect, useRef } from 'react';
import { FiBell, FiCheck, FiExternalLink, FiFlag, FiX } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import {
  designerBuildTime,
  designerCommit,
  designerDocumentationUrl,
  designerVersion,
} from './productMetadata';
import FeatureBadge from './FeatureBadge';
import { useProductExperience, type ProductPanel } from './ProductExperienceProvider';
import { accountPageUrl } from '@/auth/designerAuth';

interface ProductExperiencePanelProps {
  panel: ProductPanel;
  selectedVersion?: string;
  onSelectVersion: (version: string) => void;
}

const ProductExperiencePanel: React.FC<ProductExperiencePanelProps> = ({
  panel,
  selectedVersion,
  onSelectVersion,
}) => {
  const { t, i18n } = useTranslation('common');
  const {
    closePanel,
    dismissNotification,
    features,
    markAllRead,
    markNotificationRead,
    markReleaseRead,
    notifications,
    openPanel,
    readVersions,
    releases,
    setFeaturePreference,
  } = useProductExperience();
  const panelRef = useRef<HTMLElement>(null);
  const release = releases.find(item => item.version === selectedVersion) ?? releases[0];

  useEffect(() => {
    panelRef.current?.focus();
    const handleKeyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePanel();
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )];
      if (focusable.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyboard);
    return () => document.removeEventListener('keydown', handleKeyboard);
  }, [closePanel]);

  useEffect(() => {
    if (panel === 'releases' && release)
      void markReleaseRead(release.version);
  }, [markReleaseRead, panel, release]);

  const title = panel === 'releases'
    ? t('productExperience.whatsNew')
    : panel === 'features'
      ? t('productExperience.experimentalFeatures')
      : t('productExperience.notifications');

  return (
    <div className="pvad-product-overlay" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget) closePanel();
    }}>
      <aside
        className="pvad-product-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={panelRef}
      >
        <header>
          <span className="pvad-product-panel-icon" aria-hidden="true">
            {panel === 'releases' ? <FiFlag /> : <FiBell />}
          </span>
          <div><small>PVADE {designerVersion}</small><h2>{title}</h2></div>
          <button type="button" onClick={closePanel} aria-label={t('productExperience.close')}>
            <FiX />
          </button>
        </header>

        {panel === 'releases' && release && (
          <div className="pvad-product-panel-body">
            <div className="pvad-release-selector" role="tablist" aria-label={t('productExperience.designerReleases')}>
              {releases.map(item => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={item.version === release.version}
                  className={item.version === release.version ? 'is-active' : ''}
                  key={item.version}
                  onClick={() => onSelectVersion(item.version)}
                >
                  <span>v{item.version}</span>
                  {!readVersions.has(item.version) && <i aria-label={t('productExperience.unreadRelease')} />}
                </button>
              ))}
            </div>
            <article className="pvad-release-notes">
              <div className="pvad-release-heading">
                <span className={`pvad-release-channel is-${release.channel}`}>
                  {t(`productExperience.maturity.${release.channel}`)}
                </span>
                <time dateTime={release.publishedAt}>
                  {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(`${release.publishedAt}T00:00:00Z`))}
                </time>
              </div>
              <h3>{release.title}</h3>
              <p>{release.summary}</p>
              {Object.entries(release.changes).map(([category, entries]) =>
                entries.length > 0 && (
                  <section key={category}>
                    <h4>{t(`productExperience.changeCategories.${category}`)}</h4>
                    <ul>{entries.map(entry => <li key={entry}>{entry}</li>)}</ul>
                  </section>
                ))}
              <a
                href={`${designerDocumentationUrl}${release.documentationPath}`}
                target="_blank"
                rel="noreferrer"
              >
                {t('productExperience.openDocumentation')} <FiExternalLink />
              </a>
              {release.migrationPath && <a
                href={`${designerDocumentationUrl}${release.migrationPath}`}
                target="_blank" rel="noreferrer"
              >{t('productExperience.migrationGuide')} <FiExternalLink /></a>}
              <footer>
                {t('productExperience.build')} {designerCommit} · {new Date(designerBuildTime).toLocaleString(i18n.language)}
              </footer>
            </article>
          </div>
        )}

        {panel === 'features' && (
          <div className="pvad-product-panel-list">
            <p className="pvad-panel-intro">{t('productExperience.featuresIntro')}</p>
            {features.map(feature => (
              <article key={feature.id} className="pvad-feature-setting">
                <div>
                  <span className="pvad-feature-title">
                    <strong>{t(feature.titleKey, { defaultValue: feature.fallbackTitle })}</strong>
                    <FeatureBadge feature={feature} />
                  </span>
                  <p>{t(feature.descriptionKey, { defaultValue: feature.fallbackDescription })}</p>
                  {!feature.enabled && (
                    <small>{t(`productExperience.decisions.${feature.decisionCode}`, {
                      defaultValue: feature.decisionReason,
                    })}</small>
                  )}
                </div>
                {feature.maturity === 'alpha' && (
                  <label className="pvad-feature-toggle">
                    <input
                      type="checkbox"
                      checked={feature.enabled}
                      disabled={feature.decisionCode === 'PVAD_DESIGNER_ALPHA_NOT_ALLOWED'}
                      onChange={event => void setFeaturePreference(feature.id, event.target.checked)}
                    />
                    <span>{feature.enabled ? t('productExperience.on') : t('productExperience.off')}</span>
                  </label>
                )}
              </article>
            ))}
          </div>
        )}

        {panel === 'notifications' && (
          <div className="pvad-product-panel-list">
            <div className="pvad-notification-actions">
              <button type="button" onClick={() => void markAllRead()}>
                <FiCheck /> {t('productExperience.markAllRead')}
              </button>
            </div>
            {releases.map(item => (
              <article
                className={`pvad-notification-item${readVersions.has(item.version) ? '' : ' is-unread'}`}
                key={`release-${item.version}`}
              >
                <span className="is-release"><FiFlag /></span>
                <div>
                  <small>{t('productExperience.release')} {!readVersions.has(item.version) && <span className="pvad-release-new">{t('productExperience.newRelease')}</span>}</small>
                  <button type="button" onClick={() => {
                    openPanel('releases', item.version);
                  }}>{item.title}</button>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
            {notifications.map(item => {
              const actionUrl = item.actionUrl && item.category === 'Legal'
                ? accountPageUrl(item.actionUrl)
                : item.actionUrl;
              return (
              <article className={`pvad-notification-item${item.read ? '' : ' is-unread'}`} key={item.id}>
                <span className={`is-${item.severity.toLowerCase()}`}><FiBell /></span>
                <div>
                  <small>{t(`productExperience.notificationCategories.${item.category}`)}</small>
                  <button type="button" onClick={() => void markNotificationRead(item.id)}>
                    {item.title}
                  </button>
                  <p>{item.message}</p>
                  <div className="pvad-notification-item-actions">
                    {actionUrl && item.actionLabel && (
                      <a href={actionUrl}>{item.actionLabel}</a>
                    )}
                    {!item.read && (
                      <button type="button" onClick={() => void markNotificationRead(item.id)}>
                        {t('productExperience.markRead')}
                      </button>
                    )}
                    {item.dismissible && (
                      <button type="button" onClick={() => void dismissNotification(item.id)}>
                        {t('productExperience.dismiss')}
                      </button>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
            {notifications.length === 0 && releases.length === 0 && (
              <div className="pvad-notification-empty">
                <FiCheck />
                <h3>{t('productExperience.allCaughtUp')}</h3>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};

export default ProductExperiencePanel;
