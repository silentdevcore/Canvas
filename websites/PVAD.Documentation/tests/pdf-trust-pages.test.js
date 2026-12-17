import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { formatSize, pdfTrustCatalog, pdfTrustCatalogPath, pdfTrustPages, pdfTrustRoot, renderPdfTrustPage } from '../pdfTrustPages.js';

// PDF Trust download pages (checklists/PDF-Trust-Downloads-Redesign.md, T1–T5).
const read = (relative) => fs.readFileSync(path.join(pdfTrustRoot, relative), 'utf8');
const linksOf = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);

for (const page of pdfTrustPages) {
  test(`${page.key}: the committed page is the generator output (run npm run pdf-trust:pages)`, () => {
    assert.equal(read(path.join(page.dir, 'index.html')), renderPdfTrustPage(page));
  });

  test(`${page.key}: self-contained, linked to every set and to existing files only`, () => {
    const html = read(path.join(page.dir, 'index.html'));
    assert.doesNotMatch(html, /<script|<link |https?:\/\/(?!www\.w3\.org)/);
    assert.doesNotMatch(html, /xmlns=/, 'inline logo without namespace, as on the status fallbacks');
    assert.match(html, new RegExp(`<title>${page.heading}</title>`));
    assert.match(html, new RegExp(`<h1>${page.heading}</h1>`));
    assert.match(html, /aria-label="PVADE Documentation home"/);
    assert.equal((html.match(/aria-current="page">/g) || []).length, 2, 'current tab and breadcrumb');
    const directory = path.join(pdfTrustRoot, page.dir);
    for (const link of linksOf(html)) {
      const target = link.split('#')[0];
      if (target) assert.ok(fs.existsSync(path.resolve(directory, target)), `${page.key}: ${link}`);
    }
    for (const other of pdfTrustPages) {
      const href = path.posix.relative(page.dir || '.', other.dir || '.') || '.';
      assert.ok(linksOf(html).some((link) => link.replace(/\/$/, '') === href), `${page.key} → ${other.key}`);
    }
  });
}

test('synthetic results on the page come from the expected reports', () => {
  const html = read('index.html');
  const manifest = JSON.parse(read('corpus.json'));
  for (const entry of manifest.entries) {
    const expected = JSON.parse(read(entry.expectedReport));
    const row = html.slice(html.indexOf(`href="${entry.pdf}"`) - 1200, html.indexOf(`href="${entry.pdf}"`));
    assert.match(row, new RegExp(`>${expected.status}</span><span class="meta">Structure: ${expected.structureStatus.toLowerCase()}<`), entry.id);
    assert.ok(html.includes(`PDF, ${formatSize(entry.fileSizeBytes)}`), entry.id);
  }
  assert.match(html, /Password <code>synthetic-reader-password<\/code>/);
});

test('PAdES pages link the test trust material with a production warning', () => {
  for (const dir of ['pades', 'pades/negative']) {
    const html = read(path.join(dir, 'index.html'));
    assert.match(html, /Test certificates only/);
    assert.match(html, /Never add them to a production trust store/);
    assert.ok(linksOf(html).includes('root-trust-anchor.cer'), dir);
  }
  const negative = read('pades/negative/index.html');
  for (const file of ['untrusted-root.cer', 'expired-root.cer', 'root-signer-revoked.crl']) assert.ok(linksOf(negative).includes(file), file);
});

test('sizes read naturally', () => {
  assert.equal(formatSize(903), '903 bytes');
  assert.equal(formatSize(1834), '1.8 KB');
  assert.equal(formatSize(95740), '93 KB');
});

test('the Documentation chapter data is the generator output and links existing files only', () => {
  const catalog = pdfTrustCatalog();
  assert.equal(fs.readFileSync(pdfTrustCatalogPath, 'utf8'), `${JSON.stringify(catalog, null, 2)}\n`);
  assert.deepEqual(catalog.map((set) => set.id), ['test-files-synthetic', 'test-files-external', 'test-files-pades', 'test-files-negative']);
  const hrefs = JSON.stringify(catalog).match(/"\/downloads\/pdf-trust\/[^"]+"/g).map((value) => JSON.parse(value));
  for (const href of hrefs) assert.ok(fs.existsSync(path.join(pdfTrustRoot, href.replace('/downloads/pdf-trust/', ''))), href);
});

test('the Documentation shows the files as its own "PDF Trust files" chapter', () => {
  const source = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /\{ id: 'test-files', label: 'PDF Trust files', href: '#test-files' \}/);
  assert.match(source, /data-chapter="test-files"/);
  assert.match(source, /data-chapter-nav="test-files"/);
  assert.match(source, /chapter: 'test-files'/);
  assert.doesNotMatch(source, /href: '\/downloads\/pdf-trust\/(pades\/|external\/|pades\/negative\/)?'/);
});

test('the chapter leads to the editable Designer templates with both export profiles preset', () => {
  const source = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const chapter = source.slice(source.indexOf('function renderTestFilesChapter()'));
  assert.match(chapter, /id="test-files-templates"/);
  assert.match(chapter, /href="\$\{siteLinks\.designer\}pdf\/template\?view=catalog&amp;profile=PdfA2B,PdfUa1"/);
});
