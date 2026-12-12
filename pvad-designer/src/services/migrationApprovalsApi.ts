export type MigrationApprovalStatus = 'pending' | 'approved' | 'declined' | 'cancelled';

export interface MigrationApproval {
  id: string;
  capability: string;
  provider: string;
  providerName: string;
  status: MigrationApprovalStatus;
  message: string | null;
  requestedAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  requestedByMe: boolean;
}

const endpoint = '/api/pvad/v1/designer/migration-approvals';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(new Error(body?.detail || body?.title || `HTTP ${response.status}`), { status: response.status });
  }
  return body as T;
}

export const listMigrationApprovals = (): Promise<MigrationApproval[]> => request(endpoint);

export const requestMigrationApproval = (capability: string, provider: string, message: string): Promise<MigrationApproval> =>
  request(endpoint, { method: 'POST', body: JSON.stringify({ capability, provider, message: message.trim() || null }) });

export const cancelMigrationApproval = (id: string): Promise<MigrationApproval> =>
  request(`${endpoint}/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
