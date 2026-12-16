// Checks the published "Try PVADE" samples against their manifest and the current inputs.
// Runs without .NET; text and archive checks use Poppler and unzip when they are installed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { mailMergeInput, mailMergeLetters, pdfText, publishedDirectory, samples, sha256, wave3InputDirectory, wave3Samples, xlsxDigest } from './generate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(join(publishedDirectory, 'manifest.json'), 'utf8'));
const available = command => { try { execFileSync(command, ['-v'], { stdio: 'ignore' }); return true; } catch (error) { return error.code !== 'ENOENT'; } };
const poppler = available('pdftotext') ? false : 'Poppler is not installed';
const unzip = available('unzip') ? false : 'unzip is not installed';
const input = name => JSON.parse(readFileSync(join(here, 'input', name), 'utf8'));

test('manifest lists every sample with matching files', () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.match(manifest.engine.commit, /^[0-9a-f]{40}$/);
  // Whether the source had uncommitted changes besides the samples (then the commit alone does not describe it).
  assert.equal(typeof manifest.engine.uncommittedChanges, 'boolean');
  assert.equal(manifest.engine.version, readFileSync(join(here, '../../VERSION'), 'utf8').trim());
  assert.deepEqual(manifest.samples.map(sample => sample.id), samples.map(sample => sample.id));
  for (const sample of manifest.samples) {
    const pdf = join(publishedDirectory, sample.file);
    assert.equal(readFileSync(pdf).subarray(0, 5).toString('latin1'), '%PDF-', sample.file);
    assert.equal(sha256(pdf), sample.sha256, `${sample.file} does not match the manifest`);
    assert.equal(readFileSync(pdf).length, sample.bytes);
    const pages = readFileSync(pdf, 'latin1').match(/\/Type \/Page(?![s\w])/g)?.length;
    assert.equal(pages, sample.pages, `${sample.file} page count`);
    assert.equal(sha256(join(publishedDirectory, sample.thumbnail)), sample.thumbnailSha256, sample.thumbnail);
  }
  assert.equal(sha256(join(publishedDirectory, manifest.codePackage.file)), manifest.codePackage.sha256);
});

test('samples were generated from the current inputs and program', () => {
  const names = readdirSync(join(here, 'input')).sort();
  assert.deepEqual(Object.keys(manifest.inputs), names, 'Input files were added or removed: run generate.mjs');
  for (const name of names) assert.equal(sha256(join(here, 'input', name)), manifest.inputs[name], `${name} changed: run generate.mjs`);
  assert.equal(sha256(join(here, 'PVAD.DemoSamples/Program.cs')), manifest.program, 'Program.cs changed: run generate.mjs');
});

test('reports: long variants span many pages, short ones at least two', () => {
  for (const report of manifest.samples.filter(sample => sample.kind === 'report'))
    assert.ok(report.pages >= (report.scope === 'long' ? 5 : 2), `${report.file}: ${report.pages} pages`);
});

test('manifest carries the Program.cs excerpts shown on the demo pages', () => {
  assert.deepEqual(Object.keys(manifest.excerpts).sort(), ['form', 'report']);
  assert.match(manifest.excerpts.report, /^public static PdfDocument Report\(/);
  assert.match(manifest.excerpts.form, /AddTextField/);
});

test('invoice totals match the input data', { skip: poppler }, () => {
  for (const sample of samples.filter(item => item.kind === 'invoice')) {
    const data = input(sample.input);
    const subtotal = data.items.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPrice * 100), 0);
    const tax = Math.round(subtotal * data.taxRate);
    const format = cents => new Intl.NumberFormat(data.culture, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .format(cents / 100) + ' ' + data.currency;
    const text = pdfText(join(publishedDirectory, sample.file));
    for (const amount of [subtotal, tax, subtotal + tax]) assert.ok(text.includes(format(amount)), `${sample.file}: ${format(amount)}`);
    assert.ok(text.includes(data.number), `${sample.file}: invoice number`);
  }
});

test('Latin samples contain their headings and notice', { skip: poppler }, () => {
  for (const [file, expected] of [['invoice.en.pdf', ['Invoice', 'Sample file', 'Page 1 of 1']],
    ['invoice.de.pdf', ['Rechnung', 'Musterdatei', 'Seite 1 von 1']],
    ...manifest.samples.filter(sample => sample.kind === 'report').map(sample => [sample.file, [
      'Quarterly sales report', '(continued)', `Page ${sample.pages} of ${sample.pages}`,
      ...{ orders: ['Order details'], grouped: ['Subtotal North', 'Total:'], chart: ['Revenue by region (EUR)', 'Total:'] }[sample.dataset]]]),
    ['form.pdf', ['Equipment request', 'Your name']]]) {
    const text = pdfText(join(publishedDirectory, file));
    for (const value of expected) assert.ok(text.includes(value), `${file}: ${value}`);
  }
});

