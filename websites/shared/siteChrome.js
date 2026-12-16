// Shared site chrome for Company, Documentation and Demo: header (product menu, phone menu), footer and icons.
// Decision M in checklists/Docs-Demo-Redesign.md. Styles: ./styles/site-chrome.css (imported by each site's site.css).
import { appendCampaignParams } from './campaignAttribution.js';
import { pvadCommit, pvadVersion } from './buildInfo.js';
import { pvadBrand } from './brand.js';
import { pvadeLogo } from './brandLogo.js';
import { companyPage, siteLinks } from './siteLinks.js';

// Feather outlines, the same family as react-icons/fi in the Designer. Always decorative.
export const featherPaths = {
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  dollar: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  repeat: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  server: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  terminal: '<path d="M4 17l6-6-6-6M12 19h8"/>',
  menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  play: '<path d="M5 3l14 9-14 9V3z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="M22 6l-10 7L2 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
  bar: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
  key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
  award: '<circle cx="12" cy="8" r="7"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  package: '<path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  rotate: '<path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  zoomIn: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35M11 8v6M8 11h6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  zoomOut: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35M8 11h6"/>',
};

export function icon(name, size = 20) {
  return `<svg class="co-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${featherPaths[name]}</svg>`;
}

// Approved structure (checklists/Company-Website-Redesign.md, decision A): two products plus platform tools.
export const platformTools = [
  { icon: 'layout', title: 'Designer', text: 'Templates on a visual canvas.', href: companyPage('products/designer') },
  { icon: 'code', title: 'Code', text: 'JSON and C# side by side.', href: `${siteLinks.documentation}#code-path` },
  { icon: 'upload', title: 'Import', text: 'PDF, Office and images in.', href: companyPage('products/importer') },
  { icon: 'eye', title: 'PDF Viewer', text: 'Review, forms, annotations.', href: companyPage('products/pdf-viewer') },
  { icon: 'dollar', title: 'E-invoices', text: 'Create and check e-invoices.', href: null },
  { icon: 'repeat', title: 'Migration', text: 'Move from other libraries.', href: companyPage('products/migration') },
];

const current = (active, key) => (active === key ? ' aria-current="page"' : '');

/**
 * The header of all public websites. `active` marks the current area:
 * 'products' | 'migration' | 'documentation' | 'demo' | 'pricing' | 'company' | null.
 * `signedIn` only switches the account links (Company's cosmetic sign-in signal); it is never a security decision.
 */
export function renderSiteHeader({ active = null, signedIn = false } = {}) {
  const signIn = `${siteLinks.account}login?returnUrl=${encodeURIComponent(window.location.href)}`;
  const account = signedIn
    ? `<a class="co-header-link" href="${siteLinks.account}dashboard">My account</a>
       <a class="co-button co-button--primary co-button--small" href="${siteLinks.designer}">Open Designer</a>`
    : `<a class="co-header-link" href="${signIn}">Sign in</a>
       <a class="co-button co-button--primary co-button--small" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>`;
  const productMenu = `
    <div class="co-product-menu" id="co-product-menu" hidden>
      <a class="co-product-menu__product" href="${companyPage('products/generator')}">
        ${pvadeLogo({ product: 'pdf', className: 'co-product-menu__logo' })}<strong>PDF documents</strong>
        <span>Templates, data binding, accessible PDFs, e-invoices.</span></a>
      <a class="co-product-menu__product" href="${companyPage('products/spreadsheet')}">
        ${pvadeLogo({ product: 'spreadsheet', className: 'co-product-menu__logo' })}<strong>Spreadsheets</strong>
        <span>Server-side formulas, import and export.</span></a>
      <div class="co-product-menu__tools">
        <strong>Tools</strong>
        ${platformTools.filter((tool) => tool.href).map((tool) => `<a href="${tool.href}">${icon(tool.icon, 16)}${tool.title}</a>`).join('')}
        <a class="co-product-menu__all" href="${companyPage('products')}">All products ${icon('arrow', 14)}</a>
      </div>
    </div>`;
  return `
    <header class="co-header">
      <div class="co-header__inner">
        <a class="co-brand" href="${siteLinks.company}" aria-label="PVADE Company home">${pvadeLogo({ className: 'co-brand__logo' })}</a>
        <nav class="co-nav" id="co-nav" aria-label="Primary navigation">
          <div class="co-nav__products">
            <button type="button" class="co-nav__item co-nav__toggle${active === 'products' ? ' is-current' : ''}" aria-expanded="false" aria-controls="co-product-menu">Products ${icon('chevron', 14)}</button>
            ${productMenu}
          </div>
          <a class="co-nav__item" href="${companyPage('products/migration')}"${current(active, 'migration')}>Migration</a>
          <a class="co-nav__item" href="${siteLinks.documentation}"${current(active, 'documentation')}>Documentation</a>
          <a class="co-nav__item" href="${siteLinks.demo}"${current(active, 'demo')}>Demos</a>
          <a class="co-nav__item" href="${companyPage('pricing')}"${current(active, 'pricing')}>Pricing</a>
          <a class="co-nav__item" href="${companyPage('about')}"${current(active, 'company')}>Company</a>
          <div class="co-nav__account">${account}</div>
        </nav>
        <div class="co-header__actions">${account}</div>
        <button type="button" class="co-menu-button" aria-expanded="false" aria-controls="co-nav" aria-label="Menu">${icon('menu', 22)}</button>
      </div>
    </header>
  `;
}

