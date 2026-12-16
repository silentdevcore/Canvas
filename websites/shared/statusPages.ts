import { displayDiagnosticCode, displaySystemMessage } from './diagnosticPresentation.ts';

export type PvadStatusKey =
  | 'badRequest' | 'unauthenticated' | 'sessionExpired' | 'forbidden'
  | 'entitlementDenied' | 'suspended' | 'trialExpired' | 'notFound'
  | 'conflict' | 'expiredLink' | 'fileTooLarge' | 'rateLimited'
  | 'requestTimeout'
  | 'unexpected' | 'upstreamUnavailable' | 'unavailable' | 'maintenance'
  | 'timeout' | 'offline' | 'incompatibleVersion' | 'unsupportedBrowser';

export type PvadStatusAction = 'back' | 'home' | 'reload' | 'retry' | 'signIn' | 'subscription' | 'support';
export type PvadStatusRetryPolicy = 'none' | 'manual';

export interface PvadStatusDefinition {
  httpStatus: number | null;
  title: string;
  message: string;
  primaryAction: PvadStatusAction;
}

export interface PvadStatusPageOptions {
  product?: string;
  title?: string;
  message?: string;
  workState?: string;
  diagnosticCode?: string;
  correlationId?: string;
  primaryAction?: PvadStatusAction;
  primaryLabel?: string;
  secondaryAction?: PvadStatusAction;
  secondaryHref?: string;
  secondaryLabel?: string;
  backHref?: string;
  homeHref?: string;
  signInHref?: string;
  subscriptionHref?: string;
  supportHref?: string;
  allowedOrigins?: string;
  /** Trusted markup of the site's own header (e.g. `renderSiteHeader()`); never customer input. */
  header?: string;
  /** Trusted markup of the site's own footer (e.g. `renderSiteFooter()`); never customer input. */
  footer?: string;
  /** Popular destinations shown beside the message ("Popular pages"). */
  links?: ReadonlyArray<{ title: string; text?: string; href: string }>;
  /** Trusted logo markup for the slim default header, e.g. `pvadeLogo()` from brandLogo.js. */
  logo?: string;
  /** Legal links for the slim default footer, so every page keeps them reachable. */
  legalLinks?: ReadonlyArray<{ label: string; href: string }>;
}

export type PvadStatusCategory =
  | 'signIn' | 'access' | 'subscription' | 'page' | 'request' | 'service' | 'connection' | 'app';
/** Who can act: wait (nothing to do), fix (the person can solve it), stop (a fault or a block). */
export type PvadStatusTone = 'wait' | 'fix' | 'stop';

export interface PvadStatusPresentation {
  category: PvadStatusCategory;
  categoryLabel: string;
  tone: PvadStatusTone;
  /** Stroke paths of a 24 × 24 icon, drawn with `fill="none" stroke="currentColor"`. */
  icon: readonly string[];
}

export interface PvadStatusPageModel extends PvadStatusDefinition {
  statusKey: PvadStatusKey;
  retryPolicy: PvadStatusRetryPolicy;
  secondaryAction?: PvadStatusAction;
  diagnosticCode?: string;
  correlationId?: string;
  supportHref: string;
}

interface PvadBrowserTelemetryBridge {
  record(type: string, outcome: string, values?: { name?: string; correlationId?: string }): void;
}

function browserTelemetry(): PvadBrowserTelemetryBridge | undefined {
  const bridge = globalThis as typeof globalThis & {
    __pvadBrowserTelemetry?: PvadBrowserTelemetryBridge;
  };
  return bridge.__pvadBrowserTelemetry;
}

export function recordStatusPageShown(statusKey: PvadStatusKey, correlationId?: string) {
  browserTelemetry()?.record('status_page', 'shown', { name: statusKey, correlationId });
}

export function recordStatusRecoverySelected(action: PvadStatusAction | 'account', correlationId?: string) {
  browserTelemetry()?.record('status_recovery', 'selected', { name: action, correlationId });
}

