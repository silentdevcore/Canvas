// PDF task demos of wave 2 (checklists/Try-PVADE-Alle-Produktbereiche.md, E3): every file and report the pages
// point at exists and matches the manifest, the honest labels (W3) are shown, and nothing promises more than the
// engine checked.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { taskDemos } from '../src/try/taskDemos.js';

const published = new URL('../public/examples/try/', import.meta.url);
const read = (name) => readFileSync(new URL(name, published));
const manifest = JSON.parse(read('manifest.json'));
const sha256 = (name) => createHash('sha256').update(read(name)).digest('hex');
// The pages read campaign parameters from window.location (shared site chrome); give them a bare one.
globalThis.window ??= { location: { hash: '', href: 'http://localhost:5175/', search: '' } };

test('each task demo has a unique route and its files are published and listed in the manifest', () => {
  assert.deepEqual(taskDemos.map((demo) => demo.route), ['try/einvoice', 'try/redact', 'try/sign', 'try/pdfa', 'try/convert']);
  const listed = new Map(manifest.tasks.samples.map((sample) => [sample.file, sample]));
  for (const demo of taskDemos) {
    demo.load(`#${demo.route}`);
    const html = demo.render();
    assert.doesNotMatch(html, /undefined|NaN|\[object /, demo.route);
  }
  for (const sample of manifest.tasks.samples) {
    assert.ok(existsSync(new URL(sample.file, published)), sample.file);
    assert.equal(sha256(sample.file), sample.sha256, `${sample.file} does not match the manifest`);
    assert.equal(sha256(sample.report), sample.reportSha256, `${sample.report} does not match the manifest`);
    if (sample.attachment) assert.equal(sha256(sample.attachment), sample.attachmentSha256, sample.attachment);
    if (sample.source) assert.equal(sha256(sample.source), sample.sourceSha256, sample.source);
    assert.ok(listed.has(sample.file));
  }
  assert.equal(sha256(manifest.tasks.codePackage.file), manifest.tasks.codePackage.sha256);
});

test('options in the address are applied and unknown ones fall back to the first', () => {
  const [, redact, sign, pdfa] = taskDemos;
  redact.load('#try/redact?o=amounts&show=before');
  assert.deepEqual(redact.getState(), { option: 'amounts', view: 'before' });
  redact.load('#try/redact?o=everything&show=sideways');
  assert.deepEqual(redact.getState(), { option: 'names-amounts', view: 'after' });
  sign.load('#try/sign?o=changed');
  assert.equal(sign.getState().option, 'changed');
  pdfa.load('#try/pdfa?o=broken');
  assert.match(pdfa.render(), /value="broken" checked/);
});

test('the checks carry their honest labels (W3, W4-neu) and the limits say what is not covered', () => {
  const pages = Object.fromEntries(taskDemos.map((demo) => { demo.load(`#${demo.route}`); return [demo.route, demo.render()]; }));
  assert.match(pages['try/einvoice'], /Structure checked – conformance not evaluated/);
  assert.match(pages['try/sign'], /Signed with a demo certificate – not trusted/);
  assert.match(pages['try/pdfa'], /PVADE structural validator – PDF\/A-2b\/3b only, no independent validator/);
  assert.doesNotMatch(Object.values(pages).join(''), /\bconformant\b|fully validated|HTML, and image|Word, HTML/i);
});

test('reports behind the demos say what the pages claim', () => {
  const report = (name) => JSON.parse(read(name));
  const einvoice = report('einvoice.facturx.report.json');
  assert.equal(einvoice.isStructurallyValid, true);
  assert.equal(einvoice.isConformanceValidated, false);
  assert.equal(einvoice.pdfA.status, 'Valid');
  for (const variant of ['names', 'amounts', 'names-amounts']) {
    const redacted = report(`invoice.redacted.${variant}.report.json`);
    assert.equal(redacted.passed, true, variant);
    assert.equal(redacted.residualExtractableMatches, 0, variant);
    assert.ok(redacted.regions.length > 0 && redacted.regions.every((region) => region.page === 1), variant);
  }
  const signed = report('invoice.signed.report.json');
  assert.equal(signed.status, 'Indeterminate');
  assert.equal(signed.signatures[0].integrityStatus, 'Valid');
  assert.equal(signed.signatures[0].certificateStatus, 'Indeterminate');
  const changed = report('invoice.signed.changed.report.json');
  assert.equal(changed.status, 'Invalid');
  assert.equal(changed.signatures[0].integrityStatus, 'Invalid');
  assert.equal(report('invoice.pdfa-3b.report.json').pdfA.status, 'Valid');
  assert.equal(report('invoice.en.pdfa-report.json').pdfA.status, 'NotApplicable');
  const broken = report('invoice.broken-pdfa.report.json');
  assert.equal(broken.pdfA.status, 'Invalid');
  assert.ok(broken.diagnostics.some((item) => item.code === 'PVADPDFTRUST313'));
});

test('the code package holds the tasks program and its inputs; no key and nothing build-only', () => {
  const zip = read(manifest.tasks.codePackage.file).toString('latin1');
  for (const name of ['Program.cs', 'PVAD.DemoTasks.csproj', 'README.md', 'input/invoice.en.json', 'input/invoice.en.pdf'])
    assert.ok(zip.includes(`pvade-demo-pdf-tasks/${name}`), name);
  assert.doesNotMatch(zip, /DemoFixtures|DesignJsonMapper|\.pfx|\.p12|\.pem|\.key\b/);
  assert.deepEqual(Object.keys(manifest.tasks.excerpts).sort(), ['einvoice', 'pdfa', 'redact', 'sign']);
});

test('convert offers Markdown, Word and an image, and says the image is not recognised as text (W10, W11)', () => {
  const convert = taskDemos.find((demo) => demo.route === 'try/convert');
  convert.load('#try/convert?o=image');
  const html = convert.render();
  assert.match(html, /value="markdown"/);
  assert.match(html, /value="docx"/);
  assert.match(html, /value="image" checked/);
  assert.match(html, /Image placed on a page – no text recognition/);
  assert.doesNotMatch(html, /tw-badge--beta/);
  const report = (name) => JSON.parse(read(name));
  assert.deepEqual(report('quarterly-chart.on-page.report.json').elementTypes, { image: 1 });
  const word = report('project-brief.report.json');
  assert.ok(word.elementTypes.text > 0 && word.elementTypes.table === 1);
  for (const source of ['release-checklist.md', 'project-brief.docx', 'quarterly-chart.png'])
    assert.ok(existsSync(new URL(source, published)), source);
});