/**
 * Product menu (disclosure) and the phone menu: click, Escape, outside click and focus all behave as expected.
 * The phone menu is an overlay below the visible header (no dialog): while it is open, every sibling of the header
 * (skip link, main content, footer) is inert, so Tab and Shift+Tab stay on visible targets.
 */
let headerListeners = null;

export function bindSiteHeader() {
  // Safe to call again after a re-render: listeners of the previous header are removed first.
  headerListeners?.abort();
  headerListeners = new AbortController();
  const { signal } = headerListeners;
  const header = document.querySelector('.co-header');
  const toggle = document.querySelector('.co-nav__toggle');
  const menu = document.querySelector('#co-product-menu');
  const menuButton = document.querySelector('.co-menu-button');
  const nav = document.querySelector('#co-nav');
  if (!header || !toggle || !menu || !menuButton || !nav) return;
  const setProducts = (open) => { toggle.setAttribute('aria-expanded', String(open)); menu.hidden = !open; };
  const covered = () => [...(header.parentElement?.children ?? [])].filter((element) => element !== header);
  const setNav = (open, { returnFocus = false } = {}) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    menuButton.innerHTML = icon(open ? 'close' : 'menu', 22);
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('co-nav-open', open);
    for (const element of covered()) element.toggleAttribute('inert', open);
    if (!open) setProducts(false);
    if (open) nav.querySelector('a[href], button:not([disabled])')?.focus();
    else if (returnFocus) menuButton.focus();
  };
  toggle.addEventListener('click', () => setProducts(toggle.getAttribute('aria-expanded') !== 'true'), { signal });
  menuButton.addEventListener('click', () => setNav(menuButton.getAttribute('aria-expanded') !== 'true'), { signal });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!menu.hidden) { setProducts(false); toggle.focus(); return; }
    if (nav.classList.contains('is-open')) setNav(false, { returnFocus: true });
  }, { signal });
  // Growing past the phone layout closes the overlay, so no inert content or scroll lock is left behind.
  const phoneNav = window.matchMedia?.('(max-width: 1099px)');
  phoneNav?.addEventListener?.('change', () => {
    if (!phoneNav.matches && nav.classList.contains('is-open')) setNav(false);
  }, { signal });
  document.addEventListener('click', (event) => {
    if (!menu.hidden && !event.target.closest('.co-nav__products')) setProducts(false);
  }, { signal });
  menu.addEventListener('focusout', (event) => {
    if (!event.relatedTarget || !event.target.closest('.co-nav__products').contains(event.relatedTarget)) setProducts(false);
  }, { signal });
  syncOnWideScreens('.co-footer__group', signal);
}

