import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getStatusDefinition,
  getStatusPresentation,
  recordStatusPageShown,
  recordStatusRecoverySelected,
  statusEyebrow,
  type PvadStatusKey,
} from '../../../websites/shared/statusPages';
import { accountPageUrl } from '@/auth/designerAuth';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission, type DesignerPermission } from '@/auth/designerPermissions';
import AppHeader from '@/components/Layout/AppHeader';
import BrandLogo from '@/components/Brand/BrandLogo';
import { designerDocumentationUrl } from '@/product/productMetadata';
import { displayDiagnosticCode, displaySystemMessage } from '../../../websites/shared/diagnosticPresentation';

type StatusAction = 'back' | 'home' | 'reload' | 'retry' | 'signIn' | 'subscription' | 'support' | 'account';

interface StatusPageProps {
  statusKey: PvadStatusKey;
  title?: string;
  message?: string;
  diagnosticCode?: string;
  correlationId?: string;
  primaryAction?: StatusAction;
}

const actionLabels: Record<StatusAction, string> = {
  back: 'Go back',
  home: 'Return to Designer',
  reload: 'Reload',
  retry: 'Try again',
  signIn: 'Sign in',
  subscription: 'View subscription',
  support: 'Contact support',
  account: 'Open PVADE Account',
};

/** Popular destinations on the signed-in "page not found" page; each needs the right that opens it. */
const popularLinks: ReadonlyArray<{ key: string; to: string; permission?: DesignerPermission }> = [
  { key: 'templates', to: '/pdf/template', permission: designerPermissions.pdfTemplatesRead },
  { key: 'viewer', to: '/pdf/viewer', permission: designerPermissions.pdfViewerRead },
  { key: 'spreadsheet', to: '/spreadsheet/create', permission: designerPermissions.spreadsheetCreate },
  { key: 'help', to: '/docs' },
];

const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Generic server phrases that say nothing the page does not already say. */
const genericMessages = new Set([
  'an error occurred', 'an unexpected error occurred', 'internal server error', 'service unavailable',
  'service temporarily unavailable', 'one or more validation errors occurred', 'the request was invalid',
  'request failed', 'something went wrong', 'please try again', 'please try again later',
].map(normalize));

/** Account pages an action leads to; the page offers such an action only when the address is configured. */
const accountActionPaths: Partial<Record<StatusAction, string>> = {
  subscription: '/subscription', support: '/support', signIn: '/login', account: '/dashboard',
};
function safeAccountPageUrl(path: string): string | null {
  try {
    return accountPageUrl(path);
  } catch {
    return null;
  }
}

/**
 * Decision S4: a server text is shown only when it says more than the title. Short labels and repeats such as
 * "Trial expired" under "Designer subscription expired" give way to the catalog sentence; a short instruction
 * such as "Contact your organization admin." is shown (review handoff, 2026-12-16).
 */
export function informativeServerMessage(message: string | undefined, title: string): string | undefined {
  const text = message?.trim();
  if (!text) return undefined;
  const plain = normalize(text);
  const heading = normalize(title);
  if (!plain || plain === heading || heading.includes(plain) || genericMessages.has(plain)) return undefined;
  // Fewer than three words is a label ("Forbidden", "Trial expired"), not a message.
  if (text.split(/\s+/u).filter(word => /[\p{L}\p{N}]/u.test(word)).length < 3) return undefined;
  return text;
}

/**
 * The action the page offers: an Account action only when its address resolves, otherwise "Try again",
 * so a broken runtime configuration never leads to a button that cannot work.
 */
export function resolveStatusAction(
  requested: StatusAction,
  resolveAccountUrl: (path: string) => string | null,
): { action: StatusAction; target: string | null } {
  const path = accountActionPaths[requested];
  if (!path) return { action: requested, target: null };
  const target = resolveAccountUrl(path);
  return target ? { action: requested, target } : { action: 'retry', target: null };
}

const StatusIcon: React.FC<{ paths: readonly string[] }> = ({ paths }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" focusable="false">
    {paths.map(d => <path key={d} d={d} />)}
  </svg>
);

