import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FiBookOpen, FiCheck, FiChevronDown, FiChevronLeft, FiChevronRight, FiCommand, FiCreditCard, FiExternalLink,
  FiFlag, FiGlobe, FiInfo, FiLogOut, FiShield, FiUser, FiUsers, FiZap,
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { accountPageUrl, DesignerAuthError, signOutDesigner, switchDesignerOrganization } from '@/auth/designerAuth';
import { designerPermissions, hasAnyDesignerPermission } from '@/auth/designerPermissions';
import { clearDesignerTenantState } from '@/auth/designerTenantState';
import { confirmSessionLeave, markSessionLeaving } from '@/components/Editor/sessionLeave';
import { notify } from '@/notifications/toast';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { designerAboutUrl, designerCommit, designerVersion } from '@/product/productMetadata';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n/languages';

export const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', ar: 'العربية',
};

const ACCOUNT_LINKS = [
  { key: 'profile', path: '/dashboard', icon: FiUser },
  { key: 'subscription', path: '/subscription', icon: FiCreditCard },
  { key: 'organization', path: '/organization', icon: FiUsers },
  { key: 'security', path: '/security', icon: FiShield },
] as const;

export function initialsOf(name: string, email: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(value => value[0]?.toUpperCase()).join('') || email[0]?.toUpperCase() || 'U';
}

interface PanelProps {
  /** Phones also list the help entries, since the help menu is not shown there. */
  withHelp?: boolean;
  onClose: () => void;
  onShowShortcuts?: () => void;
}

