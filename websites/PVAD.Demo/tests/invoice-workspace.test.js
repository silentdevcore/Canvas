import assert from 'node:assert/strict';
import test from 'node:test';
import {
  arabicFontProblems, codeSamples, decodeShare, defaultState, encodeShare, formatDate, formatMoney, invoiceInput,
  limits, lineCents, paginate, switchLanguage, toCents, totals,
} from '../src/try/invoiceModel.js';
import { getWorkspaceState, loadWorkspaceState, renderInvoiceWorkspace } from '../src/try/invoiceWorkspace.js';

function renderWorkspace(hash) {
  const oldWindow = globalThis.window;
  try {
    globalThis.window = { location: { hash, href: `http://localhost:5175/${hash}`, search: '' } };
    loadWorkspaceState(hash);
    return renderInvoiceWorkspace();
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
}

test('default data matches the sample PDF input: same totals and formats as the engine output', () => {
  const en = invoiceInput(defaultState('en'));
  const de = invoiceInput(defaultState('de'));
  assert.deepEqual(totals(en), { subtotal: 147600, tax: 28044, total: 175644 });
  assert.equal(formatMoney(totals(en).total, en), '1,756.44 EUR');
  assert.equal(formatMoney(totals(de).total, de), '1.756,44 EUR');
  assert.equal(formatDate(en.date, en), '13/07/2026');
  assert.equal(formatDate(de.date, de), '13.07.2026');
  assert.equal(en.buyer.name, 'Northwind Travel Desk');
  assert.equal(en.number, 'BR-2026-0713');
});

test('stress tests: long text on the first item, 150 items, empty optional fields', () => {
  const state = { ...defaultState('en'), stress: { longText: true, manyItems: true, emptyOptional: true } };
  const input = invoiceInput(state);
  assert.equal(input.items.length, 150);
  assert.ok(input.items[0].description.length > 150);
  assert.equal(input.items.filter((item) => item.description.length > 150).length, 1, 'only the first item is long');
  assert.equal(input.items[148].description, 'Catering package 149');
  assert.deepEqual([input.due, input.note, input.buyer.lines], ['', '', []]);
  assert.ok(paginate(input.items).pages.length > 3);
  assert.equal(paginate(invoiceInput(defaultState('en')).items).pages.length, 1);
  assert.deepEqual(arabicFontProblems(invoiceInput({ ...state, ...defaultState('ar'), stress: state.stress })), []);
});

test('language switch: untouched defaults follow the language, edited data stays', () => {
  const arabic = switchLanguage(defaultState('en'), 'ar');
  assert.equal(arabic.items[0].description, 'حجز قاعة المؤتمرات');
  assert.equal(invoiceInput(arabic).direction, 'rtl');
  const edited = switchLanguage({ ...defaultState('en'), customer: 'Contoso', edited: true }, 'de');
  assert.equal(edited.customer, 'Contoso');
  assert.equal(edited.items[0].description, 'Conference room booking');
  assert.equal(invoiceInput(edited).labels.title, 'Rechnung');
});

test('share links round-trip and reject damaged or oversized data', () => {
  const state = { ...defaultState('de'), customer: 'Ärger & Co. "Test" 🙂', accent: '#0F766E', stress: { longText: true, manyItems: false, emptyOptional: false }, edited: true };
  const decoded = decodeShare(encodeShare(state));
  assert.deepEqual(decoded, { ...state, language: 'de' });
  assert.equal(decodeShare('not-base64!'), null);
  assert.equal(decodeShare(encodeShare({ ...state, accent: 'red' })), null);
  assert.equal(decodeShare(encodeShare({ ...state, items: Array.from({ length: 201 }, () => state.items[0]) })), null);
  assert.equal(decodeShare(encodeShare({ ...state, items: [{ description: 'x', quantity: -1, unitPrice: 1 }] })), null);
  assert.equal(decodeShare(encodeShare({ ...state, customer: 'x'.repeat(301) })), null);
});

test('shared inputs are escaped, never rendered as markup', () => {
  const evil = { ...defaultState('en'), customer: '<img src=x onerror=alert(1)>', items: [{ description: '<script>x</script>', quantity: 1, unitPrice: 1 }], edited: true };
  const html = renderWorkspace(`#try/invoice?s=${encodeShare(evil)}`);
  assert.doesNotMatch(html, /<img src=x|<script>x/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.equal(getWorkspaceState().customer, evil.customer);
});

test('a damaged share link shows the default example with a notice', () => {
  const html = renderWorkspace('#try/invoice?s=%%%');
  assert.match(html, /This share link could not be read/);
  assert.equal(getWorkspaceState().customer, 'Northwind Travel Desk');
});

test('workspace marks live preview and sample file and links the real engine output', () => {
  const html = renderWorkspace('#try/invoice');
  assert.match(html, /<h1 id="tw-title" tabindex="-1">Create an invoice<\/h1>/);
  assert.match(html, />Live preview</);
  assert.match(html, />Sample file</);
  assert.match(html, /href="\/examples\/try\/invoice\.en\.pdf" download/);
  assert.match(html, /href="\/examples\/try\/pvade-demo-samples-code\.zip" download/);
  assert.match(html, /Your changes are not in it\./);
  assert.match(html, /aria-label="Page 1 of 1"/);
  assert.doesNotMatch(html, /undefined|NaN|中文/);
});

test('code samples: C# uses only the code package, other languages keep placeholders', () => {
  const input = invoiceInput({ ...defaultState('en'), customer: 'Say "hi" \\ there', stress: { longText: false, manyItems: true, emptyOptional: false } });
  const code = codeSamples(input);
  assert.match(code['C#'], /Samples\.Invoice\(invoice, fonts\)\.Save\("invoice\.pdf"\);/);
  assert.match(code['C#'], /Name = "Say \\"hi\\" \\\\ there"/);
  assert.match(code['C#'], /\/\/ … 147 more/);
  assert.match(code.JavaScript, /\[SDK CALL\]/);
  assert.match(code.curl, /\[API ENDPOINT\]/);
  assert.match(code.curl, /--data @invoice\.en\.json/);
});

test('Arabic data with characters outside the sample font is reported', () => {
  const state = { ...defaultState('ar'), items: [{ description: 'حجز A4 (قاعة)', quantity: 1, unitPrice: 1 }], edited: true };
  assert.deepEqual(arabicFontProblems(invoiceInput(state)), ['حجز A4 (قاعة)']);
});

test('amounts are rounded to cents like Program.cs, without binary float errors (re-review R-1)', () => {
  assert.equal(toCents(1.005), 101);
  assert.equal(toCents(0.333), 33);
  assert.equal(lineCents({ quantity: 1.5, unitPrice: 0.33 }), 50); // 0.495 rounds half away from zero
  const input = invoiceInput({ ...defaultState('en'), items: [
    { description: 'Half units', quantity: 1.5, unitPrice: 0.333 },
    { description: 'Float edge', quantity: 3, unitPrice: 1.005 },
  ] });
  // The data handed to the code package carries the same two-decimal values the preview computes with.
  assert.deepEqual(input.items.map((item) => [item.quantity, item.unitPrice]), [[1.5, 0.33], [3, 1.01]]);
  assert.deepEqual(totals(input), { subtotal: 353, tax: 67, total: 420 });
  const largest = invoiceInput({ ...defaultState('en'), items: Array.from({ length: limits.items }, () => ({ description: 'x', quantity: limits.quantity, unitPrice: limits.price })) });
  assert.ok(Number.isSafeInteger(totals(largest).total));
});

test('share links: big inputs encode without errors; every link within the limit opens again (re-review R-2)', () => {
  const big = { ...defaultState('ar'), edited: true, items: Array.from({ length: limits.items }, () => ({ description: 'ف'.repeat(limits.text), quantity: 1, unitPrice: 1 })) };
  const encoded = encodeShare(big);
  assert.ok(encoded.length > limits.link, 'the workspace must refuse this link instead of handing it out');
  assert.equal(decodeShare(encoded), null);
  const small = { ...defaultState('ar'), edited: true };
  assert.deepEqual(decodeShare(encodeShare(small)), { ...small, stress: { longText: false, manyItems: false, emptyOptional: false } });
});
