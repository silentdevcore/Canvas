// Wave 3 of Try PVADE (checklists/Try-PVADE-Alle-Produktbereiche.md, E5-2): every file the pages point at exists and
// matches the manifest, the pages carry their honest labels, and the reports behind them say what the pages claim.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderSheet, wave3Demos } from '../src/try/wave3Demos.js';

const published = new URL('../public/examples/try/', import.meta.url);
const read = (name) => readFileSync(new URL(name, published));
const json = (name) => JSON.parse(read(name));
const manifest = json('manifest.json');
const sha256 = (name) => createHash('sha256').update(read(name)).digest('hex');
globalThis.window ??= { location: { hash: '', href: 'http://localhost:5175/', search: '' } };

const render = (demo, hash = `#${demo.route}`) => { demo.load(hash); return demo.render(); };

test('each wave 3 demo has a unique route and every file it offers is published', () => {
  assert.deepEqual(wave3Demos.map((demo) => demo.route), ['try/spreadsheet', 'try/migrate-code', 'try/migrate-report', 'try/import', 'try/designer']);
  for (const demo of wave3Demos) {
    const html = render(demo);
    assert.doesNotMatch(html, /undefined|NaN|\[object /, demo.route);
    for (const [, file] of html.matchAll(/href="\/examples\/try\/([^"]+)"/g)) assert.ok(existsSync(new URL(file, published)), `${demo.route}: ${file}`);
  }
  for (const sample of manifest.wave3.samples) {
    assert.equal(sha256(sample.file), sample.sha256, `${sample.file} does not match the manifest`);
    assert.equal(sha256(sample.report), sample.reportSha256, `${sample.report} does not match the manifest`);
    for (const name of Object.keys(sample.fileDigests)) assert.ok(existsSync(new URL(name, published)), name);
    if (sample.source) assert.equal(sha256(sample.source), sample.sourceSha256, sample.source);
  }
  assert.equal(sha256(manifest.wave3.mailMerge.codePackage.file), manifest.wave3.mailMerge.codePackage.sha256);
  assert.equal(sha256(manifest.wave3.mailMerge.sample), manifest.wave3.mailMerge.sampleSha256);
});

test('views and options in the address are applied; unknown ones fall back to the first', () => {
  const [spreadsheet, migrate, , importDemo] = wave3Demos;
  assert.deepEqual((spreadsheet.load('#try/spreadsheet?show=image'), spreadsheet.getState()), { option: 'budget', view: 'image' });
  assert.deepEqual((migrate.load('#try/migrate-code?o=aspose-cells&show=after'), migrate.getState()), { option: 'aspose-cells', view: 'after' });
  assert.deepEqual((importDemo.load('#try/import?show=sideways'), importDemo.getState()), { option: 'invoice', view: 'boxes' });
});

test('the pages carry their honest labels (E5-2-4 to E5-2-6) and name no provider the Company site does not', () => {
  const pages = Object.fromEntries(wave3Demos.map((demo) => [demo.route, render(demo)]));
  assert.match(pages['try/spreadsheet'], /Calculated by PVADE when this page was built/);
  assert.match(pages['try/migrate-code'], /PVADE migration report – review the code before use/);
  assert.match(pages['try/migrate-report'], /Layout migrated – data fields become placeholders/);
  assert.match(pages['try/import'], /Recognition preview – text boxes can be too narrow/);
  const all = Object.values(pages).join('');
  assert.doesNotMatch(all, /PDFsharp|QuestPDF|Telerik|Stimulsoft|Crystal|FastReport|ClosedXML|EPPlus|NPOI|Spire/);
  assert.doesNotMatch(all, /\bperfect\b|pixel-perfect|100 ?%|fully automatic/i);
});

test('the spreadsheet report holds the totals the page shows, and the sheet can show formulas or values', () => {
  const report = json('budget.report.json');
  const value = (cell) => report.totals.find((item) => item.cell === cell).value;
  assert.equal(report.formulas, 8);
  assert.deepEqual(['F2', 'F3', 'F4', 'F5'].map(value), ['4,400', '2,850', '1,650', '8,900']);
  assert.match(renderSheet(report, true), /<code>=SUM\(F2:F4\)<\/code>/);
  assert.doesNotMatch(renderSheet(report, false), /<code>=SUM/);
  assert.match(renderSheet(report, false), />8,900</);
});

test('the long order list runs over four PDF pages with every line and the total (W19)', () => {
  const report = json('order-lines.report.json');
  assert.equal(report.rows, 122);
  assert.equal(report.pages, 4);
  assert.deepEqual(report.totals.at(-1), { cell: 'D122', formula: '=SUM(D2:D121)', value: '6,327.00' });
  assert.equal(report.grid.length, 30);
  assert.match(renderSheet(report, false), /Rows 1–30 of 122\. The PDF shows every row\./);
  assert.match(renderSheet(report, false), /<table data-partial>/);
  assert.doesNotMatch(renderSheet(json('budget.report.json'), false), /data-partial|Rows 1–/);
});

test('the price list shows two decimals and thousands separators in sheet, PDF and image (W18)', () => {
  const report = json('price-list.report.json');
  const last = report.grid[report.rows - 1];
  assert.deepEqual(last.slice(3).map((cell) => [cell.text, cell.format]), [['1,738.00', '#,##0.00'], ['330.22', '#,##0.00'], ['2,068.22', '#,##0.00']]);
  assert.ok(report.grid.flat().every((cell) => !/\d\.\d{3,}/.test(cell.text)), 'no unformatted binary fractions');
  const [spreadsheet] = wave3Demos;
  assert.deepEqual((spreadsheet.load('#try/spreadsheet?o=price-list&show=pdf'), spreadsheet.getState()), { option: 'price-list', view: 'pdf' });
});

test('the XLSX stores the calculated results next to the formulas (W16)', { skip: !existsSync('/usr/bin/unzip') && 'unzip is not installed' }, async () => {
  const { execFileSync } = await import('node:child_process');
  const sheet = execFileSync('unzip', ['-p', new URL('budget.xlsx', published).pathname, 'xl/worksheets/sheet1.xml'], { encoding: 'utf8' });
  assert.match(sheet, /<x:c r="F5"[^>]*><x:f>SUM\(F2:F4\)<\/x:f><x:v>8900<\/x:v><\/x:c>/);
});

test('migration reports: the iText 7 table stays a warning, the code keeps page and save inside the method (W15)', () => {
  const itext = json('itext7.migration.json');
  assert.deepEqual(itext.diagnostics.filter((item) => item.severity === 'Warning').map((item) => item.id), ['CANMIGITEXT005']);
  assert.ok(itext.diagnostics.some((item) => item.id === 'CANMIGITEXT019'));
  const after = read('itext7.after.cs').toString();
  // Since the early-exit fix, the save of a using document sits in a finally block (CANMIGITEXT021),
  // still inside the method: every exit of the block saves the document.
  assert.match(after, /var page = document\.AddPage\(\);\n {8}try\n {8}{[\s\S]*\n {8}}\n {8}finally\n {8}{\n {12}document\.Save\(path\);\n {8}}\n {4}}\n}/);
  assert.equal(after.match(/document\.Save\(/g).length, 1);
  assert.ok(itext.diagnostics.some((item) => item.id === 'CANMIGITEXT021'));
  assert.match(after, /DrawTextFromTop\("Order confirmation", 40, 40, 18\)/);
  assert.match(after, /DrawTextFromTop\("Thank you for your order\.", 40, 70, 12\)/);
  assert.equal(json('aspose-cells.migration.json').provider, 'Aspose.Cells');
  assert.match(read('aspose-cells.after.cs').toString(), /new PvadWorkbook\(\)/);
});

test('report migration keeps placeholders; the import report counts what it found; the template opens again', () => {
  const booking = json('booking-summary.report.json');
  assert.deepEqual(booking.placeholders, ['{{item}}', '{{amount}}']);
  assert.ok(booking.diagnostics.some((item) => item.id === 'CANMIGJRXML001'));
  const imported = json('invoice.imported.report.json');
  assert.deepEqual(imported.elementTypes, { rect: 4, shape: 1, text: 42 });
  assert.equal(imported.boxes.length, 47);
  assert.ok(imported.boxes.every((box) => box.x >= 0 && box.y >= 0 && box.x + box.width <= imported.pageWidth + 1 && box.y + box.height <= imported.pageHeight + 1));
  const template = json('invoice-template.report.json');
  assert.equal(template.pages, 1);
  assert.equal(template.elements, json('invoice-template.design.json').Pages[0].Elements.length);
  assert.equal(read('invoice-template.pvadp').subarray(0, 2).toString('latin1'), 'PK');
});
