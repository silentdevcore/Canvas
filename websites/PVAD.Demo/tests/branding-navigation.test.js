import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { renderApp, renderExamplePage } from '../src/renderers.js';
import { demos, publicDemos } from '../src/demoData.js';
import { comingNext, examples, legacyRoutes, packageFiles, tasks, viewExamples } from '../src/try/startPage.js';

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

test('start page: approved structure, ten examples, wave 2 cards, "Coming next" only wave 3 and without links (D1, D2, D7, E2-8)', () => {
  const html = renderFor('');
  assert.match(html, /<h1 id="tw-title" tabindex="-1">Pick an example, change the data and check the result\.<\/h1>/);
  assert.match(html, /href="#try\/invoice">Start with an invoice/);
  assert.deepEqual(examples.map((example) => example.title),
    ['Create an invoice', 'Multi-page report', 'Check and fill a PDF', 'Create an e-invoice', 'Convert to PDF', 'Redact a PDF',
      'Sign a PDF', 'Make and check PDF/A', 'Spreadsheet import/export', 'Provider migration examples']);
  assert.deepEqual(examples.map((example) => example.interactive), [true, true, true, true, true, true, true, true, false, false]);
  assert.deepEqual(examples.filter((example) => example.task === 'Secure a PDF').map((example) => example.id), ['redact', 'sign']);
  assert.ok(examples.every((example) => tasks.includes(example.task)));
  assert.doesNotMatch(html, /Check an e-invoice|undefined/);
  const next = html.slice(html.indexOf('id="ts-next-title"'), html.indexOf('id="developers"'));
  assert.deepEqual(comingNext.map(([, title]) => title),
    ['Spreadsheet results', 'Migration before and after', 'Import a PDF into a design', 'Open in the Designer', 'Mail merge pattern']);
  assert.doesNotMatch(next, /Create an e-invoice|Redact a PDF|Check PDF\/A|Convert to PDF|HTML/);
  assert.doesNotMatch(next, /<a |20\d\d/);
  for (const example of examples) {
    if (!example.image) continue;
    assert.ok(existsSync(new URL(`../public/examples/try/${example.image}`, import.meta.url)), example.image);
  }
});

test('old #demo/<id> links lead to the demo that replaced them; the others stay as "View example" pages', () => {
  const routes = Object.values(legacyRoutes);
  assert.ok(routes.every((route) => /^#try\/(invoice|report|viewer)(\?|$)/.test(route)));
  assert.deepEqual([...Object.keys(legacyRoutes), ...viewExamples.map((demo) => demo.id)].sort(), publicDemos.map((demo) => demo.id).sort());
  for (const demo of viewExamples) {
    const html = renderFor(`#demo/${demo.id}`, () => renderExamplePage(demo));
    assert.match(html, new RegExp(`<h1 id="tw-title" tabindex="-1">${demo.title.replace(/[/]/g, '\\/')}</h1>`), demo.id);
    assert.match(html, /not connected to the live runtime/, demo.id);
    assert.doesNotMatch(html, /undefined|Planned|>Checklist</, demo.id);
  }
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