/** <details> groups that are open on wide screens and collapsible on phones (footer groups, Company's legal picker). */
export function syncOnWideScreens(selector, signal = undefined) {
  const narrow = window.matchMedia?.('(max-width: 767px)');
  const groups = document.querySelectorAll(selector);
  const sync = () => groups.forEach((group) => { group.open = !narrow?.matches; });
  sync();
  narrow?.addEventListener?.('change', sync, { signal });
}

export const siteFooterGroups = [
  { title: 'Products', links: [
    ['PDF documents', companyPage('products/generator')], ['Spreadsheets', companyPage('products/spreadsheet')],
    ['Designer', companyPage('products/designer')], ['Migration', companyPage('products/migration')],
    ['All products', companyPage('products')], ['Pricing', companyPage('pricing')]] },
  { title: 'Developers', links: [
    ['Documentation', siteLinks.documentation], ['API reference', `${siteLinks.documentation}#api-reference`],
    ['Migration guides', `${siteLinks.documentation}#migration`], ['Release notes', `${siteLinks.documentation}#release-notes`],
    ['Security and hosting', companyPage('security')]] },
  { title: 'Company', links: [
    ['About', companyPage('about')], ['Support', companyPage('support')], ['Contact sales', companyPage('contact')],
    ['Demos', siteLinks.demo]] },
  // Every legal page stays reachable from every page.
  { title: 'Legal', links: [
    ['Terms', companyPage('terms')], ['Privacy', companyPage('privacy')], ['Cookie & storage', companyPage('cookie-storage')],
    ['Imprint', companyPage('imprint')], ['Consumer withdrawal', companyPage('withdrawal')],
    ['Data processing agreement', companyPage('dpa')], ['License', companyPage('license')]] },
];

export function renderSiteFooter() {
  return `
    <footer class="co-footer">
      <div class="co-container">
        <div class="co-footer__grid">
          <div class="co-footer__brand">
            ${pvadeLogo({ background: 'dark', alt: 'PVADE', className: 'co-footer__logo' })}
            <p>Design, generate and review business documents – one platform for PDF and spreadsheets.</p>
          </div>
          ${siteFooterGroups.map((group) => `
            <details class="co-footer__group" open>
              <summary>${group.title}${icon('chevron', 16)}</summary>
              <nav aria-label="${group.title}">${group.links.map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}</nav>
            </details>`).join('')}
        </div>
        <div class="co-footer__bottom">
          <span>Copyright © ${new Date().getFullYear()} ${pvadBrand.displayName}. All rights reserved.</span>
          <span class="co-footer__meta">
            <span title="Commit ${pvadCommit}">${pvadBrand.displayName} ${pvadVersion}</span>
            <button type="button" class="co-footer__button" data-pvad-storage-settings>Storage settings</button>
          </span>
        </div>
      </div>
    </footer>
  `;
}

/** Breadcrumbs: [label, href] pairs; the last item is the current page, an item without href is plain text. */
export function renderCrumbs(items) {
  return `
    <nav class="co-crumbs" aria-label="Breadcrumb">
      <ol>${items.map(([label, href], index) => index === items.length - 1
        ? `<li aria-current="page">${label}</li>`
        : href ? `<li><a href="${href}">${label}</a></li>` : `<li>${label}</li>`).join('')}</ol>
    </nav>`;
}

/** Closing call to action; the same trial facts as the Company pricing page (30 days, full product, no credit card). */
export function renderTrialCallout() {
  return `
    <section class="co-section co-section--closing">
      <div class="co-container">
        <div class="co-cta">
          <div>
            <h2>Try PVADE for 30 days.</h2>
            <p>Full product access, no credit card. Talk to us for migrations and larger rollouts.</p>
          </div>
          <div class="co-actions">
            <a class="co-button co-button--light" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>
            <a class="co-button co-button--ghost" href="${companyPage('contact')}">Contact sales</a>
          </div>
        </div>
      </div>
    </section>
  `;
}
