import { siteLinks } from '../../../shared/siteLinks.js';
import { icon } from '../../../shared/siteChrome.js';
import { accountOverview } from '../api';
import type {
  AccountOrganizationResponse,
  AccountSubscriptionResponse,
  AccountSubscriptionUsageResponse,
  UserInfo,
} from '../api';
import { escapeHtml, primaryProductAction } from '../shell';
import { registerAccountStateReset } from '../accountContext';
import { accountPermissions, hasAccountPermission } from '../permissions';
import { capabilityLabel, statusBadge, subscriptionStatusLabel, subscriptionStatusTone } from '../labels';

// Overview (checklists/Account-Redesign.md, decision O1): status, dates, seats and usage come only from the existing
// account endpoints and only when the user may read them. Every request is optional: the page renders without it.
interface DashboardPageState {
  organization: AccountOrganizationResponse | null;
  subscription: AccountSubscriptionResponse | null;
  usage: AccountSubscriptionUsageResponse | null;
  members: number | null;
  serviceAccounts: number | null;
  sessions: number | null;
  loading: boolean;
  loaded: boolean;
  failed: string[];
}

const emptyState = (): DashboardPageState => ({
  organization: null, subscription: null, usage: null, members: null, serviceAccounts: null, sessions: null,
  loading: false, loaded: false, failed: [],
});
const state: DashboardPageState = emptyState();
// F-02 (checklists/Websites-Review-AI-Handoff.md): every reset (organization switch, sign-out) starts a new
// generation; an answer from an older generation or another user/organization is dropped, so it can neither show
// the old organization's figures nor touch the new one's loading state.
let generation = 0;
registerAccountStateReset(() => { generation += 1; Object.assign(state, emptyState()); });
const contextOf = (user: UserInfo) => `${user.id}|${user.activeOrganizationId ?? user.organizations[0]?.id ?? ''}`;
let loadedContext = '';

// V-02 (checklists/Websites-Review-AI-Handoff.md): missing rights (403), a missing record (404) or an expired session
// (401, handled by the session flow) hide a figure silently; any other failure (API unreachable, server error) is
// named on the page with a retry. A failed read is never shown as a number.
const isTechnicalFailure = (error: unknown) => ![401, 403, 404].includes((error as { status?: number } | null)?.status ?? 0);

async function optional<T>(allowed: boolean, load: () => Promise<T | null>, label: string, failed: string[]): Promise<T | null> {
  if (!allowed) return null;
  try { return await load(); } catch (error) {
    if (isTechnicalFailure(error) && !failed.includes(label)) failed.push(label);
    return null;
  }
}

async function loadOverview(user: UserInfo): Promise<void> {
  if (state.loading || state.loaded) return;
  const started = generation;
  const context = contextOf(user);
  loadedContext = context;
  state.loading = true;
  const can = (permission: Parameters<typeof hasAccountPermission>[1]) => hasAccountPermission(user, permission);
  const failed: string[] = [];
  const [organization, subscription, usage, members, serviceAccounts, sessions] = await Promise.all([
    optional(can(accountPermissions.organizationRead), accountOverview.organization, 'Organization', failed),
    optional(can(accountPermissions.subscriptionRead), accountOverview.subscription, 'Subscription', failed),
    optional(can(accountPermissions.subscriptionRead), accountOverview.usage, 'Usage', failed),
    optional(can(accountPermissions.membersRead), accountOverview.members, 'Members', failed),
    optional(can(accountPermissions.serviceAccountsRead), accountOverview.serviceAccounts, 'Service accounts', failed),
    optional(can(accountPermissions.sessionsManage), accountOverview.sessions, 'Sessions', failed),
  ]);
  if (started !== generation || context !== loadedContext) return;
  const retryHadFocus = document.activeElement?.id === 'account-overview-retry';
  Object.assign(state, {
    organization, subscription, usage,
    members: members?.filter((member) => member.membershipStatus !== 'Removed').length ?? null,
    serviceAccounts: serviceAccounts?.filter((account) => account.isActive).length ?? null,
    sessions: sessions?.filter((session) => session.isActive).length ?? null,
    loading: false,
    loaded: true,
    failed,
  });
  window.dispatchEvent(new Event('pvad:rerender'));
  if (retryHadFocus) {
    // Keep the keyboard position: back on Retry if reads still fail, otherwise on the page heading.
    const target = document.querySelector<HTMLElement>('#account-overview-retry')
      || document.querySelector<HTMLElement>('.account-page-header h1');
    if (target && !target.matches('button')) target.setAttribute('tabindex', '-1');
    target?.focus();
  }
}