const StatusPage: React.FC<StatusPageProps> = ({
  statusKey,
  title,
  message,
  diagnosticCode,
  correlationId,
  primaryAction,
}) => {
  const { t, i18n } = useTranslation('status');
  const auth = useOptionalDesignerAuth();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  const definition = getStatusDefinition(statusKey);
  const presentation = getStatusPresentation(statusKey);
  const diagnostic = [displayDiagnosticCode(diagnosticCode), correlationId].filter(Boolean).join(' / ');

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    recordStatusPageShown(statusKey, correlationId);
  }, [correlationId, statusKey]);

  const { action, target: accountTarget } = resolveStatusAction(primaryAction ?? definition.primaryAction, safeAccountPageUrl);
  const isEnglish = i18n.resolvedLanguage?.startsWith('en') ?? true;
  const renderedTitle = isEnglish && title
    ? title
    : t(`states.${statusKey}.title`, { defaultValue: definition.title });
  const renderedMessage = (isEnglish && informativeServerMessage(message, renderedTitle))
    || t(`states.${statusKey}.message`, { defaultValue: definition.message });
  const eyebrow = statusEyebrow(
    t(`categories.${presentation.category}`, { defaultValue: presentation.categoryLabel }),
    definition.httpStatus,
  );
  const signedIn = Boolean(auth);
  const notFound = statusKey === 'notFound';
  // Sign-in problems end on an Account page; checking again after fixing it there is the natural second step.
  const offerRecheck = !signedIn && ['account', 'subscription', 'support', 'signIn'].includes(action);
  const links = notFound && auth
    ? popularLinks.filter(link => !link.permission || hasDesignerPermission(auth.user, link.permission))
    : [];

  const performPrimaryAction = () => {
    recordStatusRecoverySelected(action, correlationId);
    switch (action) {
      case 'back':
        history.back();
        break;
      case 'reload':
      case 'retry':
        location.reload();
        break;
      case 'subscription':
      case 'support':
      case 'signIn':
      case 'account':
        if (accountTarget) location.assign(accountTarget);
        break;
      default:
        location.assign('/');
    }
  };

  const copyDiagnostic = async () => {
    try {
      await navigator.clipboard.writeText(diagnostic);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
  };

  // A broken runtime configuration must still render this page, so the account links are optional.
  const accountDashboard = safeAccountPageUrl('/dashboard');
  const accountSupport = safeAccountPageUrl('/support');

  return (
    <div className="pvad-status-shell designer-status-shell">
      {signedIn ? <AppHeader /> : (
        <header className="pdf-nav ah-bar designer-status-bar">
          <a className="pdf-logo" href="/">
            <span className="sr-only">{t('designerHome')}</span>
            <BrandLogo responsive decorative />
            <strong>Designer</strong>
          </a>
          <span className="designer-status-bar__spacer" />
          <a className="designer-status-bar__link" href={designerDocumentationUrl}>{t('help')}</a>
          {accountDashboard && <a className="designer-status-bar__account" href={accountDashboard}>PVADE Account</a>}
        </header>
      )}
      <main
        className={`pvad-status-page designer-status-page pvad-status-page--${presentation.tone}`}
        data-status-key={statusKey}
      >
        <section
          className={`pvad-status-page__content${links.length ? ' has-links' : ''}`}
          aria-labelledby="pvad-status-title"
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="pvad-status-page__text">
            <span className="pvad-status-page__icon" aria-hidden="true"><StatusIcon paths={presentation.icon} /></span>
            <p className="pvad-status-page__code">{eyebrow}</p>
            <h1 id="pvad-status-title" ref={headingRef} tabIndex={-1}>{renderedTitle}</h1>
            <p className="pvad-status-page__message">{displaySystemMessage(renderedMessage)}</p>
            {!notFound && (
              <p className="pvad-status-page__work-state">
                <svg className="pvad-status-page__check" width="20" height="20" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>{t('savedWork')}</span>
              </p>
            )}
            <div className="pvad-status-page__actions">
              <button className="pvad-button pvad-button--primary" type="button" onClick={performPrimaryAction}>
                {t(`actions.${action}`, { defaultValue: actionLabels[action] })}
              </button>
              {offerRecheck && (
                <button className="pvad-button pvad-button--secondary" type="button" onClick={() => location.reload()}>
                  {t('actions.recheck')}
                </button>
              )}
              {notFound && signedIn && <a className="pvad-button pvad-button--secondary" href="/docs">{t('openHelp')}</a>}
            </div>
            {diagnostic && (
              <details className="pvad-status-page__diagnostic">
                <summary>{t('technicalDetails')}</summary>
                <div>
                  <code>{diagnostic}</code>
                  <button type="button" onClick={() => void copyDiagnostic()} aria-live="polite">
                    {copied === 'done' ? t('copied') : copied === 'failed' ? t('copyUnavailable') : t('copy')}
                  </button>
                </div>
              </details>
            )}
          </div>
          {links.length > 0 && (
            <nav className="pvad-status-links" aria-label={t('popularTitle')}>
              {links.map(link => (
                <a key={link.key} className="pvad-status-links__item" href={link.to}>
                  <span><strong>{t(`popular.${link.key}`)}</strong></span>
                  <span className="pvad-status-links__arrow" aria-hidden="true">→</span>
                </a>
              ))}
            </nav>
          )}
        </section>
      </main>
      {!signedIn && accountSupport && (
        <footer className="pvad-status-footer">
          <span>{t('needHelp')} <a href={accountSupport}>{t('contactSupport')}</a></span>
        </footer>
      )}
    </div>
  );
};

export default StatusPage;
