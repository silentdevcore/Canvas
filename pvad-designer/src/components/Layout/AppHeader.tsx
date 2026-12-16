import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiBell, FiBookOpen, FiCommand, FiExternalLink, FiFileText, FiFlag, FiGrid, FiHelpCircle, FiHome, FiInfo, FiSearch,
} from 'react-icons/fi';
import DesignerUserMenu, { UserMenuPanel } from '@/components/Layout/DesignerUserMenu';
import ShortcutsDialog from '@/components/Layout/ShortcutsDialog';
import { KeptCodeSessionGuard } from '@/components/CodeEditor/KeptCodeSessionGuard';
import { useProductExperience } from '@/product/ProductExperienceProvider';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission } from '@/auth/designerPermissions';
import { designerAboutUrl } from '@/product/productMetadata';
import BrandLogo from '@/components/Brand/BrandLogo';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import '../../styles/app-header.css';

const CommandPalette = lazy(() => import('@/components/Layout/CommandPalette'));

type Area = 'home' | 'pdf' | 'spreadsheet' | 'docs';

interface AppHeaderProps {
  /** The current area; left out on pages that belong to none (e.g. "page not found"). */
  activePage?: Area;
  /** The editor workspace: the search shrinks to an icon and the phone area bar is hidden. */
  compact?: boolean;
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const HelpMenu: React.FC<{ onShowShortcuts: () => void }> = ({ onShowShortcuts }) => {
  const { t } = useTranslation('common');
  const { openPanel } = useProductExperience();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="ah-help" ref={rootRef}>
      <button type="button" className="ah-icon" aria-label={t('nav.help.open')} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <FiHelpCircle aria-hidden="true" />
      </button>
      {open && (
        <div className="um-dropdown ah-help-menu">
          <div className="um-panel">
            <p className="um-section" aria-hidden="true">{t('nav.help.open')}</p>
            <Link className="um-item" to="/docs" onClick={() => setOpen(false)}><FiBookOpen aria-hidden="true" />{t('nav.help.docs')}</Link>
            <button type="button" className="um-item" onClick={() => { setOpen(false); onShowShortcuts(); }}>
              <FiCommand aria-hidden="true" />{t('nav.help.shortcuts')}<kbd className="um-trail">?</kbd>
            </button>
            <button type="button" className="um-item" onClick={() => { setOpen(false); openPanel('releases'); }}>
              <FiFlag aria-hidden="true" />{t('nav.help.news')}
            </button>
            <hr />
            <a className="um-item" href={designerAboutUrl}><FiInfo aria-hidden="true" />{t('nav.help.about')}<FiExternalLink className="um-trail" aria-hidden="true" /></a>
          </div>
        </div>
      )}
    </div>
  );
};

const UserSheet: React.FC<{ onClose: () => void; onShowShortcuts: () => void }> = ({ onClose, onShowShortcuts }) => {
  const { t } = useTranslation('common');
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return (
    <div className="ah-sheet-root">
      <div className="ah-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="ah-sheet" role="dialog" aria-modal="true" aria-label={t('nav.user.account')} tabIndex={-1}>
        <button type="button" className="ah-sheet-grab" onClick={onClose} aria-label={t('nav.closeMenu')} data-autofocus />
        <UserMenuPanel withHelp onClose={onClose} onShowShortcuts={onShowShortcuts} />
      </div>
    </div>
  );
};

/** Top bar: areas, search or command, help, notifications and the account. Phones get an area bar at the bottom. */
const AppHeader: React.FC<AppHeaderProps> = ({ activePage, compact = false }) => {
  const { t } = useTranslation('common');
  const { openPanel, unreadCount } = useProductExperience();
  const { user } = useDesignerAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const areas = [
    { key: 'home', to: '/', label: t('nav.areas.home'), icon: FiHome, visible: true },
    { key: 'pdf', to: '/pdf', label: t('nav.areas.pdf'), code: 'PVADP', icon: FiFileText, visible: hasDesignerPermission(user, designerPermissions.pdfAccess) },
    { key: 'spreadsheet', to: '/spreadsheet', label: t('nav.areas.spreadsheet'), code: 'PVADS', icon: FiGrid, visible: hasDesignerPermission(user, designerPermissions.spreadsheetAccess) },
  ].filter(area => area.visible);

  // ⌘K / Ctrl+K opens the search from every page (not inside the code editor, which uses it for chords).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey) return;
      if ((event.target as HTMLElement | null)?.closest?.('.monaco-editor')) return;
      if (document.querySelector('[data-docs-search]')) { event.preventDefault(); return; }
      event.preventDefault();
      setPaletteOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const shortcutKey = isMac ? '⌘ K' : 'Ctrl K';

  return (
    <>
      <header className={`pdf-nav ah-bar${compact ? ' is-compact' : ''}`}>
        <Link className="pdf-logo" to="/">
          {/* Name from content, so it contains the visible word (WCAG 2.5.3). */}
          <span className="sr-only">{t('nav.logoHome')}</span>
          <BrandLogo responsive decorative />
          <strong>Designer</strong>
        </Link>

        <nav className="ah-areas" aria-label={t('nav.primary')}>
          {areas.map(area => {
            const Icon = area.icon;
            const current = activePage === area.key;
            return (
              <Link key={area.key} to={area.to} className={`ah-area${current ? ' is-active' : ''}`} aria-current={current ? 'page' : undefined}>
                <Icon aria-hidden="true" />
                <span>{area.label}</span>
                {area.code && <small>{area.code}</small>}
              </Link>
            );
          })}
        </nav>

        <div className="pdf-nav-actions ah-actions">
          <button type="button" className="ah-search" onClick={() => setPaletteOpen(true)} aria-label={`${t('nav.search.placeholder')} ${shortcutKey}`} aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}>
            <FiSearch aria-hidden="true" />
            <span className="ah-search-text">{t('nav.search.placeholder')}</span>
            <kbd aria-hidden="true">{shortcutKey}</kbd>
          </button>
          <HelpMenu onShowShortcuts={() => setShortcutsOpen(true)} />
          <button
            type="button"
            className="ah-icon pvad-notification-trigger"
            aria-label={t('productExperience.openNotifications', { count: unreadCount })}
            onClick={() => openPanel('notifications')}
          >
            <FiBell aria-hidden="true" />
            {unreadCount > 0 && <span className="ah-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          <DesignerUserMenu onOpenSheet={() => setSheetOpen(true)} onShowShortcuts={() => setShortcutsOpen(true)} />
        </div>
      </header>

      {!compact && areas.length > 1 && (
        <nav className="ah-tabbar" aria-label={t('nav.areas.label')}>
          {areas.map(area => {
            const Icon = area.icon;
            const current = activePage === area.key;
            return (
              <Link key={area.key} to={area.to} className={current ? 'is-active' : ''} aria-current={current ? 'page' : undefined}>
                <Icon aria-hidden="true" /><span>{area.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {paletteOpen && <Suspense fallback={null}><CommandPalette onClose={() => setPaletteOpen(false)} /></Suspense>}
      {shortcutsOpen && <ShortcutsDialog onClose={() => setShortcutsOpen(false)} />}
      {sheetOpen && <UserSheet onClose={() => setSheetOpen(false)} onShowShortcuts={() => setShortcutsOpen(true)} />}
      {/* Sign-out and organization switch also ask about code kept from code workspaces left earlier. */}
      <KeptCodeSessionGuard />
    </>
  );
};

export default AppHeader;
