// Manufacturer queue for Migration approval requests from the Designer.
// Each request names one framework (provider). Approving enables exactly that
// framework (migration.<area>.provider.<key>) on the organization's subscription; declining keeps it locked. Both notify the
// requester in the Designer.
export const migrationCapabilityLabels = {
  'migration.pdf.code': 'PDF code migration',
  'migration.spreadsheet.code': 'Spreadsheet code migration',
  'migration.report.designer': 'Report designer migration',
  'migration.pdf.designer': 'PDF viewer to template migration',
  'migration.pdf.viewer': 'Viewer integration migration (API/SDK)',
};

export function createMigrationApprovalsPage(api, escapeHtml, changed) {
  const e = escapeHtml;
  let epoch = 0;
  let state;
  function reset() {
    epoch++;
    state = { loaded: false, busy: false, error: '', notice: '', status: 'pending', items: [] };
  }
  reset();
  const date = value => value ? new Date(value).toLocaleString() : '';
  const label = capability => migrationCapabilityLabels[capability] || capability;
  const statusClass = status => status === 'approved' ? 'admin-status--ready'
    : status === 'declined' || status === 'cancelled' ? 'admin-status--inactive' : 'admin-status--planned';
  async function work(operation) {
    if (state.busy) return;
    const token = epoch;
    state.busy = true; state.error = ''; changed();
    try { await operation(token); }
    catch (error) {
      if (token === epoch) state.error = error.status === 403
        ? 'Deciding Migration approvals requires the System Administrator role and a recent sign-in.'
        : error.message || 'Migration approvals are unavailable.';
    }
    finally { if (token === epoch) { state.busy = false; changed(); } }
  }
  async function list(token) {
    const items = await api.getMigrationApprovals(state.status);
    if (token === epoch) { state.items = items; state.loaded = true; }
  }
  function row(item) {
    const pending = item.status === 'pending';
    return `<tr>
      <td><strong>${e(item.organizationName)}</strong><br><small>${e(item.requestedByEmail || item.requestedByUserId)}</small></td>
      <td><strong>${e(item.providerName || item.provider)}</strong><br><small>${e(label(item.capability))}</small></td>
      <td>${item.message ? e(item.message) : '<span class="admin-muted">No message</span>'}</td>
      <td>${e(date(item.requestedAt))}</td>
      <td><span class="admin-status ${statusClass(item.status)}">${e(item.status)}</span>${item.decisionNote ? `<br><small>${e(item.decisionNote)}</small>` : ''}${item.decidedAt ? `<br><small>${e(date(item.decidedAt))}</small>` : ''}</td>
      <td>${pending ? `<form class="admin-row-actions migration-approval-decision" data-approval-id="${e(item.id)}">
        <input name="note" maxlength="2000" aria-label="Decision note for ${e(item.organizationName)}" placeholder="Note (optional)">
        <button type="submit" name="decision" value="approve" ${state.busy ? 'disabled' : ''}>Approve</button>
        <button type="submit" name="decision" value="decline" ${state.busy ? 'disabled' : ''}>Decline</button></form>` : ''}</td>
    </tr>`;
  }
  return {
    clear() { reset(); },
    ensureLoaded() {
      if (state.loaded || state.busy) return undefined;
      return work(list);
    },
    html() {
      const statuses = [['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Declined'], ['cancelled', 'Withdrawn'], ['all', 'All']];
      return `<header class="admin-page-header"><div><p class="pvad-kicker">Manufacturer</p><h1>Migration approvals</h1>
        <p>Requests from Designer users to unlock a Migration framework. Approving enables exactly that framework on the organization's subscription.</p></div>
        <span class="admin-record-count">${state.items.length} requests</span></header>
        ${state.error ? `<div class="admin-alert admin-alert--error" role="alert">${e(state.error)}</div>` : ''}
        ${state.notice ? `<div class="admin-alert" role="status">${e(state.notice)}</div>` : ''}
        <section class="admin-table-section" aria-busy="${state.busy}">
          <form id="migration-approval-filter" class="admin-table-toolbar">
            <select name="status" aria-label="Filter request status">${statuses.map(([value, text]) => `<option value="${value}" ${state.status === value ? 'selected' : ''}>${text}</option>`).join('')}</select>
            <button type="submit">Apply</button>
          </form>
          <div class="admin-table-scroll"><table><thead><tr><th>Organization</th><th>Framework</th><th>Message</th><th>Requested</th><th>Status</th><th>Decision</th></tr></thead>
          <tbody>${state.items.map(row).join('')}</tbody></table></div>
          ${state.items.length || !state.loaded ? '' : `<div class="admin-empty-state"><strong>No ${state.status === 'all' ? '' : `${e(state.status)} `}requests</strong><p>Requests appear here when Designer users ask for Migration.</p></div>`}
        </section>`;
    },
    bind(root = document) {
      root.querySelector('#migration-approval-filter')?.addEventListener('submit', event => {
        event.preventDefault();
        state.status = String(new FormData(event.currentTarget).get('status') || 'pending');
        state.notice = '';
        work(list);
      });
      root.querySelectorAll('.migration-approval-decision').forEach(form => form.addEventListener('submit', event => {
        event.preventDefault();
        const approve = event.submitter?.value !== 'decline';
        const note = String(new FormData(form).get('note') || '').trim();
        const id = form.dataset.approvalId;
        work(async token => {
          const result = approve ? await api.approveMigrationApproval(id, note) : await api.declineMigrationApproval(id, note);
          if (token !== epoch) return;
          state.notice = `${result.providerName || result.provider} (${label(result.capability)}) for ${result.organizationName} ${approve ? 'approved' : 'declined'}.`;
          await list(token);
        });
      }));
    },
  };
}
