import assert from 'node:assert/strict';
import test from 'node:test';
import { renderApp } from '../src/renderers.js';
import { areas, demos, publicDemos } from '../src/demoData.js';

function renderFor(hash) {
  const oldWindow = globalThis.window;
  try {
    globalThis.window = { location: { hash, href: `http://localhost:5175/${hash}`, search: '' } };
    const root = { innerHTML: '' };
    renderApp(root);
    return root.innerHTML;
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
}

test('Demo uses the shared header and footer with "Demos" as the current area (decision M)', () => {
  const html = renderFor('');
  assert.match(html, /<header class="co-header">/);
  assert.match(html, /aria-label="PVADE Company home"/);
  assert.match(html, /<a class="co-nav__item" href="[^"]+"\s*aria-current="page">Demos<\/a>/);
  assert.match(html, /<footer class="co-footer">/);
  assert.match(html, /data-pvad-storage-settings/);
  assert.match(html, /<a class="co-skip-link" href="#co-main">/);
  assert.match(html, /<main class="pvad-site-main" id="co-main"/);
  assert.doesNotMatch(html, /pvad-brand__mark|>Live demo<|pvad-site-header/);
});

test('every public demo renders as selected demo, with working links and no undefined values', () => {
  for (const demo of publicDemos) {
    const html = renderFor(`#demo/${demo.id}`);
    assert.match(html, new RegExp(`<h2 id="dm-detail-title" tabindex="-1">${demo.title.replace(/[/]/g, '\\/')}</h2>`), demo.id);
    assert.match(html, new RegExp(`class="dm-card is-active"[^>]*data-area="${demo.area}"`), demo.id);
    assert.doesNotMatch(html, /undefined|href="#source-context"/, demo.id);
  }
});

test('only ready and preview demos are public; internal project status stays off the page (decision L)', () => {
  assert.deepEqual(publicDemos.map((demo) => demo.status).sort(), ['Preview', 'Preview', 'Preview', 'Preview', 'Preview', 'Ready']);
  const html = renderFor('');
  for (const demo of demos.filter((item) => item.status === 'Planned')) {
    assert.doesNotMatch(html, new RegExp(demo.title.replace(/[/]/g, '\\/')), demo.id);
    assert.doesNotMatch(html, new RegExp(`#demo/${demo.id}"`), demo.id);
  }
  assert.doesNotMatch(html, /Planned|planned|Status model|Source context|Demo status|checklist status|>Checklist</);
  for (const demo of demos) assert.ok(!html.includes(`>${demo.checklist}<`) && !html.includes(`"checklist"`), demo.checklist);
  // A filter exists only for areas with a public demo; areas use the Company product names.
  assert.deepEqual(areas, ['PDF documents', 'Spreadsheets', 'PDF Viewer', 'Designer', 'Migration']);
});
