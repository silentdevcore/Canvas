import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// Product pages (checklists/Company-Website-Redesign.md, step 2): every demo and documentation link must
// point at something that exists, and the approved names and structure must hold.
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const docs = fs.readFileSync(new URL('../../PVAD.Documentation/src/main.js', import.meta.url), 'utf8');
const productsBlock = main.slice(main.indexOf('const products = ['), main.indexOf('const productBySlug'));
const entries = productsBlock.split(/\n  \{\n/).slice(1);
const field = (entry, name) => entry.match(new RegExp(`\\b${name}: '([^']*)'`))?.[1];

test('two products and four tools, under their approved names, at the same URLs as before', () => {
  const pages = entries.map((entry) => [field(entry, 'slug'), field(entry, 'kind'), field(entry, 'title')]);
  assert.deepEqual(pages, [
    ['generator', 'product', 'PDF documents'],
    ['spreadsheet', 'product', 'Spreadsheets'],
    ['designer', 'tool', 'Designer'],
    ['importer', 'tool', 'Import'],
    ['pdf-viewer', 'tool', 'PDF Viewer'],
    ['migration', 'tool', 'Migration'],
  ]);
  assert.doesNotMatch(productsBlock, /PVADP Viewer|PVADE Generator|title: 'PVADE /);
  for (const [slug] of pages) assert.ok(fs.existsSync(new URL(`../products/${slug}.html`, import.meta.url)), slug);
});

test('every demo link opens an existing, public Demo example', async () => {
  // Planned demos are hidden on the Demo site (decision L, checklists/Docs-Demo-Redesign.md), so no page may link one.
  const { publicDemos } = await import('../../PVAD.Demo/src/demoData.js');
  const withoutDemo = [];
  for (const entry of entries) {
    const demo = field(entry, 'demo');
    if (demo === undefined) { assert.match(entry, /demo: null/); withoutDemo.push(field(entry, 'slug')); continue; }
    assert.ok(fs.existsSync(new URL(`../../PVAD.Demo/public/examples/${demo}`, import.meta.url)), `${field(entry, 'slug')}: ${demo}`);
    assert.ok(publicDemos.some((item) => item.id === demo), `${field(entry, 'slug')}: ${demo} is not a public demo`);
  }
  assert.deepEqual(withoutDemo, ['importer']);
  for (const route of main.matchAll(/route: '([^']+)'/g))
    assert.ok(publicDemos.some((item) => item.id === route[1]), `showcase ${route[1]} is not a public demo`);
});

test('every documentation link targets an existing Documentation section (or its start page)', () => {
  for (const entry of entries) {
    const anchor = field(entry, 'docs');
    assert.notEqual(anchor, undefined, field(entry, 'slug'));
    if (anchor === '') continue; // documentation start page
    const id = anchor.replace(/^#/, '');
    // Sections are written as id="…" in markup or generated from "<id>-details" targets used in links.
    const known = new RegExp(`id="${id}"|href: '#${id}'|#${id}'`).test(docs);
    assert.ok(known, `${field(entry, 'slug')}: ${anchor} is not a Documentation section`);
  }
  assert.doesNotMatch(productsBlock, /docs: '#spreadsheet'|docs: '#pdf-viewer'/);
});

test('every image named on the product pages exists', () => {
  for (const image of productsBlock.matchAll(/image: '([^']+)'/g))
    assert.ok(fs.existsSync(new URL(`../public${image[1]}`, import.meta.url)), image[1]);
});