// Retry reads again for the user and organization the page currently shows; the generation/context guard of
// loadOverview still applies (an answer that arrives after a switch or sign-out is dropped). One delegated listener.
// Registered on first render, not on import (the module is also imported by Node tests without a document).
let shownUser: UserInfo | null = null;
let retryListening = false;
function listenForRetry(): void {
  if (retryListening || typeof document === 'undefined') return;
  retryListening = true;
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('#account-overview-retry')) return;
    if (state.loading || !shownUser || location.pathname !== '/dashboard') return;
    state.loaded = false;
    void loadOverview(shownUser);
    window.dispatchEvent(new Event('pvad:rerender'));
    document.querySelector<HTMLElement>('#account-overview-retry')?.focus();
  });
}

const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function statusOf(subscription: AccountSubscriptionResponse): string {
  if (subscription.status === 'Trialing' && subscription.trialEndsAt) {
    const days = Math.ceil((new Date(subscription.trialEndsAt).getTime() - Date.now()) / 86_400_000);
    if (days > 0) return statusBadge(`Trial · ${plural(days, 'day')} left`, 'warn');
  }
  return statusBadge(subscriptionStatusLabel(subscription.status), subscriptionStatusTone(subscription.status));
}

function renderFigures(subscription: AccountSubscriptionResponse | null, usage: AccountSubscriptionUsageResponse | null): string {
  if (!subscription) return '';
  const cards: string[] = [];
  const period = subscription.trialEndsAt
    ? ['Trial ends', subscription.trialEndsAt, `Started ${formatDate(subscription.startsAt)}`]
    : subscription.cancellationEffectiveAt ? ['Cancellation', subscription.cancellationEffectiveAt, 'Access remains available until this date']
      : subscription.currentPeriodEndsAt ? ['Current period ends', subscription.currentPeriodEndsAt, `Edition ${subscription.edition}`] : null;
  if (period) cards.push(`<article><span>${period[0]}</span><strong>${formatDate(period[1])}</strong><small>${escapeHtml(period[2])}</small></article>`);
  const seatShare = subscription.seatLimit ? Math.min(100, Math.round((subscription.assignedSeats / subscription.seatLimit) * 100)) : null;
  cards.push(`<article><span>Seats</span><strong>${subscription.assignedSeats}${subscription.seatLimit ? ` / ${subscription.seatLimit}` : ''}</strong>
    ${seatShare === null ? '<small>No seat limit</small>' : `<span class="account-meter" aria-hidden="true"><i style="width:${seatShare}%"></i></span><small>assigned of your limit</small>`}</article>`);
  if (usage) {
    const top = [...usage.items].sort((a, b) => b.quantity - a.quantity).slice(0, 2)
      .map((item) => `${capabilityLabel(item.capability)} ${item.quantity}`).join(' · ');
    cards.push(`<article><span>Usage this period</span><strong>${usage.totalQuantity}</strong><small>${escapeHtml(top || 'No usage recorded yet')}</small></article>`);
  }
  return `<section class="account-summary" aria-label="Subscription summary">${cards.join('')}</section>`;
}

