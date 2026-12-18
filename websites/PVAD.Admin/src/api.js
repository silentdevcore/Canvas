const authBase = '/api/pvad/v1/auth';
const adminUsersBase = '/api/pvad/v1/admin/users';
const adminOrganizationsBase = '/api/pvad/v1/admin/organizations';
const adminSubscriptionsBase = '/api/pvad/v1/admin/subscriptions';
const adminLicensesBase = '/api/pvad/v1/admin/licenses';
const nativeLicensesBase = '/api/pvad/v1/admin/native-licenses';
const adminServiceAccountsBase = '/api/pvad/v1/admin/service-accounts';
const adminAuditBase = '/api/pvad/v1/admin/audit';
const adminRolesBase = '/api/pvad/v1/admin/roles';
const adminLegalBase = '/api/pvad/v1/admin/legal';
const adminRetentionBase = '/api/pvad/v1/admin/system/retention';

async function request(path, options = {}) {
  const { localForbidden = false, ...fetchOptions } = options;
  let response;
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...options.headers,
      },
    });
  } catch (cause) {
    const error = new Error('PVADE Admin cannot reach the API. Previously loaded data may be stale.');
    error.code = 'PVADUI001';
    error.isOffline = true;
    error.cause = cause;
    window.dispatchEvent(new CustomEvent('pvad:api-offline', { detail: error }));
    throw error;
  }

  if (response.status === 204) {
    window.dispatchEvent(new Event('pvad:api-online'));
    return null;
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const body = contentType.includes('application/json') || contentType.includes('+json')
    ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(body?.detail || body?.title || `Request failed with status ${response.status}.`);
    error.status = response.status;
    error.body = body;
    error.code = body?.code;
    error.traceId = body?.traceId;
    if (response.status === 401)
      window.dispatchEvent(new CustomEvent('pvad:session-expired', { detail: error }));
    else if (response.status === 403 && !localForbidden)
      window.dispatchEvent(new CustomEvent('pvad:access-denied', { detail: error }));
    throw error;
  }

  window.dispatchEvent(new Event('pvad:api-online'));

  return body;
}

export async function currentUser() {
  return request(`${authBase}/me`);
}

export async function login(identifier, password, rememberMe) {
  const { token } = await request(`${authBase}/csrf`);
  return request(`${authBase}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-PVAD-CSRF': token,
    },
    body: JSON.stringify({ identifier, password, rememberMe }),
  });
}

export async function logout() {
  const { token } = await request(`${authBase}/csrf`);
  return request(`${authBase}/logout`, {
    method: 'POST',
    headers: {
      'X-PVAD-CSRF': token,
    },
  });
}

export async function getAdminRetentionStatus() {
  return request(adminRetentionBase);
}

export async function runAdminRetentionDryRun() {
  return adminMutation(`${adminRetentionBase}/dry-run`, 'POST');
}

export async function getAdminDueClosures(skip = 0, limit = 50) {
  return request(`${adminRetentionBase}/closures?${new URLSearchParams({ skip: String(skip), limit: String(limit) })}`);
}

export async function getAdminClosureErasurePlan(requestId) {
  return request(`${adminRetentionBase}/closures/${encodeURIComponent(requestId)}/plan`);
}

export async function getAdminDocumentErasurePlan(documentId) {
  return request(`${adminRetentionBase}/documents/${encodeURIComponent(documentId)}/plan`);
}

export async function getAdminRetentionLegalHolds(includeReleased = false) {
  return request(`${adminRetentionBase}/legal-holds?includeReleased=${includeReleased}`);
}

export async function createAdminRetentionLegalHold(category, organizationId, reason) {
  return adminMutation(`${adminRetentionBase}/legal-holds`, 'POST', {
    category,
    organizationId: organizationId || null,
    reason,
  });
}

export async function releaseAdminRetentionLegalHold(holdId, reason) {
  return adminMutation(`${adminRetentionBase}/legal-holds/${encodeURIComponent(holdId)}/release`, 'POST', { reason });
}

export async function getAdminUsers({ search = '', status = '', page = 1, pageSize = 25 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  return request(`${adminUsersBase}?${query}`);
}

export async function getAdminUser(userId) {
  return request(`${adminUsersBase}/${encodeURIComponent(userId)}`);
}

export async function getAdminUserSessions(userId) {
  return request(`${adminUsersBase}/${encodeURIComponent(userId)}/sessions`);
}

export async function getAdminUserAudit(userId) {
  return request(`${adminUsersBase}/${encodeURIComponent(userId)}/audit`);
}

export async function updateAdminUserProfile(userId, displayName, email) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/profile`, 'PATCH', { displayName, email });
}

