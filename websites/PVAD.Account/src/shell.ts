import { siteLinks } from '../../shared/siteLinks.js';
import { pvadeLogo } from '../../shared/brandLogo.js';
import { pvadCommit, pvadVersion } from '../../shared/buildInfo.js';
import { icon } from '../../shared/siteChrome.js';
import type { UserInfo } from './api';
import { accountPermissions, hasAccountPermission, type AccountPermission } from './permissions';

// Account redesign (checklists/Account-Redesign.md, decision N1): navy sidebar with grouped navigation, the
// organization at the top, the signed-in person at the bottom, and a slim bar with the product links on top.
export interface NavigationItem {
  path: string;
  label: string;
  icon: string;
  group: '' | 'Your account' | 'Organization' | 'Help';
  permission?: AccountPermission;
}

export const navigation: NavigationItem[] = [
  { path: '/dashboard', label: 'Overview', icon: 'home', group: '' },
  { path: '/profile', label: 'Profile', icon: 'user', group: 'Your account', permission: accountPermissions.profileManage },
  { path: '/security', label: 'Security', icon: 'lock', group: 'Your account', permission: accountPermissions.sessionsManage },
  { path: '/organization', label: 'Organization', icon: 'users', group: 'Organization', permission: accountPermissions.organizationRead },
  { path: '/subscription', label: 'Subscription', icon: 'card', group: 'Organization', permission: accountPermissions.subscriptionRead },
  { path: '/usage', label: 'Usage', icon: 'bar', group: 'Organization', permission: accountPermissions.subscriptionRead },
  { path: '/licenses', label: 'Licenses', icon: 'award', group: 'Organization', permission: accountPermissions.licensesRead },
  { path: '/developer-access', label: 'Developer access', icon: 'key', group: 'Organization', permission: accountPermissions.serviceAccountsRead },
  { path: '/legal-updates', label: 'Legal updates', icon: 'file', group: 'Help' },
  { path: '/support', label: 'Support', icon: 'help', group: 'Help' },
];

export function escapeHtml(value: unknown = ''): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

function renderNavigation(user: UserInfo): string {
  const visible = navigation.filter((item) => !item.permission || hasAccountPermission(user, item.permission));
  const groups = [...new Set(visible.map((item) => item.group))];
  return groups.map((group) => `
    <div class="account-nav-group">
      ${group ? `<span class="account-nav-group__title">${group}</span>` : ''}
      ${visible.filter((item) => item.group === group).map((item) => {
        const current = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
        return `<a href="${item.path}"${current ? ' aria-current="page"' : ''}>${icon(item.icon, 17)}<span>${item.label}</span></a>`;
      }).join('')}
    </div>`).join('');
}

// The personal native-license case keeps its own primary action, as on the overview.
export function primaryProductAction(user: UserInfo): { href: string; label: string; icon: string } {
  const active = user.organizations.find((item) => item.id === user.activeOrganizationId) || user.organizations[0];
  return !active && user.canReadPersonalNativeLicenses
    ? { href: '/licenses', label: 'Your licenses', icon: 'award' }
    : { href: siteLinks.designer, label: 'Open Designer', icon: 'layout' };
}