const STATUS_DEFINITIONS: Readonly<Record<PvadStatusKey, PvadStatusDefinition>> = Object.freeze({
  badRequest: {
    httpStatus: 400,
    title: 'Request could not be processed',
    message: 'The request is incomplete, invalid, or no longer supported.',
    primaryAction: 'back',
  },
  unauthenticated: {
    httpStatus: 401,
    title: 'Sign in required',
    message: 'Sign in to continue to this protected area.',
    primaryAction: 'signIn',
  },
  sessionExpired: {
    httpStatus: 401,
    title: 'Your session expired',
    message: 'Your work remains in your account. Sign in again to continue.',
    primaryAction: 'signIn',
  },
  forbidden: {
    httpStatus: 403,
    title: 'Access not permitted',
    message: 'Your account does not have permission to use this capability.',
    primaryAction: 'home',
  },
  entitlementDenied: {
    httpStatus: 403,
    title: 'Subscription access required',
    message: 'This capability is not included in the active subscription.',
    primaryAction: 'subscription',
  },
  suspended: {
    httpStatus: 403,
    title: 'Account access is suspended',
    message: 'Contact your organization administrator or PVADE Support before trying again.',
    primaryAction: 'support',
  },
  trialExpired: {
    httpStatus: 403,
    title: 'Your Designer trial has expired',
    message: 'Your documents remain in your account. An active subscription is required to continue.',
    primaryAction: 'subscription',
  },
  notFound: {
    httpStatus: 404,
    title: 'Page not found',
    message: 'The address may be incorrect, or the page may have moved.',
    primaryAction: 'home',
  },
  conflict: {
    httpStatus: 409,
    title: 'A newer change is available',
    message: 'Reload the latest version before applying your changes again.',
    primaryAction: 'reload',
  },
  requestTimeout: {
    httpStatus: 408,
    title: 'Request timed out',
    message: 'The request did not finish in time. Check the current state before trying again.',
    primaryAction: 'retry',
  },
  expiredLink: {
    httpStatus: 410,
    title: 'This link has expired',
    message: 'Request a new link and use only the most recent message.',
    primaryAction: 'home',
  },
  fileTooLarge: {
    httpStatus: 413,
    title: 'File is too large',
    message: 'Choose a smaller file or reduce its size before trying again.',
    primaryAction: 'back',
  },
  rateLimited: {
    httpStatus: 429,
    title: 'Too many requests',
    message: 'Wait a moment before trying again.',
    primaryAction: 'retry',
  },
  unexpected: {
    httpStatus: 500,
    title: 'Something went wrong',
    message: 'PVADE could not complete this request. Your saved work remains available.',
    primaryAction: 'retry',
  },
  upstreamUnavailable: {
    httpStatus: 502,
    title: 'A required service is unavailable',
    message: 'The application is available, but a required service did not respond correctly.',
    primaryAction: 'retry',
  },
  unavailable: {
    httpStatus: 503,
    title: 'Service temporarily unavailable',
    message: 'PVADE is temporarily unavailable. Try again shortly.',
    primaryAction: 'retry',
  },
  maintenance: {
    httpStatus: 503,
    title: 'Planned maintenance',
    message: 'PVADE is undergoing planned maintenance. Your stored documents are not affected.',
    primaryAction: 'retry',
  },
  timeout: {
    httpStatus: 504,
    title: 'The request took too long',
    message: 'The operation did not finish in time. Its status may still be available after reloading.',
    primaryAction: 'retry',
  },
  offline: {
    httpStatus: null,
    title: 'You are offline',
    message: 'Reconnect to continue. Changes that were already saved remain available.',
    primaryAction: 'retry',
  },
  incompatibleVersion: {
    httpStatus: null,
    title: 'Update required',
    message: 'This application version is not compatible with the PVADE API. Reload to get the latest version.',
    primaryAction: 'reload',
  },
  unsupportedBrowser: {
    httpStatus: null,
    title: 'Browser not supported',
    message: 'Open PVADE in a current version of a supported browser.',
    primaryAction: 'support',
  },
});

const CATEGORY_LABELS: Readonly<Record<PvadStatusCategory, string>> = Object.freeze({
  signIn: 'Sign-in',
  access: 'Access',
  subscription: 'Subscription',
  page: 'Page',
  request: 'Request',
  service: 'Service',
  connection: 'Connection',
  app: 'Application',
});

