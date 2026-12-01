import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createMigrationApprovalsPage } from '../src/migrationApprovals.js';
const require = createRequire(new URL('../../../pvad-designer/package.json', import.meta.url));
const { JSDOM } = require('jsdom');
const e = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const flush = () => new Promise(resolve => setImmediate(resolve));

const pending = { id: 'request-a', organizationId: 'org-a', organizationName: 'Synthetic <GmbH>', requestedByUserId: 'user-a',
  requestedByEmail: 'requester@example.test', capability: 'migration.pdf.code', provider: 'itext7', providerName: 'iText 7', status: 'pending', message: 'Need iText',
  requestedAt: '2026-12-01T10:00:00Z', decidedAt: null, decisionNote: null };

function fixture(api) {
  const dom = new JSDOM('<main></main>', { url: 'https://admin.example.test/migration-approvals' });
  const previous = { FormData: globalThis.FormData };
  globalThis.FormData = dom.window.FormData;
  const root = dom.window.document.querySelector('main');
  let page;
  const render = () => { root.innerHTML = page.html(); page.bind(root); };
  page = createMigrationApprovalsPage(api, e, render);
  render();
  return { page, root, dom, close() { globalThis.FormData = previous.FormData; dom.window.close(); } };
}

test('lists pending requests escaped and approves with the decision note', async () => {
  const calls = [];
  let items = [pending];
  const f = fixture({
    getMigrationApprovals: async status => { calls.push(['list', status]); return items; },
    approveMigrationApproval: async (id, note) => { calls.push(['approve', id, note]); items = []; return { ...pending, status: 'approved' }; },
    declineMigrationApproval: async () => assert.fail('must not decline'),
  });
  try {
    await f.page.ensureLoaded();
    assert.match(f.root.innerHTML, /Synthetic &lt;GmbH&gt;/);
    assert.match(f.root.textContent, /iText 7/);
    assert.match(f.root.textContent, /PDF code migration/);
    const form = f.root.querySelector('.migration-approval-decision');
    form.querySelector('input[name=note]').value = '  Contract 42 ';
    const approve = form.querySelector('button[value=approve]');
    form.dispatchEvent(new f.dom.window.SubmitEvent('submit', { submitter: approve, cancelable: true }));
    await flush(); await flush();
    assert.deepEqual(calls, [['list', 'pending'], ['approve', 'request-a', 'Contract 42'], ['list', 'pending']]);
    assert.match(f.root.textContent, /iText 7 \(PDF code migration\) for Synthetic <GmbH> approved/);
    assert.match(f.root.textContent, /No pending requests/);
  } finally { f.close(); }
});

test('decided requests have no actions and forbidden access explains the role', async () => {
  const f = fixture({
    getMigrationApprovals: async status => status === 'all'
      ? [{ ...pending, status: 'declined', decisionNote: 'Not licensed', decidedAt: '2026-12-01T11:00:00Z' }]
      : Promise.reject(Object.assign(new Error('Forbidden'), { status: 403 })),
  });
  try {
    await f.page.ensureLoaded();
    assert.match(f.root.textContent, /System Administrator role/);
    const filter = f.root.querySelector('#migration-approval-filter');
    filter.querySelector('select').value = 'all';
    filter.dispatchEvent(new f.dom.window.Event('submit', { cancelable: true }));
    await flush(); await flush();
    assert.equal(f.root.querySelector('.migration-approval-decision'), null);
    assert.match(f.root.textContent, /Not licensed/);
  } finally { f.close(); }
});
