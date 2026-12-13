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

/** Code between `// demo-excerpt:<name>` and `// end-excerpt` in Program.cs, shown on the demo pages. */
export function programExcerpts(source = readFileSync(join(here, 'PVAD.DemoSamples/Program.cs'), 'utf8')) {
  return Object.fromEntries([...source.matchAll(/^[ \t]*\/\/ demo-excerpt:(\w+)\n([\s\S]*?)^[ \t]*\/\/ end-excerpt$/gm)]
    .map(([, name, body]) => [name, body.replace(/^ {4}/gm, '').trimEnd()]));
}
const packageName = 'pvade-demo-samples-code.zip';
const fixedTime = new Date('2026-12-01T00:00:00Z');

export const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300_000, ...options });
export const pageCount = path => Number(/^Pages:\s+(\d+)/m.exec(run('pdfinfo', [path]))[1]);
export const pdfText = path => run('pdftotext', ['-layout', '-enc', 'UTF-8', path, '-']);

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
    const entries = ['pvade-demo-samples', ...listFiles(target).map(path => relative(staging, path))].sort();
    for (const entry of entries) utimesSync(join(staging, entry), fixedTime, fixedTime);
    const archive = join(directory, packageName);
    rmSync(archive, { force: true });
    run('zip', ['-X', '-q', '-D', archive, ...entries.filter(entry => entry !== 'pvade-demo-samples')],
      { cwd: staging, env: { ...process.env, TZ: 'UTC' } });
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
  });
  for (const sample of samples) {
    const pdf = join(outputDirectory, sample.file);
    assert.ok(existsSync(pdf), `${sample.file} was not generated.`);
    const thumbnail = join(outputDirectory, sample.file.replace(/\.pdf$/, ''));
    run('pdftoppm', ['-png', '-singlefile', '-f', '1', '-l', '1', '-scale-to-x', '640', '-scale-to-y', '-1', pdf, thumbnail]);
  }
  buildPackage(outputDirectory);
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
    console.log(`Samples match a fresh render (${fresh.samples.length} files).`);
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