// Engine fix (checklists/Try-PVADE-Fertigstellung.md, C): Arabic is extracted in logical order. Poppler reversed it
// while the engine wrapped shaped text in /ActualText; lam-alef comes back as the presentation form U+FEFB.
test('Arabic sample reads in logical order when copied or searched', { skip: poppler }, () => {
  const data = input('invoice.ar.json');
  // Poppler wraps neutral runs in invisible direction marks and moves the spaces next to "-" and "،"; compare the
  // letter order without them (pdf.js returns the line exactly).
  const plain = value => value.replace(/[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').normalize('NFKC');
  const text = plain(pdfText(join(publishedDirectory, 'invoice.ar.pdf')));
  // labels.due contains the lam-alef ligature ("الاستحقاق").
  for (const value of [data.labels.title, data.labels.number, data.labels.due, data.seller.name, data.sampleNotice])
    assert.ok(text.includes(plain(value)), `invoice.ar.pdf: ${value}`);
  assert.ok(!text.includes([...data.labels.title].reverse().join('')), 'invoice.ar.pdf: title is reversed');
});

test('code package contains the program, project template and every input', { skip: unzip }, () => {
  const entries = execFileSync('unzip', ['-Z1', join(publishedDirectory, manifest.codePackage.file)], { encoding: 'utf8' })
    .trim().split('\n').sort();
  assert.deepEqual(entries, ['pvade-demo-samples/PVAD.DemoSamples.csproj', 'pvade-demo-samples/Program.cs',
    'pvade-demo-samples/README.md', ...readdirSync(join(here, 'input')).sort().map(name => `pvade-demo-samples/input/${name}`)].sort());
  const project = execFileSync('unzip', ['-p', join(publishedDirectory, manifest.codePackage.file),
    'pvade-demo-samples/PVAD.DemoSamples.csproj'], { encoding: 'utf8' });
  assert.ok(project.includes('[PACKAGE ID]') && project.includes('[VERSION]'), 'Package ID and version stay placeholders.');
});

test('no stray files in the published folder', () => {
  // Wave 2 PDF tasks (PVAD.DemoTasks, PVAD.DemoFixtures): sample, report, thumbnail, e-invoice XML, supplied source.
  const tasks = manifest.tasks.samples.flatMap(sample => [sample.file, sample.report, sample.thumbnail, sample.attachment, sample.source]);
  // Wave 3 (PVAD.DemoWave3, PVAD.DemoMailMerge): sample, report, further files, thumbnail, supplied source, mail merge.
  const wave3 = manifest.wave3.samples.flatMap(sample => [sample.file, sample.report, sample.thumbnail, sample.source, ...Object.keys(sample.fileDigests)]);
  const merge = manifest.wave3.mailMerge;
  const expected = new Set(['manifest.json', manifest.codePackage.file, manifest.tasks.codePackage.file,
    ...manifest.samples.flatMap(sample => [sample.file, sample.thumbnail]), ...tasks.filter(Boolean), ...wave3.filter(Boolean),
    merge.sample, merge.thumbnail, merge.codePackage.file]);
  assert.deepEqual(readdirSync(publishedDirectory).filter(name => !expected.has(name)), []);
  assert.ok(existsSync(publishedDirectory));
});

test('wave 3 was generated from the current inputs and programs', () => {
  const names = readdirSync(wave3InputDirectory).sort();
  assert.deepEqual(Object.keys(manifest.wave3.inputs), names, 'Wave 3 input files were added or removed: run generate.mjs');
  for (const name of names) assert.equal(sha256(join(wave3InputDirectory, name)), manifest.wave3.inputs[name], `${name} changed: run generate.mjs`);
  assert.equal(sha256(join(here, 'PVAD.DemoWave3/Program.cs')), manifest.wave3.program, 'PVAD.DemoWave3/Program.cs changed: run generate.mjs');
  assert.equal(sha256(join(here, 'PVAD.DemoMailMerge/Program.cs')), manifest.wave3.mailMerge.program, 'PVAD.DemoMailMerge/Program.cs changed: run generate.mjs');
  assert.equal(sha256(mailMergeInput), manifest.wave3.mailMerge.input, 'letters.csv changed: run generate.mjs');
  assert.deepEqual(manifest.wave3.samples.map(sample => sample.id), wave3Samples.map(sample => sample.id));
  for (const sample of manifest.wave3.samples) {
    assert.equal(sha256(join(publishedDirectory, sample.file)), sample.sha256, sample.file);
    for (const [name, digest] of Object.entries(sample.fileDigests))
      assert.equal(name.endsWith('.xlsx') ? (unzip ? digest : xlsxDigest(join(publishedDirectory, name))) : sha256(join(publishedDirectory, name)), digest, name);
  }
});

test('mail merge package holds the program, project template, CSV and ten letters', { skip: unzip }, () => {
  const entries = execFileSync('unzip', ['-Z1', join(publishedDirectory, manifest.wave3.mailMerge.codePackage.file)], { encoding: 'utf8' })
    .trim().split('\n').sort();
  assert.deepEqual(entries, ['pvade-demo-mail-merge/PVAD.DemoMailMerge.csproj', 'pvade-demo-mail-merge/Program.cs', 'pvade-demo-mail-merge/README.md',
    'pvade-demo-mail-merge/letters.csv', ...Array.from({ length: mailMergeLetters }, (_, index) => `pvade-demo-mail-merge/output/letter-${String(index + 1).padStart(2, '0')}.pdf`)].sort());
  const project = execFileSync('unzip', ['-p', join(publishedDirectory, manifest.wave3.mailMerge.codePackage.file),
    'pvade-demo-mail-merge/PVAD.DemoMailMerge.csproj'], { encoding: 'utf8' });
  assert.ok(project.includes('[PACKAGE ID]') && project.includes('[VERSION]'), 'Package ID and version stay placeholders.');
});

test('form fields carry their visible label as accessible name (/TU), not the technical field name', () => {
  const form = input('form.json');
  const pdf = readFileSync(join(publishedDirectory, 'form.pdf'), 'latin1');
  const names = [...pdf.matchAll(/\/TU <FEFF([0-9A-F]*)>/g)]
    .map(([, hex]) => Buffer.from(hex, 'hex').swap16().toString('utf16le'));
  assert.deepEqual(names, [...form.textFields, ...form.checkBoxes].map(field => field.label));
});
