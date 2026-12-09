import { displaySystemMessage } from '../../../shared/diagnosticPresentation';
import { escapeHtml } from '../shell';
import { getAccountSubscription, getAccountSubscriptionSeats } from '../api';
import type { ApiError, AccountSubscriptionResponse, AccountSubscriptionSeatResponse } from '../api';
import { registerAccountStateReset } from '../accountContext';
import { companyPage } from '../../../shared/siteLinks.js';
import { accountTypeLabel, billingPeriodLabel, capabilityLabel, deploymentModeLabel, statusBadge, statusLabel, statusTone, subscriptionStatusLabel, subscriptionStatusTone } from '../labels';

interface SubscriptionPageState {
  subscription: AccountSubscriptionResponse | null;
  seats: AccountSubscriptionSeatResponse[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const state: SubscriptionPageState = {
  subscription: null,
  seats: [],
  loading: false,
  loaded: false,
  error: null,
};
registerAccountStateReset(() => {
  Object.assign(state, {
    subscription: null,
    seats: [],
    loading: false,
    loaded: false,
    error: null,
  });
});

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : '—';
}

function lifecycleDate(subscription: AccountSubscriptionResponse): {
  label: string;
  value: string;
  detail: string;
} {
  if (subscription.cancellationEffectiveAt) {
    return {
      label: 'Cancellation',
      value: formatDate(subscription.cancellationEffectiveAt),
      detail: 'Access remains available until this date',
    };
  }
  if (subscription.gracePeriodEndsAt) {
    return {
      label: 'Grace period ends',
      value: formatDate(subscription.gracePeriodEndsAt),
      detail: 'Resolve the subscription before access is restricted',
    };
  }
  if (subscription.trialEndsAt) {
    return {
      label: 'Trial ends',
      value: formatDate(subscription.trialEndsAt),
      detail: `Started ${formatDate(subscription.startsAt)}`,
    };
  }
  if (subscription.currentPeriodEndsAt) {
    return {
      label: subscription.billingPeriod === 'None' ? 'Current period ends' : 'Renews',
      value: formatDate(subscription.currentPeriodEndsAt),
      detail: billingPeriodLabel(subscription.billingPeriod),
    };
  }
  return {
    label: 'Started',
    value: formatDate(subscription.startsAt),
    detail: billingPeriodLabel(subscription.billingPeriod),
  };
}

function planAction(subscription: AccountSubscriptionResponse): {
  title: string;
  description: string;
  label: string;
  href: string;
} {
  if (subscription.edition === 'Enterprise') {
    return {
      title: 'Enterprise plan',
      description: 'Contact Sales for seat, entitlement, deployment, or support changes.',
      label: 'Contact Sales',
      href: companyPage('contact'),
    };
  }
  if (subscription.edition === 'Premium') {
    return {
      title: 'Need more capacity?',
      description: 'Review Enterprise options for additional seats, On-Premise deployment, and negotiated limits.',
      label: 'Explore Enterprise',
      href: companyPage('pricing'),
    };
  }
  return {
    title: subscription.edition === 'Trial' ? 'Continue after your Trial' : 'Unlock production features',
    description: 'Compare PVADE editions and contact Sales when you are ready. Online checkout is not enabled yet.',
    label: 'Compare plans',
    href: companyPage('pricing'),
  };
}

async function loadSubscription(): Promise<void> {
  if (state.loading) return;
  state.loading = true;
  state.error = null;
  try {
    const [subscription, seats] = await Promise.all([
      getAccountSubscription(),
      getAccountSubscriptionSeats(),
    ]);
    state.subscription = subscription;
    state.seats = seats ?? [];
  } catch (error) {
    state.error = (error as ApiError).message;
  } finally {
    state.loading = false;
    state.loaded = true;
    window.dispatchEvent(new Event('pvad:rerender'));
  }
}

export function subscriptionPage(): string {
  if (!state.loaded && !state.loading) loadSubscription();

  if (!state.subscription) {
    return `
      <header class="account-page-header"><div><h1>Subscription</h1></div></header>
      <section class="account-section">
        <div>${state.error ? `<p role="alert">${escapeHtml(displaySystemMessage(state.error))}</p>` : '<p>Loading your subscription…</p>'}</div>
      </section>
    `;
  }

  const subscription = state.subscription;
  const lifecycle = lifecycleDate(subscription);
  const action = planAction(subscription);
  return `
    <header class="account-page-header">
      <div>
        <h1>Subscription</h1>
        <p>Review your edition, Trial or renewal dates, products, seats, and limits.</p>
      </div>
      ${statusBadge(subscriptionStatusLabel(subscription.status), subscriptionStatusTone(subscription.status))}
    </header>
    <section class="account-summary" aria-label="Subscription summary">
      <article><span>Edition</span><strong>${escapeHtml(subscription.edition)}</strong><small>${escapeHtml(accountTypeLabel(subscription.accountType))}</small></article>
      <article><span>${escapeHtml(lifecycle.label)}</span><strong>${escapeHtml(lifecycle.value)}</strong><small>${escapeHtml(lifecycle.detail)}</small></article>
      <article><span>Seats</span><strong>${subscription.assignedSeats}${subscription.seatLimit ? ` / ${subscription.seatLimit}` : ''}</strong><small>assigned of your limit</small></article>
      <article><span>Deployment</span><strong>${escapeHtml(deploymentModeLabel(subscription.deploymentMode))}</strong><small>${escapeHtml(billingPeriodLabel(subscription.billingPeriod))}</small></article>
    </section>
    <section class="account-section account-plan-action" aria-labelledby="subscription-action-title">
      <div>
        <h2 id="subscription-action-title">${escapeHtml(action.title)}</h2>
        <p>${escapeHtml(action.description)}</p>
      </div>
      <a class="pvad-button pvad-button--primary" href="${escapeHtml(action.href)}">${escapeHtml(action.label)}</a>
    </section>
    <div class="account-profile-forms">
      <div class="account-form">
        <h2>Entitlements</h2>
        <table class="account-table">
          <thead><tr><th>Product</th><th>Enabled</th><th>Limit</th><th>Available until</th></tr></thead>
          <tbody>${subscription.entitlements.map((entitlement) => `
            <tr>
              <td>${escapeHtml(capabilityLabel(entitlement.capability))}</td>
              <td>${entitlement.enabled ? statusBadge('Enabled', 'ok') : statusBadge('Disabled', 'muted')}</td>
              <td>${entitlement.limit === null ? 'Unlimited' : `${entitlement.limit}${entitlement.unit ? ` ${escapeHtml(entitlement.unit)}` : ''}`}</td>
              <td>${entitlement.expiresAt ? formatDate(entitlement.expiresAt) : 'Subscription term'}</td>
            </tr>
          `).join('') || '<tr><td colspan="4">No product entitlements are assigned.</td></tr>'}</tbody>
        </table>
      </div>
      <div class="account-form">
        <h2>Seats</h2>
        <table class="account-table">
          <thead><tr><th>Member</th><th>Status</th><th>Seat assigned</th></tr></thead>
          <tbody>${state.seats.map((seat) => `
            <tr>
              <td>${escapeHtml(seat.displayName)}<br><small>${escapeHtml(seat.email)}</small></td>
              <td>${statusBadge(statusLabel(seat.membershipStatus), statusTone(seat.membershipStatus))}</td>
              <td>${seat.assigned ? 'Yes' : 'No'}</td>
            </tr>
          `).join('') || '<tr><td colspan="3">No seats yet.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}
