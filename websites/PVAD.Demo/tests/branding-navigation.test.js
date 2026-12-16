import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { renderApp, renderExamplePage } from '../src/renderers.js';
import { demos, publicDemos } from '../src/demoData.js';
import { examples, legacyRoutes, mailMergeFiles, packageFiles, tasks, viewExamples } from '../src/try/startPage.js';

function renderFor(hash, content) {
  const oldWindow = globalThis.window;
  try {
    globalThis.window = { location: { hash, href: `http://localhost:5175/${hash}`, search: '' } };
    const root = { innerHTML: '' };
    renderApp(root, content?.());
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

test('start page: approved structure, thirteen interactive examples in six task filters, no "Coming next" (D1, D2, E2-8, E5-2-1, E5-2-8)', () => {
  const html = renderFor('');
  assert.match(html, /<h1 id="tw-title" tabindex="-1">Pick an example, change the data and check the result\.<\/h1>/);
  assert.match(html, /href="#try\/invoice">Start with an invoice/);
  assert.deepEqual(examples.map((example) => example.title),
    ['Create an invoice', 'Multi-page report', 'Check and fill a PDF', 'Create an e-invoice', 'Convert to PDF', 'Redact a PDF',
      'Sign a PDF', 'Make and check PDF/A', 'Spreadsheet results', 'Migrate code', 'Migrate a report design',
      'Import a PDF into a design', 'Open a template in the Designer']);
  assert.ok(examples.every((example) => example.interactive));
  assert.deepEqual(tasks, ['Create a PDF', 'Check a PDF', 'Secure a PDF', 'Spreadsheets', 'Migrate to PVADE', 'Edit a design']);
  assert.deepEqual(examples.filter((example) => example.task === 'Secure a PDF').map((example) => example.id), ['redact', 'sign']);
  assert.deepEqual(examples.filter((example) => example.task === 'Migrate to PVADE').map((example) => example.id), ['migrate-code', 'migrate-report']);
  assert.deepEqual(examples.filter((example) => example.task === 'Edit a design').map((example) => example.id), ['import', 'designer']);
  assert.ok(examples.every((example) => tasks.includes(example.task)));
  assert.doesNotMatch(html, /Check an e-invoice|undefined|Coming next|View example|ts-next/);
  for (const example of examples) {
    if (!example.image) continue;
    assert.ok(existsSync(new URL(`../public/examples/try/${example.image}`, import.meta.url)), example.image);
  }
});

test('old #demo/<id> links lead to the demo that replaced them; no "View example" pages are left (E5-2-8)', () => {
  const routes = Object.values(legacyRoutes);
  assert.ok(routes.every((route) => /^#try\/(invoice|report|viewer|spreadsheet|migrate-code)(\?|$)/.test(route)));
  assert.deepEqual(Object.keys(legacyRoutes).sort(), publicDemos.map((demo) => demo.id).sort());
  assert.deepEqual(viewExamples, []);
  assert.equal(legacyRoutes['spreadsheet-import-export'], '#try/spreadsheet');
  assert.equal(legacyRoutes['provider-migration-examples'], '#try/migrate-code');
});

test('the developer section lists exactly the top-level contents of the code package', () => {
  // File names from the ZIP central directory (signature 0x02014b50; name length at +28, name at +46).
  const zip = readFileSync(new URL('../public/examples/try/pvade-demo-samples-code.zip', import.meta.url));
  const names = [];
  for (let at = zip.indexOf(Buffer.from([0x50, 0x4b, 1, 2])); at >= 0; at = zip.indexOf(Buffer.from([0x50, 0x4b, 1, 2]), at + 46)) {
    const name = zip.subarray(at + 46, at + 46 + zip.readUInt16LE(at + 28)).toString('utf8');
    names.push(name.replace(/^pvade-demo-samples\//, '').replace(/^input\/.*\.json$/, 'input/*.json'));
  }
  assert.deepEqual([...new Set(names)].sort(), packageFiles.map(([, file]) => file).sort());
});

test('the mail merge pattern lists exactly the contents of its package (W5, E5-2-8)', () => {
  const zip = readFileSync(new URL('../public/examples/try/pvade-demo-mail-merge.zip', import.meta.url));
  const names = [];
  for (let at = zip.indexOf(Buffer.from([0x50, 0x4b, 1, 2])); at >= 0; at = zip.indexOf(Buffer.from([0x50, 0x4b, 1, 2]), at + 46))
    names.push(zip.subarray(at + 46, at + 46 + zip.readUInt16LE(at + 28)).toString('utf8').replace(/^pvade-demo-mail-merge\//, ''));
  const letters = names.filter((name) => /^output\/letter-\d\d\.pdf$/.test(name));
  assert.equal(letters.length, 10);
  const listed = mailMergeFiles.map(([, file]) => file);
  assert.deepEqual(names.filter((name) => !letters.includes(name) && !name.endsWith('/')).sort(),
    listed.filter((file) => !file.startsWith('output/')).sort());
  const html = renderFor('');
  assert.match(html, /href="\/examples\/try\/pvade-demo-mail-merge\.zip" download/);
  assert.match(html, /data-mail-merge-code/);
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
});

test('without JavaScript the page offers the real sample files instead of an empty page (step 7)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
  const links = [...noscript.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(links.length, 4);
  for (const link of links) assert.ok(existsSync(new URL(`../public${link}`, import.meta.url)), link);
});
