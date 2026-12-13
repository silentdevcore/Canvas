// Builds tools/demo-samples/PVAD.DemoSamples inside a synthetic native test session,
// renders the "Try PVADE" sample PDFs and writes thumbnails, the code package and a manifest.
//
//   node tools/demo-samples/generate.mjs           regenerate into websites/PVAD.Demo/public/examples/try
//   node tools/demo-samples/generate.mjs --check   regenerate into a temporary folder and compare byte for byte
//
// The synthetic session license is only used to produce these files; nothing is packed or published.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nativeTestProjectPaths, withNativeTestSession } from '../native-licensing/test-session.mjs';
import { defaultState, formatMoney, invoiceInput, totals } from '../../websites/PVAD.Demo/src/try/invoiceModel.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const project = 'tools/demo-samples/PVAD.DemoSamples/PVAD.DemoSamples.csproj';
const inputDirectory = join(here, 'input');
const reportInput = JSON.parse(readFileSync(join(inputDirectory, 'report.json'), 'utf8'));
export const publishedDirectory = join(root, 'websites/PVAD.Demo/public/examples/try');
export const samples = [
  { id: 'invoice-en', file: 'invoice.en.pdf', input: 'invoice.en.json', kind: 'invoice', language: 'en' },
  { id: 'invoice-de', file: 'invoice.de.pdf', input: 'invoice.de.json', kind: 'invoice', language: 'de' },
  { id: 'invoice-ar', file: 'invoice.ar.pdf', input: 'invoice.ar.json', kind: 'invoice', language: 'ar' },
  // One report per dataset and scope, as listed in input/report.json.
  ...Object.keys(reportInput.datasets).flatMap(dataset => Object.keys(reportInput.scopes).map(scope => ({
    id: `report-${dataset}-${scope}`, file: `report.${dataset}.${scope}.pdf`, input: 'report.json', kind: 'report',
    language: 'en', dataset, scope }))),
  { id: 'form', file: 'form.pdf', input: 'form.json', kind: 'form', language: 'en' },
];

// PDF task demos (checklists/Try-PVADE-Alle-Produktbereiche.md, wave 2). PVAD.DemoTasks is the code package
// (public API only); PVAD.DemoFixtures is build-only and makes the check counter-examples and the conversions.
const tasksProject = 'tools/demo-samples/PVAD.DemoTasks/PVAD.DemoTasks.csproj';
const fixturesProject = 'tools/demo-samples/PVAD.DemoFixtures/PVAD.DemoFixtures.csproj';
const tasksProgram = join(here, 'PVAD.DemoTasks/Program.cs');
const fixturesInputDirectory = join(here, 'fixtures-input');
// Files copied into the tasks input folder from elsewhere: the invoice data and the rendered invoice.
const tasksInputCopies = [['invoice.en.json', inputDirectory], ['invoice.en.pdf', null]];
export const taskSamples = [
  { id: 'einvoice', file: 'einvoice.facturx.pdf', report: 'einvoice.facturx.report.json', demo: 'einvoice', attachment: 'einvoice.facturx.xml' },
  ...['names', 'amounts', 'names-amounts'].map(variant => ({
    id: `redacted-${variant}`, file: `invoice.redacted.${variant}.pdf`, report: `invoice.redacted.${variant}.report.json`, demo: 'redact', variant })),
  // Signed with a demo key made fresh on every run (never stored): bytes differ per run, text and report do not.
  { id: 'signed', file: 'invoice.signed.pdf', report: 'invoice.signed.report.json', demo: 'sign', variant: 'signed', freshKey: true },
  { id: 'signed-changed', file: 'invoice.signed.changed.pdf', report: 'invoice.signed.changed.report.json', demo: 'sign', variant: 'changed', fixture: true, freshKey: true },
  { id: 'pdfa', file: 'invoice.pdfa-3b.pdf', report: 'invoice.pdfa-3b.report.json', demo: 'pdfa', variant: 'valid' },
  { id: 'pdfa-plain', file: 'invoice.en.pdf', report: 'invoice.en.pdfa-report.json', demo: 'pdfa', variant: 'plain', existing: true },
  { id: 'pdfa-broken', file: 'invoice.broken-pdfa.pdf', report: 'invoice.broken-pdfa.report.json', demo: 'pdfa', variant: 'broken', fixture: true },
  { id: 'convert-markdown', file: 'release-checklist.pdf', report: 'release-checklist.report.json', demo: 'convert', source: 'release-checklist.md', fixture: true },
  { id: 'convert-docx', file: 'project-brief.pdf', report: 'project-brief.report.json', demo: 'convert', source: 'project-brief.docx', fixture: true },
  { id: 'convert-image', file: 'quarterly-chart.on-page.pdf', report: 'quarterly-chart.on-page.report.json', demo: 'convert', source: 'quarterly-chart.png', fixture: true },
];