export function renderShell(app: HTMLElement, content: string, title: string, user: UserInfo): void {
  const activeOrganizationId = user.activeOrganizationId ?? user.organizations[0]?.id;
  const activeOrganization = user.organizations.find((organization) => organization.id === activeOrganizationId);
  const primary = primaryProductAction(user);
  document.title = `${title} | PVADE Account`;
  // F-03 (checklists/Websites-Review-AI-Handoff.md): a re-render while the phone menu is open keeps it open (state,
  // ARIA, inert, scroll lock together); focus stays in the menu only if it was there.
  const menuWasOpen = document.body.classList.contains('account-nav-open') && phoneLayout();
  const focusWasInMenu = Boolean(document.activeElement?.closest?.('#account-sidebar'));
  app.innerHTML = `
    <a class="account-skip-link" href="#account-content">Skip to content</a>
    <div class="account-app-shell">
      <div class="account-sidebar-backdrop" id="account-sidebar-backdrop"></div>
      <aside class="account-sidebar" id="account-sidebar">
        <a class="account-brand" href="/dashboard">${pvadeLogo({ background: 'dark', alt: 'PVADE' })}<span>Account</span></a>
        ${user.organizations.length > 1 ? `
          <label class="account-organization-switcher">
            <span>Organization</span>
            <select id="account-organization-switcher">
              ${user.organizations.map((organization) => `
                <option value="${escapeHtml(organization.id)}" ${organization.id === activeOrganizationId ? 'selected' : ''}>${escapeHtml(organization.name)}</option>
              `).join('')}
            </select>
          </label>
        ` : activeOrganization ? `
          <div class="account-organization-current"><strong>${escapeHtml(activeOrganization.name)}</strong><span>Organization</span></div>
        ` : ''}
        <nav class="account-navigation" id="account-navigation" aria-label="Account">${renderNavigation(user)}</nav>
        <nav class="account-sidebar-products" aria-label="Products">
          <a class="account-sidebar-products__primary" href="${primary.href}">${icon(primary.icon, 16)}<span>${primary.label}</span></a>
          <a href="${siteLinks.documentation}">${icon('book', 16)}<span>Documentation</span></a>
          <a href="${siteLinks.company}">${icon('external', 16)}<span>Company site</span></a>
        </nav>
        <div class="account-sidebar-footer">
          <div class="account-user">
            <span class="account-avatar" aria-hidden="true">${escapeHtml(initials(user.displayName || user.email))}</span>
            <span class="account-user__text"><strong>${escapeHtml(user.displayName)}</strong><small>${escapeHtml(user.email)}</small></span>
          </div>
          <button class="account-signout" id="logout-button" type="button">${icon('logout', 16)} Sign out</button>
          <small class="account-version" title="Commit ${escapeHtml(pvadCommit)}">PVADE ${escapeHtml(pvadVersion)}</small>
        </div>
      </aside>
      <div class="account-workspace" id="account-workspace">
        <header class="account-topbar">
          <a class="account-mobile-brand" href="/dashboard">${pvadeLogo({ background: 'dark', alt: 'PVADE' })}<span>Account</span></a>
          <nav class="account-topbar__links" aria-label="Products">
            <a href="${siteLinks.documentation}">${icon('book', 16)}<span>Documentation</span></a>
            <a class="account-header-company-link" href="${siteLinks.company}">${icon('external', 16)}<span>Company site</span></a>
            <a class="account-topbar__primary" href="${primary.href}">${icon(primary.icon, 16)}<span>${primary.label}</span></a>
          </nav>
          <button class="account-menu-button" id="account-menu-button" type="button" aria-controls="account-navigation" aria-expanded="false" aria-label="Menu">${icon('menu', 22)}</button>
        </header>
        <main class="account-content" id="account-content" tabindex="-1">${content}</main>
      </div>
    </div>`;
  setNavigationOpen(menuWasOpen, false, focusWasInMenu);
}

const phoneLayout = () => window.matchMedia?.('(max-width: 900px)').matches ?? false;
let shellListeners: AbortController | null = null;

function setNavigationOpen(open: boolean, restoreFocus = false, focusMenu = true): void {
  const sidebar = document.querySelector('#account-sidebar');
  const menuButton = document.querySelector<HTMLButtonElement>('#account-menu-button');
  if (!open) document.body.classList.remove('account-nav-open'); // also without a shell (sign-in pages)
  if (!sidebar || !menuButton) return;
  sidebar.classList.toggle('account-sidebar--open', open);
  document.querySelector('#account-sidebar-backdrop')?.classList.toggle('account-sidebar-backdrop--visible', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  menuButton.innerHTML = icon(open ? 'close' : 'menu', 22);
  // While the menu covers the page on a phone, the page behind it is inert, so Tab stays in the menu.
  document.querySelector('#account-content')?.toggleAttribute('inert', open);
  document.querySelector('.account-skip-link')?.toggleAttribute('inert', open);
  document.body.classList.toggle('account-nav-open', open);
  if (open && focusMenu) [...sidebar.querySelectorAll<HTMLElement>('a[href], button, select')].find((element) => element.offsetParent !== null)?.focus();
  else if (restoreFocus) menuButton.focus();
}

export function bindShellEvents(onLogout: () => void, onOrganizationSwitch: (organizationId: string) => void): void {
  shellListeners?.abort();
  shellListeners = new AbortController();
  const { signal } = shellListeners;
  document.querySelector('#account-menu-button')?.addEventListener('click', () => {
    setNavigationOpen(!document.querySelector('#account-sidebar')?.classList.contains('account-sidebar--open'));
  }, { signal });
  document.querySelector('#account-sidebar-backdrop')?.addEventListener('click', () => closeAccountNavigation(true), { signal });
  document.querySelector('#logout-button')?.addEventListener('click', onLogout, { signal });
  document.querySelector<HTMLSelectElement>('#account-organization-switcher')?.addEventListener('change', (event) => {
    const select = event.currentTarget as HTMLSelectElement;
    select.disabled = true;
    onOrganizationSwitch(select.value);
  }, { signal });
  // Growing past the phone layout closes the overlay, so nothing stays inert.
  window.matchMedia?.('(max-width: 900px)').addEventListener?.('change', () => {
    if (!phoneLayout()) closeAccountNavigation();
  }, { signal });
}

export function closeAccountNavigation(restoreFocus = false): void {
  // Cleans up whenever any part still says "open" (sidebar, body lock), even if the two disagree.
  const sidebarOpen = document.querySelector('#account-sidebar')?.classList.contains('account-sidebar--open');
  if (!sidebarOpen && !document.body.classList.contains('account-nav-open')) return;
  setNavigationOpen(false, restoreFocus && Boolean(sidebarOpen));
}
