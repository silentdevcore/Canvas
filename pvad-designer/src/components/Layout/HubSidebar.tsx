import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BrandLogo, { type BrandProduct } from '@/components/Brand/BrandLogo';
import {
  FiChevronsLeft, FiChevronsRight, FiHelpCircle, FiLock, FiMenu, FiPlus, FiX,
} from 'react-icons/fi';

export interface HubSidebarItem {
  path: string;
  label: string;
  icon: React.ElementType;
  /** Items with the same group are shown under one heading (separators when collapsed). */
  group?: string;
  disabled?: boolean;
  disabledReason?: string;
  /** Where the explanation of a locked item points to, if anywhere. */
  disabledAction?: { label: string; href: string; external?: boolean };
  badge?: React.ReactNode;
  // Overrides the default pathname-only active check. Needed for items whose
  // `path` is really just a redirect alias into another route's query string
  // (e.g. /pdf/edit -> /pdf/create?mode=code) — NavLink's own matching only
  // looks at the pathname, so it can never tell those two apart on its own.
  isActive?: (location: { pathname: string; search: string }) => boolean;
}

export interface HubSidebarPrimaryOption {
  key: string;
  label: string;
  hint?: string;
  icon: React.ElementType;
  disabled?: boolean;
  onSelect: () => void;
}

export interface HubSidebarPrimary {
  label: string;
  shortcut?: string;
  options: HubSidebarPrimaryOption[];
}

export interface HubSidebarRecent {
  id: string;
  label: string;
  hint: string;
  href: string;
}

interface HubSidebarProps {
  items: HubSidebarItem[];
  collapsed: boolean;
  onToggle: () => void;
  /** Area name shown in the phone menu header. */
  title?: string;
  /** Shows this product's logo in the phone menu header instead of the plain title. */
  brand?: BrandProduct;
  primary?: HubSidebarPrimary;
  recent?: { title: string; items: HubSidebarRecent[]; moreLabel: string; moreHref: string };
  onShowShortcuts?: () => void;
  /** Opens the primary menu from outside (keyboard shortcut); the number changes on each request. */
  primaryRequest?: number;
}

const isPhone = () => !!window.matchMedia?.('(max-width: 900px)').matches;