/** Code between `// demo-excerpt:<name>` and `// end-excerpt` in Program.cs, shown on the demo pages. */
export function programExcerpts(source = readFileSync(join(here, 'PVAD.DemoSamples/Program.cs'), 'utf8')) {
  return Object.fromEntries([...source.matchAll(/^[ \t]*\/\/ demo-excerpt:(\w+)\n([\s\S]*?)^[ \t]*\/\/ end-excerpt$/gm)]
    .map(([, name, body]) => [name, body.replace(/^ {4}/gm, '').trimEnd()]));
}
const packageName = 'pvade-demo-samples-code.zip';
const tasksPackageName = 'pvade-demo-pdf-tasks-code.zip';
const fixedTime = new Date('2026-12-01T00:00:00Z');

export const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300_000, ...options });
export const pageCount = path => Number(/^Pages:\s+(\d+)/m.exec(run('pdfinfo', [path]))[1]);
export const pdfText = path => run('pdftotext', ['-layout', '-enc', 'UTF-8', path, '-']);

function zipFolder(staging, folder, archive) {
  const target = join(staging, folder);
  const entries = [folder, ...listFiles(target).map(path => relative(staging, path))].sort();
  for (const entry of entries) utimesSync(join(staging, entry), fixedTime, fixedTime);
  rmSync(archive, { force: true });
  run('zip', ['-X', '-q', '-D', archive, ...entries.filter(entry => entry !== folder)],
    { cwd: staging, env: { ...process.env, TZ: 'UTC' } });
}