export async function requestAdminUserPasswordReset(userId) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/password-reset`, 'POST', {});
}

export async function updateAdminUserDeletion(userId, isDeleted) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/deletion`, 'PATCH', { isDeleted });
}

export async function bulkUpdateAdminUsers(userIds, action) {
  return adminMutation(`${adminUsersBase}/bulk`, 'POST', { userIds, action });
}

async function adminMutation(path, method, body, options = {}) {
  const { token } = await request(`${authBase}/csrf`);
  return request(path, {
    ...options,
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-PVAD-CSRF': token,
    },
    body: JSON.stringify(body),
  });
}

export const getNativeLicenseCapabilities = () => request(`${nativeLicensesBase}/capabilities`, { localForbidden: true });
export const getNativeLicenses = ({ page = 1, organizationId = '' } = {}) => request(
  `${nativeLicensesBase}?${new URLSearchParams({ page: String(page), pageSize: '25', ...(organizationId ? { organizationId } : {}) })}`,
  { localForbidden: true });
export const getNativeLicenseDetails = id => request(`${nativeLicensesBase}/${encodeURIComponent(id)}/details`, { localForbidden: true });
export const issueNativeLicense = payload => adminMutation(nativeLicensesBase, 'POST', payload, { localForbidden: true });
export const renewNativeLicense = (id, payload) => adminMutation(`${nativeLicensesBase}/${encodeURIComponent(id)}/renew`, 'POST', payload, { localForbidden: true });
export const nativeLicenseDownloadUrl = id => `${nativeLicensesBase}/${encodeURIComponent(id)}/download`;
const migrationApprovalsBase = '/api/pvad/v1/admin/migration-approvals';
export const getMigrationApprovals = (status = 'pending') => request(
  `${migrationApprovalsBase}?${new URLSearchParams({ status })}`, { localForbidden: true });
export const approveMigrationApproval = (id, note) => adminMutation(
  `${migrationApprovalsBase}/${encodeURIComponent(id)}/approve`, 'POST', { note: note || null }, { localForbidden: true });
export const declineMigrationApproval = (id, note) => adminMutation(
  `${migrationApprovalsBase}/${encodeURIComponent(id)}/decline`, 'POST', { note: note || null }, { localForbidden: true });

export async function updateAdminUserStatus(userId, isActive) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/status`, 'PATCH', { isActive });
}

export async function updateAdminUserRoles(userId, roles) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/roles`, 'PUT', { roles });
}

export async function revokeAdminUserSession(userId, sessionId) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(sessionId)}/revoke`, 'POST', {});
}

export async function revokeAllAdminUserSessions(userId) {
  return adminMutation(`${adminUsersBase}/${encodeURIComponent(userId)}/sessions/revoke-all`, 'POST', {});
}

export async function confirmEmailChange(token) {
  return adminMutation(`${authBase}/email-change/confirm`, 'POST', { token });
}

export async function getAdminOrganizations({ search = '', status = '', page = 1, pageSize = 25 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  return request(`${adminOrganizationsBase}?${query}`);
}

export async function getAdminOrganization(organizationId) {
  return request(`${adminOrganizationsBase}/${encodeURIComponent(organizationId)}`);
}

export async function getAdminOrganizationMembers(organizationId) {
  return request(`${adminOrganizationsBase}/${encodeURIComponent(organizationId)}/members`);
}

export async function createAdminOrganization(name, slug) {
  return adminMutation(adminOrganizationsBase, 'POST', { name, slug });
}

export async function updateAdminOrganization(organizationId, changes) {
  return adminMutation(`${adminOrganizationsBase}/${encodeURIComponent(organizationId)}`, 'PATCH', changes);
}

export async function addAdminOrganizationMember(organizationId, email, roles) {
  return adminMutation(
    `${adminOrganizationsBase}/${encodeURIComponent(organizationId)}/members`,
    'POST',
    { email, roles });
}

export async function removeAdminOrganizationMember(organizationId, userId) {
  const { token } = await request(`${authBase}/csrf`);
  return request(
    `${adminOrganizationsBase}/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: { 'X-PVAD-CSRF': token } });
}