const ICONS = Object.freeze({
  search: ['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M20 20l-4.35-4.35'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  clock: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 7v5l3 2'],
  alert: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  wrench: ['M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z'],
  offline: ['M2 2l20 20', 'M8.5 16.4a5 5 0 0 1 7 0', 'M5 12.5a10 10 0 0 1 4.2-2.3', 'M19 12.5a10 10 0 0 0-2.6-1.7', 'M1.5 9a15 15 0 0 1 4.6-2.8', 'M10.7 5.1A15 15 0 0 1 22.5 9', 'M12 20h.01'],
  refresh: ['M21 4v6h-6', 'M20.5 15a9 9 0 1 1-2.1-9.4L21 10'],
});

const CATEGORY_ICONS: Readonly<Record<PvadStatusCategory, readonly string[]>> = Object.freeze({
  signIn: ICONS.lock, access: ICONS.lock, subscription: ICONS.clock, page: ICONS.search,
  request: ICONS.alert, service: ICONS.alert, connection: ICONS.offline, app: ICONS.refresh,
});

const STATUS_PRESENTATION: Readonly<Record<PvadStatusKey, { category: PvadStatusCategory; tone: PvadStatusTone; icon?: readonly string[] }>> = Object.freeze({
  badRequest: { category: 'page', tone: 'fix' },
  unauthenticated: { category: 'signIn', tone: 'fix' },
  sessionExpired: { category: 'signIn', tone: 'fix', icon: ICONS.clock },
  forbidden: { category: 'access', tone: 'fix' },
  entitlementDenied: { category: 'subscription', tone: 'fix', icon: ICONS.lock },
  suspended: { category: 'access', tone: 'stop' },
  trialExpired: { category: 'subscription', tone: 'fix' },
  notFound: { category: 'page', tone: 'wait' },
  conflict: { category: 'request', tone: 'fix', icon: ICONS.refresh },
  expiredLink: { category: 'page', tone: 'fix', icon: ICONS.clock },
  fileTooLarge: { category: 'request', tone: 'fix' },
  rateLimited: { category: 'request', tone: 'fix', icon: ICONS.clock },
  requestTimeout: { category: 'request', tone: 'stop', icon: ICONS.clock },
  unexpected: { category: 'service', tone: 'stop' },
  upstreamUnavailable: { category: 'service', tone: 'stop' },
  unavailable: { category: 'service', tone: 'stop' },
  maintenance: { category: 'service', tone: 'stop', icon: ICONS.wrench },
  timeout: { category: 'request', tone: 'stop', icon: ICONS.clock },
  offline: { category: 'connection', tone: 'stop' },
  incompatibleVersion: { category: 'app', tone: 'fix' },
  unsupportedBrowser: { category: 'app', tone: 'fix', icon: ICONS.alert },
});

/** Category, tone and icon shared by the Designer and the websites, so every status page reads the same way. */
export function getStatusPresentation(statusKey: PvadStatusKey): PvadStatusPresentation {
  getStatusDefinition(statusKey);
  const entry = STATUS_PRESENTATION[statusKey];
  return {
    category: entry.category,
    categoryLabel: CATEGORY_LABELS[entry.category],
    tone: entry.tone,
    icon: entry.icon ?? CATEGORY_ICONS[entry.category],
  };
}

/** Eyebrow line above the title, e.g. "Page · 404"; statuses without an HTTP code show the category only. */
export function statusEyebrow(categoryLabel: string, httpStatus: number | null) {
  return httpStatus ? `${categoryLabel} · ${httpStatus}` : categoryLabel;
}

function renderStatusIcon(paths: readonly string[]) {
  return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${paths.map((d) => `<path d="${d}"></path>`).join('')}</svg>`;
}

const ACTION_LABELS = Object.freeze({
  back: 'Go back',
  home: 'Go home',
  reload: 'Reload',
  retry: 'Try again',
  signIn: 'Sign in',
  subscription: 'View subscription',
  support: 'Contact support',
});

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function safeHref(value: string, fallback = '/', allowedOrigins: string[] = []) {
  if (!value) return fallback;
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return fallback;
    if (url.origin !== window.location.origin && !allowedOrigins.includes(url.origin)) return fallback;
    return url.href;
  } catch {
    return fallback;
  }
}

export function getStatusDefinition(statusKey: PvadStatusKey) {
  const definition = STATUS_DEFINITIONS[statusKey];
  if (!definition) throw new Error(`Unknown PVADE status key: ${statusKey}`);
  return definition;
}

export function getStatusCatalog() {
  return Object.entries(STATUS_DEFINITIONS).map(([statusKey, definition]) => ({
    statusKey,
    ...definition,
  }));
}

export function createStatusPageModel(
  statusKey: PvadStatusKey,
  options: PvadStatusPageOptions = {},
): PvadStatusPageModel {
  const definition = getStatusDefinition(statusKey);
  return {
    statusKey,
    ...definition,
    retryPolicy:
      definition.primaryAction === 'retry' || definition.primaryAction === 'reload'
        ? 'manual'
        : 'none',
    secondaryAction: options.secondaryAction,
    diagnosticCode: options.diagnosticCode,
    correlationId: options.correlationId,
    supportHref: options.supportHref || '/support',
  };
}

export function renderStatusPage(statusKey: PvadStatusKey, options: PvadStatusPageOptions = {}) {
  const definition = getStatusDefinition(statusKey);
  const product = options.product || 'PVADE';
  const candidateAction = options.primaryAction;
  const action: PvadStatusAction = candidateAction && candidateAction in ACTION_LABELS
    ? candidateAction
    : definition.primaryAction;
  const hrefs: Record<PvadStatusAction, string> = {
    back: options.backHref || '/',
    home: options.homeHref || '/',
    reload: window.location.href,
    retry: window.location.href,
    signIn: options.signInHref || '/login',
    subscription: options.subscriptionHref || '/subscription',
    support: options.supportHref || '/support',
  };
  const diagnosticParts = [displayDiagnosticCode(options.diagnosticCode), options.correlationId].filter(Boolean);
  const allowedOrigins = (options.allowedOrigins || '').split(',').map(value => value.trim()).filter(Boolean);
  const presentation = getStatusPresentation(statusKey);
  const eyebrow = statusEyebrow(presentation.categoryLabel, definition.httpStatus);
  const title = displaySystemMessage(options.title || definition.title);
  const message = displaySystemMessage(options.message || definition.message);
  const link = (href: string) => escapeHtml(safeHref(href, '/', allowedOrigins));
  const productLabel = product.replace(/^PVADE\s+/, '');
  const header = options.header ?? `
    <header class="pvad-status-header">
      <a class="pvad-status-header__brand" href="${link(hrefs.home)}" aria-label="${escapeHtml(product)} home">${options.logo ?? '<span class="pvad-status-header__wordmark">PVADE</span>'}</a>
      ${productLabel && productLabel !== product ? `<span class="pvad-status-header__divider" aria-hidden="true"></span><span class="pvad-status-header__product">${escapeHtml(productLabel)}</span>` : ''}
    </header>`;
  const legal = (options.legalLinks ?? [])
    .map((item) => `<a href="${link(item.href)}">${escapeHtml(item.label)}</a>`).join('');
  const footer = options.footer ?? `
    <footer class="pvad-status-footer">
      <span>Need help? <a href="${link(options.supportHref || '/support')}">Contact PVADE Support</a></span>
      ${legal ? `<nav class="pvad-status-footer__legal" aria-label="Legal">${legal}</nav>` : ''}
    </footer>`;
  const links = (options.links ?? []).map((item) => `
          <a class="pvad-status-links__item" href="${link(item.href)}">
            <span><strong>${escapeHtml(item.title)}</strong>${item.text ? `<span>${escapeHtml(item.text)}</span>` : ''}</span>
            <span class="pvad-status-links__arrow" aria-hidden="true">→</span>
          </a>`).join('');
  const diagnostic = diagnosticParts.join(' / ');

  return `
    <div class="pvad-status-shell">
      ${header}
      <main class="pvad-status-page pvad-status-page--${presentation.tone}" data-status-key="${escapeHtml(statusKey)}"${options.correlationId ? ` data-correlation-id="${escapeHtml(options.correlationId)}"` : ''}>
        <section class="pvad-status-page__content${links ? ' has-links' : ''}" aria-labelledby="pvad-status-title" aria-live="polite" aria-atomic="true">
          <div class="pvad-status-page__text">
            <span class="pvad-status-page__icon" aria-hidden="true">${renderStatusIcon(presentation.icon)}</span>
            <p class="pvad-status-page__code">${escapeHtml(eyebrow)}</p>
            <h1 id="pvad-status-title" tabindex="-1">${escapeHtml(title)}</h1>
            <p class="pvad-status-page__message">${escapeHtml(message)}</p>
            ${options.workState ? `<p class="pvad-status-page__work-state">${escapeHtml(options.workState)}</p>` : ''}
            <div class="pvad-status-page__actions">
              <a class="pvad-button pvad-button--primary" href="${link(hrefs[action])}" data-status-action="${escapeHtml(action)}">${escapeHtml(options.primaryLabel || ACTION_LABELS[action])}</a>
              ${options.secondaryHref && options.secondaryLabel ? `<a class="pvad-button pvad-button--secondary" href="${link(options.secondaryHref)}">${escapeHtml(options.secondaryLabel)}</a>` : ''}
            </div>
            ${diagnostic ? `<details class="pvad-status-page__diagnostic"><summary>Technical details for support</summary><div><code>${escapeHtml(diagnostic)}</code><button type="button" data-copy-diagnostic="${escapeHtml(diagnostic)}">Copy</button></div></details>` : ''}
          </div>
          ${links ? `<nav class="pvad-status-links" aria-label="Popular pages">${links}</nav>` : ''}
        </section>
      </main>
      ${footer}
    </div>`;
}

export function bindStatusPage(container: Document | Element = document) {
  const heading = container.querySelector<HTMLElement>('#pvad-status-title');
  heading?.focus({ preventScroll: true });
  const page = container.querySelector<HTMLElement>('.pvad-status-page');
  if (page?.dataset.statusKey)
    recordStatusPageShown(page.dataset.statusKey as PvadStatusKey, page.dataset.correlationId);
  container.querySelector<HTMLElement>('[data-status-action]')?.addEventListener('click', (event) => {
    const action = (event.currentTarget as HTMLElement).dataset.statusAction;
    if (action) recordStatusRecoverySelected(action as PvadStatusAction, page?.dataset.correlationId);
  });
  container.querySelector('[data-copy-diagnostic]')?.addEventListener('click', async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    try {
      await navigator.clipboard.writeText(button.dataset.copyDiagnostic || '');
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy unavailable';
    }
  });
}