function buildPackage(directory) {
  // The package is the generating program itself plus its inputs, so code, input and output belong together.
  const staging = mkdtempSync(join(tmpdir(), 'pvade-demo-package-'));
  try {
    const target = join(staging, 'pvade-demo-samples');
    mkdirSync(join(target, 'input'), { recursive: true });
    cpSync(join(here, 'PVAD.DemoSamples/Program.cs'), join(target, 'Program.cs'));
    cpSync(join(here, 'package/PVAD.DemoSamples.csproj'), join(target, 'PVAD.DemoSamples.csproj'));
    cpSync(join(here, 'package/README.md'), join(target, 'README.md'));
    for (const name of readdirSync(inputDirectory).sort()) cpSync(join(inputDirectory, name), join(target, 'input', name));
    zipFolder(staging, 'pvade-demo-samples', join(directory, packageName));
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

/** The tasks input folder: the invoice data and the freshly rendered invoice. */
function stageTasksInput(target, outputDirectory) {
  mkdirSync(target, { recursive: true });
  for (const [name, from] of tasksInputCopies) cpSync(join(from ?? outputDirectory, name), join(target, name));
}

function buildTasksPackage(directory) {
  const staging = mkdtempSync(join(tmpdir(), 'pvade-demo-tasks-package-'));
  try {
    const target = join(staging, 'pvade-demo-pdf-tasks');
    stageTasksInput(join(target, 'input'), directory);
    cpSync(tasksProgram, join(target, 'Program.cs'));
    cpSync(join(here, 'package/PVAD.DemoTasks.csproj'), join(target, 'PVAD.DemoTasks.csproj'));
    cpSync(join(here, 'package/README.tasks.md'), join(target, 'README.md'));
    zipFolder(staging, 'pvade-demo-pdf-tasks', join(directory, tasksPackageName));
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

const listFiles = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? listFiles(join(directory, entry.name)) : [join(directory, entry.name)]);

// The workspace's stress tests (long text, 150 items, empty optional fields) must also work in the code package:
// render the data the Data tab would download and check wrapping, page breaks and page numbers.
function stressCheck(assembly) {
  const scratch = mkdtempSync(join(tmpdir(), 'pvade-demo-stress-'));
  try {
    const input = join(scratch, 'input');
    mkdirSync(input);
    for (const name of ['report.json', 'form.json']) cpSync(join(inputDirectory, name), join(input, name));
    for (const language of ['en', 'de', 'ar']) {
      const state = { ...defaultState(language), stress: { longText: true, manyItems: true, emptyOptional: true } };
      writeFileSync(join(input, `invoice.${language}.json`), JSON.stringify(invoiceInput(state), null, 2));
    }
    run('dotnet', [assembly, input, join(scratch, 'output')], { env: process.env });
    for (const language of ['en', 'de', 'ar']) {
      const pdf = join(scratch, 'output', `invoice.${language}.pdf`);
      const pages = pageCount(pdf);
      assert.ok(pages >= 3, `Stress invoice ${language} should span several pages, got ${pages}.`);
      if (language !== 'ar') {
        const text = pdfText(pdf);
        assert.ok(text.includes(language === 'de' ? `Seite ${pages} von ${pages}` : `Page ${pages} of ${pages}`), `${language}: page counter`);
        assert.ok(text.includes(language === 'de' ? 'Catering-Paket 149' : 'Catering package 149'), `${language}: item 149`);
      }
    }
    // Rounding: the website preview and Program.cs must agree to the cent on awkward quantities and prices.
    const tricky = { ...defaultState('en'), items: [
      { description: 'Half units', quantity: 1.5, unitPrice: 0.333 },
      { description: 'Float edge', quantity: 3, unitPrice: 1.005 },
      { description: 'Small parts', quantity: 7, unitPrice: 0.07 },
      { description: 'Rounded price', quantity: 2.25, unitPrice: 19.999 },
    ] };
    const trickyInput = invoiceInput(tricky);
    writeFileSync(join(input, 'invoice.en.json'), JSON.stringify(trickyInput, null, 2));
    run('dotnet', [assembly, input, join(scratch, 'rounding')], { env: process.env });
    const roundingText = pdfText(join(scratch, 'rounding', 'invoice.en.pdf'));
    const expected = totals(trickyInput);
    for (const [label, cents] of Object.entries(expected))
      assert.ok(roundingText.includes(formatMoney(cents, trickyInput)), `rounding: ${label} ${formatMoney(cents, trickyInput)} not in the PDF`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function generate(outputDirectory) {
  mkdirSync(outputDirectory, { recursive: true });
  await withNativeTestSession(async () => {
    run('dotnet', ['build', project, '-c', 'Release', '-nologo', '-v', 'quiet'], { env: process.env });
    const { assembly } = nativeTestProjectPaths(project, 'Release');
    run('dotnet', [assembly, inputDirectory, outputDirectory], { env: process.env });
    stressCheck(assembly);
    const tasksInput = mkdtempSync(join(tmpdir(), 'pvade-demo-tasks-input-'));
    try {
      stageTasksInput(tasksInput, outputDirectory);
      for (const [taskProject, args] of [[tasksProject, [tasksInput, outputDirectory]], [fixturesProject, [outputDirectory, fixturesInputDirectory]]]) {
        run('dotnet', ['build', taskProject, '-c', 'Release', '-nologo', '-v', 'quiet'], { env: process.env });
        run('dotnet', [nativeTestProjectPaths(taskProject, 'Release').assembly, ...args], { env: process.env });
      }
    } finally {
      rmSync(tasksInput, { recursive: true, force: true });
    }
  });
  for (const sample of samples) {
    const pdf = join(outputDirectory, sample.file);
    assert.ok(existsSync(pdf), `${sample.file} was not generated.`);
    const thumbnail = join(outputDirectory, sample.file.replace(/\.pdf$/, ''));
    run('pdftoppm', ['-png', '-singlefile', '-f', '1', '-l', '1', '-scale-to-x', '640', '-scale-to-y', '-1', pdf, thumbnail]);
  }
  for (const sample of taskSamples.filter(item => !item.existing)) {
    const pdf = join(outputDirectory, sample.file);
    assert.ok(existsSync(pdf), `${sample.file} was not generated.`);
    assert.ok(existsSync(join(outputDirectory, sample.report)), `${sample.report} was not generated.`);
    run('pdftoppm', ['-png', '-singlefile', '-f', '1', '-l', '1', '-scale-to-x', '640', '-scale-to-y', '-1', pdf, pdf.replace(/\.pdf$/, '')]);
  }
  for (const sample of taskSamples.filter(item => item.source)) cpSync(join(fixturesInputDirectory, sample.source), join(outputDirectory, sample.source));
  buildPackage(outputDirectory);
  buildTasksPackage(outputDirectory);
  const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
  const manifest = {
    schemaVersion: 1,
    generator: 'tools/demo-samples/generate.mjs',
    engine: { version, commit: run('git', ['rev-parse', 'HEAD']).trim() },
    license: 'Synthetic test session; used only to render these samples.',
    inputs: Object.fromEntries(readdirSync(inputDirectory).sort().map(name => [name, sha256(join(inputDirectory, name))])),
    program: sha256(join(here, 'PVAD.DemoSamples/Program.cs')),
    excerpts: programExcerpts(),
    samples: samples.map(sample => {
      const pdf = join(outputDirectory, sample.file);
      const png = sample.file.replace(/\.pdf$/, '.png');
      return { ...sample, sha256: sha256(pdf), bytes: readFileSync(pdf).length, pages: pageCount(pdf),
        thumbnail: png, thumbnailSha256: sha256(join(outputDirectory, png)) };
    }),
    codePackage: { file: packageName, sha256: sha256(join(outputDirectory, packageName)) },
    tasks: {
      inputs: Object.fromEntries(readdirSync(fixturesInputDirectory).sort().map(name => [name, sha256(join(fixturesInputDirectory, name))])),
      program: sha256(tasksProgram),
      fixtures: sha256(join(here, 'PVAD.DemoFixtures/Program.cs')),
      excerpts: programExcerpts(readFileSync(tasksProgram, 'utf8')),
      samples: taskSamples.map(sample => {
        const pdf = join(outputDirectory, sample.file);
        const png = sample.file.replace(/\.pdf$/, '.png');
        return { ...sample, sha256: sha256(pdf), bytes: readFileSync(pdf).length, pages: pageCount(pdf),
          reportSha256: sha256(join(outputDirectory, sample.report)), thumbnail: png,
          ...(sample.attachment ? { attachmentSha256: sha256(join(outputDirectory, sample.attachment)) } : {}),
          ...(sample.source ? { sourceSha256: sha256(join(outputDirectory, sample.source)) } : {}) };
      }),
      codePackage: { file: tasksPackageName, sha256: sha256(join(outputDirectory, tasksPackageName)) },
    },
  };
  writeFileSync(join(outputDirectory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

async function check() {
  const scratch = mkdtempSync(join(tmpdir(), 'pvade-demo-check-'));
  try {
    const fresh = await generate(scratch);
    const published = JSON.parse(readFileSync(join(publishedDirectory, 'manifest.json'), 'utf8'));
    assert.deepEqual(fresh.inputs, published.inputs, 'Inputs changed since the samples were generated.');
    assert.equal(fresh.program, published.program, 'Program.cs changed since the samples were generated.');
    for (const sample of fresh.samples) {
      const before = join(publishedDirectory, sample.file);
      assert.equal(sample.pages, pageCount(before), `${sample.file}: page count differs.`);
      assert.equal(pdfText(join(scratch, sample.file)), pdfText(before), `${sample.file}: text differs.`);
      assert.equal(sample.sha256, sha256(before), `${sample.file}: bytes differ although the text matches.`);
      assert.equal(sample.thumbnailSha256, sha256(join(publishedDirectory, sample.thumbnail)), `${sample.thumbnail} differs.`);
    }
    assert.equal(fresh.codePackage.sha256, sha256(join(publishedDirectory, packageName)), 'Code package differs.');
    assert.deepEqual(fresh.tasks.inputs, published.tasks.inputs, 'Task inputs changed since the samples were generated.');
    assert.equal(fresh.tasks.program, published.tasks.program, 'PVAD.DemoTasks/Program.cs changed since the samples were generated.');
    assert.equal(fresh.tasks.fixtures, published.tasks.fixtures, 'PVAD.DemoFixtures/Program.cs changed since the samples were generated.');
    for (const sample of fresh.tasks.samples) {
      const before = join(publishedDirectory, sample.file);
      if (sample.freshKey) {
        assert.equal(sample.pages, pageCount(before), `${sample.file}: page count differs.`);
        assert.equal(pdfText(join(scratch, sample.file)), pdfText(before), `${sample.file}: text differs.`);
      } else assert.equal(sample.sha256, sha256(before), `${sample.file}: bytes differ.`);
      assert.equal(sample.reportSha256, sha256(join(publishedDirectory, sample.report)), `${sample.report} differs.`);
      if (sample.attachment) assert.equal(sample.attachmentSha256, sha256(join(publishedDirectory, sample.attachment)), `${sample.attachment} differs.`);
    }
    assert.equal(fresh.tasks.codePackage.sha256, sha256(join(publishedDirectory, tasksPackageName)), 'Tasks code package differs.');
    console.log(`Samples match a fresh render (${fresh.samples.length + fresh.tasks.samples.length} files).`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === '--check') await check();
    else {
      const manifest = await generate(publishedDirectory);
      for (const sample of manifest.samples) console.log(`${sample.file}  ${sample.pages} page(s)  ${sample.bytes} bytes`);
    }
  } catch (error) {
    console.error(error.stderr || error.message);
    process.exitCode = 1;
  }
}