export async function switchOrganization(organizationId) {
  return adminMutation(`${authBase}/switch-organization`, 'POST', { organizationId });
}

export async function createAdminInvitation(email, displayName, roles) {
  return adminMutation('/api/pvad/v1/admin/invitations', 'POST', { email, displayName, roles });
}

export async function getAdminMail({ status = '', page = 1, pageSize = 25 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (status) query.set('status', status);
  return request(`/api/pvad/v1/admin/mail?${query}`);
}

export async function getAdminSubscriptions({ status = '', edition = '', page = 1, pageSize = 25 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (status) query.set('status', status);
  if (edition) query.set('edition', edition);
  return request(`${adminSubscriptionsBase}?${query}`);
}

export async function createAdminSubscription(subscription) {
  return adminMutation(adminSubscriptionsBase, 'POST', subscription);
}

export async function getAdminSubscription(subscriptionId) {
  return request(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}`);
}

export async function getAdminSubscriptionSeats(subscriptionId) {
  return request(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/seats`);
}

export async function getAdminSubscriptionHistory(subscriptionId) {
  return request(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/history`);
}

export async function getAdminSubscriptionUsage(subscriptionId) {
  return request(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/usage`);
}

export async function updateAdminSubscription(subscriptionId, changes) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}`, 'PATCH', changes);
}

export async function assignAdminSubscriptionSeat(subscriptionId, membershipId) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/seats/${encodeURIComponent(membershipId)}`, 'POST');
}

export async function revokeAdminSubscriptionSeat(subscriptionId, membershipId) {
  const { token } = await request(`${authBase}/csrf`);
  return request(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/seats/${encodeURIComponent(membershipId)}`, {
    method: 'DELETE', headers: { 'X-PVAD-CSRF': token },
  });
}

export async function extendAdminTrial(subscriptionId, days) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/trial/extend`, 'POST', { days });
}

export async function renewAdminSubscription(subscriptionId, periodEndsAt) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/renew`, 'POST', { periodEndsAt });
}

export async function startAdminGracePeriod(subscriptionId, endsAt) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/grace-period`, 'POST', { endsAt });
}

export async function cancelAdminSubscription(subscriptionId, effectiveAt) {
  return adminMutation(`${adminSubscriptionsBase}/${encodeURIComponent(subscriptionId)}/cancel`, 'POST', { effectiveAt });
}

export async function getAdminLicenses() {
  return request(adminLicensesBase);
}

export async function getAdminLicense(licenseId) {
  return request(`${adminLicensesBase}/${encodeURIComponent(licenseId)}`);
}

export async function issueAdminLicense(license) {
  return adminMutation(adminLicensesBase, 'POST', license);
}

export async function validateAdminLicense(licenseId) {
  return request(`${adminLicensesBase}/${encodeURIComponent(licenseId)}/validate`);
}

export async function revokeAdminLicense(licenseId, reason) {
  return adminMutation(`${adminLicensesBase}/${encodeURIComponent(licenseId)}/revoke`, 'POST', { reason });
}

export async function getAdminServiceAccounts() {
  return request(adminServiceAccountsBase);
}

export async function createAdminServiceAccount(name) {
  return adminMutation(adminServiceAccountsBase, 'POST', { name });
}

export async function createAdminApiKey(serviceAccountId, name, expiresAt) {
  return adminMutation(`${adminServiceAccountsBase}/${encodeURIComponent(serviceAccountId)}/keys`, 'POST', {
    name, expiresAt: expiresAt || null,
  });
}

export async function revokeAdminApiKey(serviceAccountId, keyId) {
  return adminMutation(`${adminServiceAccountsBase}/${encodeURIComponent(serviceAccountId)}/keys/${encodeURIComponent(keyId)}/revoke`, 'POST');
}

export async function revokeAdminServiceAccount(serviceAccountId) {
  return adminMutation(`${adminServiceAccountsBase}/${encodeURIComponent(serviceAccountId)}/revoke`, 'POST');
}

function auditQuery(filters = {}) {
  const query = new URLSearchParams({
    page: String(filters.page || 1),
    pageSize: String(filters.pageSize || 25),
  });
  for (const key of ['search', 'action', 'targetType', 'targetId', 'outcome', 'actorUserId', 'from', 'to', 'direction']) {
    if (filters[key]) query.set(key, filters[key]);
  }
  return query;
}