function renderShortcuts(user: UserInfo): string {
  const can = (permission: Parameters<typeof hasAccountPermission>[1]) => hasAccountPermission(user, permission);
  const rows: Array<[string, string, string, string]> = [];
  if (can(accountPermissions.organizationRead))
    rows.push(['/organization', 'users', can(accountPermissions.membersInvite) ? 'Invite team members' : 'Organization members',
      state.members === null ? 'Organization' : `${plural(state.members, 'member')} · Organization`]);
  if (can(accountPermissions.serviceAccountsRead))
    rows.push(['/developer-access', 'key', can(accountPermissions.serviceAccountsManage) ? 'Create an API key' : 'Service accounts and API keys',
      state.serviceAccounts === null ? 'Developer access' : `${plural(state.serviceAccounts, 'service account')} · Developer access`]);
  if (can(accountPermissions.sessionsManage))
    rows.push(['/security', 'lock', 'Review active sessions',
      state.sessions === null ? 'Security' : `${plural(state.sessions, 'active session')} · Security`]);
  if (can(accountPermissions.subscriptionRead))
    rows.push(['/subscription', 'card', state.subscription?.edition === 'Trial' ? 'Continue after your Trial' : 'Subscription and plans', 'Subscription']);
  if (!rows.length) return '';
  return `
    <section class="account-section account-shortcuts" aria-labelledby="account-shortcuts-title">
      <h2 id="account-shortcuts-title">Your workspace</h2>
      <ul>${rows.map(([href, glyph, label, detail]) => `
        <li><a href="${href}">${icon(glyph, 17)}<span>${escapeHtml(label)}</span><small>${escapeHtml(detail)}</small>${icon('arrow', 15)}</a></li>`).join('')}</ul>
    </section>`;
}

export function dashboardPage(user: UserInfo): string {
  const organizations = user.organizations || [];
  const active = organizations.find((item) => item.id === user.activeOrganizationId) || organizations[0];
  // An account without an organization makes no organization requests (personal native licensing only).
  // A different user or organization than the one the figures belong to starts over (no reset was triggered).
  if (loadedContext && loadedContext !== contextOf(user)) { generation += 1; Object.assign(state, emptyState()); loadedContext = ''; }
  shownUser = user;
  listenForRetry();
  if (active && !state.loaded && !state.loading) void loadOverview(user);
  const suspended = state.organization?.status === 'Suspended';
  const badge = !active ? statusBadge('Personal account', 'muted') : state.subscription ? statusOf(state.subscription) : '';
  const primary = primaryProductAction(user);
  return `
    <header class="account-page-header">
      <div>
        <h1>${escapeHtml(active?.name || 'Your PVADE account')}</h1>
        <p>Manage your customer identity and continue into PVADE products.</p>
      </div>
      ${badge}
    </header>
    ${suspended ? '<p class="account-message account-message--error" role="alert">This organization is suspended. Contact support to restore access.</p>' : ''}
    ${active && state.failed.length ? `<div class="account-message account-overview-failure" role="status">
      <p>Some details could not be loaded: ${escapeHtml(state.failed.join(', '))}. They are hidden until they load.</p>
      <button class="pvad-button pvad-button--secondary" id="account-overview-retry" type="button"${state.loading ? ' aria-disabled="true"' : ''}>${state.loading ? 'Retrying...' : 'Retry'}</button>
    </div>` : ''}
    ${active ? renderFigures(state.subscription, state.usage) : ''}
    <section class="account-section account-continue" aria-labelledby="account-continue-title">
      <div><h2 id="account-continue-title">Continue working</h2><p>Open the product surface or guidance that matches your next task.</p></div>
      <div class="account-tiles">
        <a class="account-tile" href="${primary.href}">${icon(primary.icon, 20)}<strong>${primary.label}</strong>
          <span>${primary.href === '/licenses' ? 'Personal licenses for the native libraries.' : 'Templates, data binding and PDF output.'}</span></a>
        <a class="account-tile" href="${siteLinks.documentation}">${icon('book', 20)}<strong>Read documentation</strong><span>Guides, element reference, SDKs and migration.</span></a>
        <a class="account-tile" href="${siteLinks.demo}">${icon('play', 20)}<strong>Explore demos</strong><span>Examples with input, output and source.</span></a>
      </div>
    </section>
    ${active ? renderShortcuts(user) : ''}
  `;
}