/** Account, workspace, settings and sign-out; used by the desktop menu and the phone sheet. */
export const UserMenuPanel: React.FC<PanelProps> = ({ withHelp = false, onClose, onShowShortcuts }) => {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const { user } = useDesignerAuth();
  const { openPanel } = useProductExperience();
  const [view, setView] = useState<'main' | 'language' | 'workspace'>('main');
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  // The menu closes when the person answers the leave dialog; a later error then appears as a notification.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const showError = (message: string) => {
    if (mounted.current) setError(message);
    else notify.error(message);
  };
  const organizations = user.organizations ?? [];
  const activeOrganization = organizations.find(value => value.id === user.activeOrganizationId);
  const displayName = user.displayName || user.email || 'PVADE';
  const email = user.email || '';
  const showExperimental = hasAnyDesignerPermission(user, [designerPermissions.experimentalFeatures, designerPermissions.featuresManage]);
  const language = (SUPPORTED_LANGUAGES as readonly string[]).includes(i18n.language) ? i18n.language as SupportedLanguage : 'en';

  // Open documents are asked before the session changes: "Stay" changes nothing on the server or in this tab.
  const switchOrganization = async (organizationId: string) => {
    if (organizationId === user.activeOrganizationId || switchingId) return;
    setError('');
    setSwitchingId(organizationId);
    if (!await confirmSessionLeave()) {
      if (mounted.current) setSwitchingId(null);
      return;
    }
    try {
      await switchDesignerOrganization(organizationId);
      markSessionLeaving();
      clearDesignerTenantState();
      location.reload();
    } catch (caught) {
      // The session is unchanged, and so is the open document.
      showError((caught as DesignerAuthError).message || t('nav.user.switchFailed'));
      if (mounted.current) setSwitchingId(null);
    }
  };

  const signOut = async () => {
    if (switchingId) return;
    setError('');
    setSwitchingId('sign-out');
    if (!await confirmSessionLeave()) {
      if (mounted.current) setSwitchingId(null);
      return;
    }
    try {
      await signOutDesigner();
      markSessionLeaving();
      clearDesignerTenantState();
      location.replace(accountPageUrl('/dashboard'));
    } catch (caught) {
      showError((caught as DesignerAuthError).message || t('nav.user.signOutFailed'));
      if (mounted.current) setSwitchingId(null);
    }
  };

  if (view === 'language') {
    return (
      <div className="um-panel" role="group" aria-label={t('nav.user.language')}>
        <button type="button" className="um-back" onClick={() => setView('main')}><FiChevronLeft aria-hidden="true" />{t('nav.user.back')}</button>
        {SUPPORTED_LANGUAGES.map(code => (
          <button
            key={code}
            type="button"
            className={`um-item${code === language ? ' is-current' : ''}`}
            lang={code}
            aria-pressed={code === language}
            onClick={() => { void i18n.changeLanguage(code); setView('main'); }}
          >
            <span className="um-check" aria-hidden="true">{code === language && <FiCheck />}</span>
            {LANGUAGE_NAMES[code]}
          </button>
        ))}
      </div>
    );
  }

  if (view === 'workspace') {
    return (
      <div className="um-panel" role="group" aria-label={t('nav.user.workspace')}>
        <button type="button" className="um-back" onClick={() => setView('main')}><FiChevronLeft aria-hidden="true" />{t('nav.user.back')}</button>
        {organizations.map(organization => {
          const active = organization.id === user.activeOrganizationId;
          return (
            <button
              key={organization.id}
              type="button"
              className={`um-item${active ? ' is-current' : ''}`}
              aria-pressed={active}
              disabled={Boolean(switchingId)}
              onClick={() => void switchOrganization(organization.id)}
            >
              <span className="um-check" aria-hidden="true">{active && <FiCheck />}</span>
              <span className="um-org"><strong>{organization.name}</strong><small>{organization.slug}</small></span>
              {switchingId === organization.id && <span className="designer-menu-spinner" aria-hidden="true" />}
            </button>
          );
        })}
        {error && <p className="um-error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="um-panel">
      <div className="um-who">
        <span className="um-avatar" aria-hidden="true">{initialsOf(displayName, email)}</span>
        <span><strong>{displayName}</strong><small>{email}</small></span>
      </div>
      {organizations.length > 0 && (
        <button type="button" className="um-workspace" onClick={() => setView('workspace')} disabled={organizations.length < 2} aria-label={`${t('nav.user.workspace')}: ${activeOrganization?.name ?? t('nav.user.noWorkspace')}`}>
          <span><small>{t('nav.user.workspace')}</small><strong>{activeOrganization?.name ?? t('nav.user.noWorkspace')}</strong></span>
          {organizations.length > 1 && <FiChevronRight aria-hidden="true" />}
        </button>
      )}

      <p className="um-section" aria-hidden="true">{t('nav.user.account')}</p>
      {ACCOUNT_LINKS.map(link => (
        <a key={link.key} className="um-item" href={accountPageUrl(link.path)} onClick={onClose}>
          <link.icon aria-hidden="true" />
          {t(`nav.user.${link.key}`)}
          <FiExternalLink className="um-trail" aria-label={t('nav.user.external')} />
        </a>
      ))}

      <p className="um-section" aria-hidden="true">{t('nav.user.settings')}</p>
      <button type="button" className="um-item" data-menu="language" onClick={() => setView('language')}>
        <FiGlobe aria-hidden="true" />{t('nav.user.language')}
        <span className="um-trail">{LANGUAGE_NAMES[language]}<FiChevronRight aria-hidden="true" /></span>
      </button>
      {showExperimental && (
        <button type="button" className="um-item" onClick={() => { onClose(); openPanel('features'); }}>
          <FiZap aria-hidden="true" />{t('nav.user.experimental')}
        </button>
      )}

      {withHelp && (
        <>
          <p className="um-section" aria-hidden="true">{t('nav.help.open')}</p>
          <button type="button" className="um-item" onClick={() => { onClose(); navigate('/docs'); }}><FiBookOpen aria-hidden="true" />{t('nav.help.docs')}</button>
          {onShowShortcuts && <button type="button" className="um-item" onClick={() => { onClose(); onShowShortcuts(); }}><FiCommand aria-hidden="true" />{t('nav.help.shortcuts')}</button>}
          <button type="button" className="um-item" onClick={() => { onClose(); openPanel('releases'); }}><FiFlag aria-hidden="true" />{t('nav.help.news')}</button>
          <a className="um-item" href={designerAboutUrl} onClick={onClose}><FiInfo aria-hidden="true" />{t('nav.help.about')}</a>
        </>
      )}

      {error && <p className="um-error" role="alert">{error}</p>}
      <hr />
      <button type="button" className="um-item is-danger" onClick={() => void signOut()}>
        <FiLogOut aria-hidden="true" />{t('nav.user.signOut')}
      </button>
      <p className="um-version" title={`Commit ${designerCommit}`}>PVADE {designerVersion}</p>
    </div>
  );
};

interface DesignerUserMenuProps {
  /** Phones open the menu as a sheet from the bottom. */
  onOpenSheet?: () => void;
  onShowShortcuts?: () => void;
}

/** Avatar button with the account menu. */
const DesignerUserMenu: React.FC<DesignerUserMenuProps> = ({ onOpenSheet, onShowShortcuts }) => {
  const { t } = useTranslation('common');
  const { user } = useDesignerAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const displayName = user.displayName || user.email || 'PVADE';
  const firstName = displayName.split(' ')[0];

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="designer-user-menu" ref={rootRef}>
      <button
        type="button"
        className="designer-user-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t('nav.user.open', { name: displayName })}
        onClick={() => {
          if (onOpenSheet && window.matchMedia?.('(max-width: 680px)').matches) { onOpenSheet(); return; }
          setOpen(value => !value);
        }}
      >
        <span className="um-avatar" aria-hidden="true" data-initials={initialsOf(displayName, user.email || '')} />
        <span className="designer-user-trigger-copy">{firstName}</span>
        <FiChevronDown className="designer-user-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="um-dropdown">
          <UserMenuPanel onClose={() => setOpen(false)} onShowShortcuts={onShowShortcuts} />
        </div>
      )}
    </div>
  );
};

export default DesignerUserMenu;