export async function getAdminAudit(filters) {
  return request(`${adminAuditBase}?${auditQuery(filters)}`);
}

export async function getAdminAuditEvent(eventId) {
  return request(`${adminAuditBase}/${encodeURIComponent(eventId)}`);
}

export async function exportAdminAudit(format, filter) {
  const { token } = await request(`${authBase}/csrf`);
  const response = await fetch(`${adminAuditBase}/export`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: format === 'json' ? 'application/json' : 'text/csv',
      'Content-Type': 'application/json',
      'X-PVAD-CSRF': token,
    },
    body: JSON.stringify({ format, filter }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(body?.detail || body?.title || `Export failed with status ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  const disposition = response.headers.get('content-disposition') || '';
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plainName = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  return {
    blob: await response.blob(),
    filename: encodedName ? decodeURIComponent(encodedName) : (plainName || `pvad-audit.${format}`),
  };
}

export async function getAdminRoles() {
  return request(adminRolesBase);
}

export async function getAdminRole(roleKey, { page = 1, pageSize = 25 } = {}) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return request(`${adminRolesBase}/${encodeURIComponent(roleKey)}?${query}`);
}

export async function createAdminRole(role) {
  return adminMutation(adminRolesBase, 'POST', role);
}

export async function updateAdminRole(roleKey, role) {
  return adminMutation(`${adminRolesBase}/${encodeURIComponent(roleKey)}`, 'PUT', role);
}

export async function cloneAdminRole(roleKey, role) {
  return adminMutation(`${adminRolesBase}/${encodeURIComponent(roleKey)}/clone`, 'POST', role);
}

export async function setAdminRoleArchived(roleKey, archived) {
  return adminMutation(`${adminRolesBase}/${encodeURIComponent(roleKey)}/${archived ? 'archive' : 'restore'}`, 'POST');
}

export async function assignAdminRoleMember(roleKey, userId) {
  return adminMutation(`${adminRolesBase}/${encodeURIComponent(roleKey)}/members/${encodeURIComponent(userId)}`, 'PUT');
}

export async function revokeAdminRoleMember(roleKey, userId) {
  const { token } = await request(`${authBase}/csrf`);
  return request(`${adminRolesBase}/${encodeURIComponent(roleKey)}/members/${encodeURIComponent(userId)}`, {
    method: 'DELETE', headers: { 'X-PVAD-CSRF': token },
  });
}

export async function getAdminMailStatus() {
  return request('/api/pvad/v1/admin/mail/status');
}

export async function getAdminSystemHealth() {
  return request('/api/pvad/v1/admin/system/health');
}

export async function getAdminDependencyCompliance() {
  return request('/api/pvad/v1/admin/system/dependency-compliance');
}

export async function getAdminDocumentation() {
  return request('/api/pvad/v1/admin/documentation');
}

export async function getAdminLegalDocuments() {
  return request(`${adminLegalBase}/documents`);
}

export async function importAdminLegalCandidates() {
  return adminMutation(`${adminLegalBase}/candidates/import`, 'POST');
}

export async function compareAdminLegalVersions(baseVersionId, targetVersionId) {
  const query = new URLSearchParams({ baseVersionId, targetVersionId });
  return request(`${adminLegalBase}/versions/compare?${query}`);
}

function legalAcceptanceQuery(filters = {}) {
  const query = new URLSearchParams();
  for (const key of ['organizationId', 'accountType', 'locale', 'from', 'to']) {
    if (filters[key]) query.set(key, filters[key]);
  }
  return query;
}

export async function getAdminLegalAcceptance(versionId, filters = {}) {
  return request(
    `${adminLegalBase}/versions/${encodeURIComponent(versionId)}/acceptance?${legalAcceptanceQuery(filters)}`);
}

export async function exportAdminLegalAcceptance(versionId, format, filters = {}) {
  const { token } = await request(`${authBase}/csrf`);
  const response = await fetch(
    `${adminLegalBase}/versions/${encodeURIComponent(versionId)}/acceptance/export`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/octet-stream',
        'Content-Type': 'application/json',
        'X-PVAD-CSRF': token,
      },
      body: JSON.stringify({ format, ...filters }),
    });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(body?.detail || body?.title || `Export failed with status ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  const disposition = response.headers.get('content-disposition') || '';
  const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || `pvad-legal-acceptance.${format}`;
  return { blob: await response.blob(), filename };
}

export async function createAdminLegalDocument(document) {
  return adminMutation(`${adminLegalBase}/documents`, 'POST', document);
}

export async function createAdminLegalVersion(documentId, version) {
  return adminMutation(`${adminLegalBase}/documents/${encodeURIComponent(documentId)}/versions`, 'POST', version);
}

export async function updateAdminLegalDraft(versionId, version) {
  return adminMutation(`${adminLegalBase}/versions/${encodeURIComponent(versionId)}`, 'PUT', version);
}

export async function submitAdminLegalVersion(versionId) {
  return adminMutation(`${adminLegalBase}/versions/${encodeURIComponent(versionId)}/submit`, 'POST');
}

export async function reviewAdminLegalVersion(
  versionId,
  approve,
  comment = null,
  comparedToVersionId = null) {
  return adminMutation(`${adminLegalBase}/versions/${encodeURIComponent(versionId)}/review`, 'POST', {
    approve, comment, comparedToVersionId,
  });
}

export async function publishAdminLegalVersion(
  versionId,
  effectiveAt = null,
  comparedToVersionId = null) {
  return adminMutation(`${adminLegalBase}/versions/${encodeURIComponent(versionId)}/publish`, 'POST', {
    effectiveAt, comparedToVersionId,
  });
}

export async function retireAdminLegalVersion(versionId) {
  return adminMutation(`${adminLegalBase}/versions/${encodeURIComponent(versionId)}/retire`, 'POST');
}

export async function retryAdminMail(messageId) {
  return adminMutation(`/api/pvad/v1/admin/mail/${encodeURIComponent(messageId)}/retry`, 'POST');
}

export async function cancelAdminMail(messageId) {
  return adminMutation(`/api/pvad/v1/admin/mail/${encodeURIComponent(messageId)}/cancel`, 'POST');
}

export async function acceptInvitation(token, password, displayName) {
  return adminMutation(`${authBase}/accept-invitation`, 'POST', { token, password, displayName });
}

export async function requestPasswordReset(email) {
  return adminMutation(`${authBase}/admin/password-reset/request`, 'POST', { email });
}

export async function confirmPasswordReset(token, newPassword) {
  return adminMutation(`${authBase}/password-reset/confirm`, 'POST', { token, newPassword });
}

// Dashboard reads (checklists/Admin-Redesign.md, decision S1). A missing permission (403) only hides the figure it
// belongs to instead of turning the whole page into "access denied".
const overviewRead = (path) => request(path, { localForbidden: true });
const firstPage = (base, extra = {}) => `${base}?${new URLSearchParams({ page: '1', pageSize: '1', ...extra })}`;
export const adminOverview = {
  users: () => overviewRead(firstPage(adminUsersBase)),
  organizations: () => overviewRead(firstPage(adminOrganizationsBase)),
  subscriptions: () => overviewRead(firstPage(adminSubscriptionsBase)),
  activeSubscriptions: () => overviewRead(firstPage(adminSubscriptionsBase, { status: 'Active' })),
  // F-04 (checklists/Websites-Review-AI-Handoff.md): the list is paginated (100 per page), so every page is read.
  // `complete` is false when a page fails or the safety limit is reached; the dashboard then claims no count.
  trials: async () => {
    const items = [];
    for (let pageNumber = 1; pageNumber <= 50; pageNumber += 1) {
      const response = await overviewRead(`${adminSubscriptionsBase}?${new URLSearchParams({ page: String(pageNumber), pageSize: '100', status: 'Trialing' })}`);
      const pageItems = Array.isArray(response?.items) ? response.items : [];
      items.push(...pageItems);
      const total = typeof response?.total === 'number' ? response.total : items.length;
      if (items.length >= total || pageItems.length === 0) return { items, total, complete: items.length >= total };
    }
    return { items, total: null, complete: false };
  },
  failedMail: () => overviewRead(firstPage('/api/pvad/v1/admin/mail', { status: 'Failed' })),
  undeliverableMail: () => overviewRead(firstPage('/api/pvad/v1/admin/mail', { status: 'DeadLetter' })),
  recentAudit: () => overviewRead(`${adminAuditBase}?${new URLSearchParams({ page: '1', pageSize: '5' })}`),
  pendingApprovals: () => overviewRead(`${migrationApprovalsBase}?${new URLSearchParams({ status: 'pending' })}`),
  systemHealth: () => overviewRead('/api/pvad/v1/admin/system/health'),
};