const HubSidebar: React.FC<HubSidebarProps> = ({
  items, collapsed, onToggle, title, brand, primary, recent, onShowShortcuts, primaryRequest,
}) => {
  const { t } = useTranslation('common');
  const location = useLocation();
  const navigate = useNavigate();
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState<string | null>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (primaryRequest) setMenuOpen(true);
  }, [primaryRequest]);

  // Close the "new" menu and locked explanations on outside click or Escape.
  useEffect(() => {
    if (!menuOpen && !lockedOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuOpen && !primaryRef.current?.contains(target)) setMenuOpen(false);
      if (lockedOpen && !(target as HTMLElement).closest?.('.hub-sidebar-locked')) setLockedOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setLockedOpen(null);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    if (menuOpen) primaryRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, lockedOpen]);

  // Escape closes the phone menu.
  useEffect(() => {
    if (collapsed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isPhone() && !menuOpen && !lockedOpen) onToggle();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [collapsed, lockedOpen, menuOpen, onToggle]);

  const closeOnPhone = () => {
    // On narrow screens the sidebar is an overlay: close it once a page is chosen.
    if (!collapsed && isPhone()) onToggle();
  };

  const renderItem = (item: HubSidebarItem) => {
    const Icon = item.icon;
    if (item.disabled) {
      const reason = item.disabledReason ?? t('sidebar.comingSoon');
      const open = lockedOpen === item.path;
      return (
        <div key={item.path} className="hub-sidebar-locked">
          <button
            type="button"
            className="hub-sidebar-link is-disabled"
            aria-disabled="true"
            aria-expanded={open}
            aria-label={`${item.label}: ${reason}`}
            data-tooltip={`${item.label} · ${t('sidebar.locked')}`}
            onClick={() => setLockedOpen(open ? null : item.path)}
          >
            <Icon className="hub-sidebar-link-icon" aria-hidden="true" />
            <span className="hub-sidebar-link-label">{item.label}{item.badge}</span>
            <FiLock className="hub-sidebar-lock" aria-hidden="true" />
          </button>
          {open && (
            <div className="hub-sidebar-explain" role="dialog" aria-label={item.label}>
              <strong><FiLock aria-hidden="true" />{item.label}</strong>
              <p>{reason}</p>
              <div>
                {item.disabledAction && (item.disabledAction.external
                  ? <a className="hub-sidebar-btn is-primary" href={item.disabledAction.href}>{item.disabledAction.label}</a>
                  : <Link className="hub-sidebar-btn is-primary" to={item.disabledAction.href} onClick={() => { setLockedOpen(null); closeOnPhone(); }}>{item.disabledAction.label}</Link>)}
                <button type="button" className="hub-sidebar-btn" onClick={() => setLockedOpen(null)}>{t('sidebar.close')}</button>
              </div>
            </div>
          )}
        </div>
      );
    }
    return (
      <NavLink
        key={item.path}
        to={item.path}
        aria-label={item.label}
        data-tooltip={item.label}
        onClick={closeOnPhone}
        className={({ isActive }) => {
          const active = item.isActive ? item.isActive(location) : isActive;
          return `hub-sidebar-link${active ? ' is-active' : ''}`;
        }}
      >
        <Icon className="hub-sidebar-link-icon" aria-hidden="true" />
        <span className="hub-sidebar-link-label">{item.label}{item.badge}</span>
      </NavLink>
    );
  };

  // Shown in the closed phone menu bar, so people see where they are.
  const current = items.find(item => !item.disabled && (item.isActive
    ? item.isActive(location)
    : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)));

  const groups: Array<{ name?: string; items: HubSidebarItem[] }> = [];
  items.forEach(item => {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  });

  return (
    <>
      <div
        className={`hub-sidebar-backdrop${collapsed ? '' : ' is-visible'}`}
        onClick={onToggle}
        aria-hidden="true"
      />
      <aside ref={sidebarRef} className={`hub-sidebar${collapsed ? ' is-collapsed' : ''}`}>
        {(title || brand) && <div className="hub-sidebar-head"><strong>{brand ? <BrandLogo product={brand} /> : title}</strong></div>}

        {primary && (
          <div className="hub-sidebar-primary" ref={primaryRef}>
            <button
              type="button"
              className="hub-sidebar-new"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? menuId : undefined}
              aria-label={primary.label}
              data-tooltip={primary.label}
              onClick={() => setMenuOpen(value => !value)}
            >
              <FiPlus aria-hidden="true" />
              <span className="hub-sidebar-link-label">{primary.label}</span>
              {primary.shortcut && <kbd className="hub-sidebar-kbd" aria-hidden="true">{primary.shortcut}</kbd>}
            </button>
            {menuOpen && (
              <div className="hub-sidebar-menu" role="menu" id={menuId} aria-label={primary.label}>
                {primary.options.map(option => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="menuitem"
                      disabled={option.disabled}
                      onClick={() => { setMenuOpen(false); closeOnPhone(); option.onSelect(); }}
                    >
                      <span className="hub-sidebar-menu-icon" aria-hidden="true"><Icon /></span>
                      <span><strong>{option.label}</strong>{option.hint && <small>{option.hint}</small>}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <nav className="hub-sidebar-nav" aria-label={t('sidebar.sectionNav')}>
          {groups.map((group, index) => (
            <div key={`${group.name ?? 'items'}-${index}`} className="hub-sidebar-group" role={group.name ? 'group' : undefined} aria-label={group.name}>
              {group.name && <span className="hub-sidebar-group-title" aria-hidden="true">{group.name}</span>}
              {group.items.map(renderItem)}
            </div>
          ))}

          {recent && recent.items.length > 0 && (
            <section className="hub-sidebar-recent" aria-label={recent.title}>
              <span className="hub-sidebar-group-title">{recent.title}</span>
              {recent.items.map(item => (
                <button key={item.id} type="button" className="hub-sidebar-recent-item" onClick={() => { closeOnPhone(); navigate(item.href); }}>
                  <span className="hub-sidebar-recent-page" aria-hidden="true" />
                  <span><strong>{item.label}</strong><small>{item.hint}</small></span>
                </button>
              ))}
              <Link className="hub-sidebar-more" to={recent.moreHref} onClick={closeOnPhone}>{recent.moreLabel} →</Link>
            </section>
          )}
        </nav>

        <div className="hub-sidebar-foot">
          <Link className="hub-sidebar-link is-quiet" to="/docs" aria-label={t('sidebar.help')} data-tooltip={t('sidebar.help')} onClick={closeOnPhone}>
            <FiHelpCircle className="hub-sidebar-link-icon" aria-hidden="true" />
            <span className="hub-sidebar-link-label">{t('sidebar.help')}</span>
          </Link>
          {onShowShortcuts && (
            <button type="button" className="hub-sidebar-link is-quiet hub-sidebar-shortcuts" onClick={onShowShortcuts} aria-label={t('sidebar.shortcuts')} data-tooltip={t('sidebar.shortcuts')}>
              <kbd className="hub-sidebar-kbd hub-sidebar-link-icon" aria-hidden="true">?</kbd>
              <span className="hub-sidebar-link-label">{t('sidebar.shortcuts')}</span>
            </button>
          )}
          <button
            type="button"
            className="hub-sidebar-toggle"
            onClick={onToggle}
            aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            aria-expanded={!collapsed}
            data-tooltip={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          >
            <span className="hub-sidebar-toggle-desktop" aria-hidden="true">{collapsed ? <FiChevronsRight /> : <FiChevronsLeft />}</span>
            <span className="hub-sidebar-toggle-phone" aria-hidden="true">{collapsed ? <FiMenu /> : <FiX />}</span>
            <span className="hub-sidebar-link-label">{collapsed ? t('sidebar.expand') : t('sidebar.collapse')}</span>
            {(current || title) && <span className="hub-sidebar-toggle-where" aria-hidden="true">{current?.label ?? title}</span>}
            <kbd className="hub-sidebar-kbd hub-sidebar-toggle-kbd" aria-hidden="true">⌘ \</kbd>
          </button>
        </div>
      </aside>
    </>
  );
};

export default HubSidebar;
