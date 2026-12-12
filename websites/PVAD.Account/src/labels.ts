// Readable labels for values the API returns as enum names (checklists/Account-Redesign.md, decision Q).
// The keys are the backend enums (PVAD.Domain: OrganizationSubscription, OrganizationMembership,
// AccountClosureRequest, OfflineLicenseStatus). An unknown value is shown as it comes, so nothing is hidden.
import { escapeHtml } from './shell';

export type StatusTone = 'ok' | 'warn' | 'muted';

const subscriptionStatus: Record<string, [string, StatusTone]> = {
  Pending: ['Pending', 'warn'],
  Trialing: ['Trial', 'warn'],
  Active: ['Active', 'ok'],
  PastDue: ['Payment overdue', 'warn'],
  GracePeriod: ['Grace period', 'warn'],
  Suspended: ['Suspended', 'muted'],
  Cancelled: ['Cancelled', 'muted'],
  Expired: ['Expired', 'muted'],
};

const generalStatus: Record<string, [string, StatusTone]> = {
  Active: ['Active', 'ok'],
  Invited: ['Invited', 'warn'],
  Suspended: ['Suspended', 'muted'],
  Removed: ['Removed', 'muted'],
  Revoked: ['Revoked', 'muted'],
  Replaced: ['Replaced', 'muted'],
  Expired: ['Expired', 'muted'],
  Pending: ['Pending', 'warn'],
  Cancelled: ['Cancelled', 'muted'],
  Completed: ['Completed', 'muted'],
};

const billingPeriod: Record<string, string> = { None: 'No billing period', Monthly: 'Monthly billing', Annual: 'Annual billing' };
const deploymentMode: Record<string, string> = { Cloud: 'Cloud', OnPremise: 'On-Premise', Hybrid: 'Hybrid' };
const accountType: Record<string, string> = { IndividualDeveloper: 'Individual developer', Company: 'Company account' };
const closureTarget: Record<string, string> = { User: 'Personal account', Organization: 'Organization' };

export const subscriptionStatusLabel = (value: string) => subscriptionStatus[value]?.[0] ?? value;
export const subscriptionStatusTone = (value: string): StatusTone => subscriptionStatus[value]?.[1] ?? 'muted';
export const statusLabel = (value: string) => generalStatus[value]?.[0] ?? value;
export const statusTone = (value: string): StatusTone => generalStatus[value]?.[1] ?? 'muted';
export const billingPeriodLabel = (value: string) => billingPeriod[value] ?? `${value} billing`;
export const deploymentModeLabel = (value: string) => deploymentMode[value] ?? value;
export const accountTypeLabel = (value: string) => accountType[value] ?? value;
export const closureTargetLabel = (value: string) => closureTarget[value] ?? value;

const acronyms: Record<string, string> = { pdf: 'PDF', api: 'API', ui: 'UI', ua: 'UA', json: 'JSON', csv: 'CSV', xls: 'XLS', xlsx: 'XLSX', sdk: 'SDK', ocr: 'OCR' };

/** "migration.pdf.code" → "Migration · PDF · Code"; "spreadsheet.conditional-formatting" → "Spreadsheet · Conditional formatting". */
export function capabilityLabel(value: string): string {
  return value.split('.').filter(Boolean).map((segment) => {
    const words = segment.split(/[-_]+/).filter(Boolean).map((word) => acronyms[word.toLowerCase()] ?? word.toLowerCase());
    const text = words.join(' ');
    return acronyms[segment.toLowerCase()] ?? text.charAt(0).toUpperCase() + text.slice(1);
  }).join(' · ');
}

/** A status badge in the shared look; the text is the readable label (escaped here). */
export function statusBadge(label: string, tone: StatusTone): string {
  return `<span class="account-status${tone === 'ok' ? ' account-status--ok' : tone === 'muted' ? ' account-status--muted' : ''}">${escapeHtml(label)}</span>`;
}
