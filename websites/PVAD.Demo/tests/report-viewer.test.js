import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { getReportState, loadReportState, renderReportWorkspace, reportFile } from '../src/try/reportWorkspace.js';
import { getViewerState, loadViewerState, renderViewerWorkspace, viewerFiles } from '../src/try/viewerWorkspace.js';

const root = new URL('../../../', import.meta.url);
const published = new URL('websites/PVAD.Demo/public/examples/try/', root);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', published), 'utf8'));

function render(load, renderPage, hash) {
  const oldWindow = globalThis.window;
  try {
    globalThis.window = { location: { hash, href: `http://localhost:5175/${hash}`, search: '' } };
    load(hash);
    return renderPage();
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
}

test('every report choice points to a published sample PDF', () => {
  for (const dataset of ['orders', 'grouped', 'chart']) {
    for (const scope of ['short', 'long']) {
      const file = reportFile({ dataset, scope });
      assert.ok(existsSync(new URL(file, published)), file);
      assert.ok(manifest.samples.some((sample) => sample.file === file), `${file} in manifest`);
    }
  }
  for (const { file } of Object.values(viewerFiles)) assert.ok(existsSync(new URL(file, published)), file);
});

test('report options come from the address; unknown values fall back to the defaults', () => {
  const html = render(loadReportState, renderReportWorkspace, '#try/report?d=grouped&s=long');
  assert.deepEqual(getReportState(), { dataset: 'grouped', scope: 'long' });
  assert.match(html, /<h1 id="tw-title" tabindex="-1">Build a multi-page report<\/h1>/);
  assert.match(html, /value="grouped" checked/);
  assert.match(html, /report\.grouped\.long\.pdf/);
  assert.match(html, />Sample file</);
  render(loadReportState, renderReportWorkspace, '#try/report?d=<script>&s=huge');
  assert.deepEqual(getReportState(), { dataset: 'orders', scope: 'short' });
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('viewer opens the form by default and only known files', () => {
  let html = render(loadViewerState, renderViewerWorkspace, '#try/viewer');
  assert.equal(getViewerState().file, 'form');
  assert.match(html, /<h1 id="tw-title" tabindex="-1">Review a PDF and fill in a form<\/h1>/);
  assert.match(html, /Download filled PDF/);
  assert.match(html, /form\.pdf/);
  html = render(loadViewerState, renderViewerWorkspace, '#try/viewer?f=report');
  assert.equal(getViewerState().file, 'report');
  assert.match(html, /This file has no form fields/);
  render(loadViewerState, renderViewerWorkspace, '#try/viewer?f=../secret');
  assert.equal(getViewerState().file, 'form');
});

test('pdf.js is the audited Designer install, not a second copy (decision E2)', () => {
  const config = readFileSync(new URL('vite.config.js', new URL('websites/PVAD.Demo/', root)), 'utf8');
  assert.match(config, /'pdfjs-dist': fileURLToPath\(new URL\('\.\.\/\.\.\/pvad-designer\/node_modules\/pdfjs-dist'/);
  const lock = JSON.parse(readFileSync(new URL('pvad-designer/package-lock.json', root), 'utf8'));
  assert.ok(lock.packages['node_modules/pdfjs-dist']?.version, 'pdfjs-dist is locked by the Designer');
  assert.equal(existsSync(new URL('websites/PVAD.Demo/package-lock.json', root)), false, 'the Demo has no own install');
  const stage = readFileSync(new URL('src/try/pdfStage.js', new URL('websites/PVAD.Demo/', root)), 'utf8');
  assert.match(stage, /\bimport\('pdfjs-dist'\)/, 'pdf.js is loaded on demand');
  assert.doesNotMatch(stage, /^import[^(\n]*pdfjs-dist/m, 'pdf.js is not part of the start bundle');
});
