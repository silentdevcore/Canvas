// Invoice workspace data (checklists/Try-PVADE-Redesign.md, step 4).
// The default data is the same input that tools/demo-samples renders into the sample PDFs, so the live preview,
// the Data tab, the code package and the sample files all describe one invoice.
import en from '../../../../tools/demo-samples/input/invoice.en.json' with { type: 'json' };
import de from '../../../../tools/demo-samples/input/invoice.de.json' with { type: 'json' };
import ar from '../../../../tools/demo-samples/input/invoice.ar.json' with { type: 'json' };

export const languages = [
  { code: 'en', label: 'English', data: en },
  { code: 'de', label: 'Deutsch', data: de },
  { code: 'ar', label: 'العربية', data: ar },
];
export const accents = [['Navy', '#062D55'], ['Teal', '#0F766E'], ['Plum', '#7E22CE'], ['Graphite', '#334155']];
export const stressTests = [
  { key: 'longText', title: 'Long item text', text: 'Wrapping inside table cells' },
  { key: 'manyItems', title: '150 line items', text: 'Page breaks and repeated table header' },
  { key: 'emptyOptional', title: 'Empty optional fields', text: 'What the template does with missing data' },
];
// Quantity and price caps keep every amount an exact integer number of cents in JavaScript (below 2^53).
export const limits = { items: 200, text: 300, reference: 40, quantity: 100_000, price: 1_000_000, link: 32_000 };
export const samplePath = '/examples/try/';
export const codePackage = `${samplePath}pvade-demo-samples-code.zip`;

// Long texts use only characters every font in the sample covers (Arabic: letters, digits and spaces).
const longTexts = {
  en: 'Conference room booking for the regional sales kick-off, including projector, flip charts, two breakout rooms, coffee service in the morning and afternoon, and use of the main hall until 21:00',
  de: 'Buchung Konferenzraum für das regionale Vertriebstreffen inklusive Beamer, Flipcharts, zwei Gruppenräumen, Kaffeeservice am Vormittag und Nachmittag sowie Nutzung des großen Saals bis 21:00 Uhr',
  ar: 'حجز قاعة المؤتمرات للاجتماع الإقليمي للمبيعات مع جهاز العرض ولوحات الكتابة وقاعتين جانبيتين وخدمة القهوة صباحا ومساء واستخدام القاعة الرئيسية حتى المساء',
};

const languageData = (code) => (languages.find((language) => language.code === code) ?? languages[0]).data;

export function defaultState(language = 'en') {
  const data = languageData(language);
  return {
    language: data.language,
    accent: data.accent,
    customer: data.buyer.name,
    reference: data.number,
    date: data.date,
    items: data.items.map((item) => ({ ...item })),
    stress: { longText: false, manyItems: false, emptyOptional: false },
    edited: false,
  };
}

/** Switching language keeps the user's own data; untouched defaults follow the new language. */
export function switchLanguage(state, language) {
  if (!state.edited) return { ...defaultState(language), accent: state.accent, stress: { ...state.stress } };
  return { ...state, language: languageData(language).language };
}

/** The full input document (same shape as tools/demo-samples/input/invoice.*.json), with stress tests applied. */
export function invoiceInput(state) {
  const base = languageData(state.language);
  const own = state.items.length ? state.items : base.items;
  let items = own.map((item) => ({ ...item }));
  if (state.stress.manyItems) {
    // Extra rows repeat the user's own items with a running number.
    items = Array.from({ length: Math.max(150, items.length) }, (_, index) => (index < own.length ? { ...own[index] }
      : { ...own[index % own.length], description: `${own[index % own.length].description} ${index + 1}` }));
  }
  if (state.stress.longText && items.length) items[0] = { ...items[0], description: longTexts[base.language] };
  const empty = state.stress.emptyOptional;
  return {
    ...structuredClone(base),
    accent: state.accent,
    buyer: { name: state.customer, lines: empty ? [] : [...base.buyer.lines] },
    number: state.reference,
    date: state.date,
    due: empty ? '' : base.due,
    items: items.map((item) => ({ ...item, quantity: toCents(item.quantity) / 100, unitPrice: toCents(item.unitPrice) / 100 })),
    note: empty ? '' : base.note,
  };
}

/** Rounds to whole cents, half away from zero, without binary float errors (1.005 → 101, not 100). */
export const toCents = (value) => Math.round(Number(`${Number(value)}e2`)) || 0;

// Amounts are rounded like Program.cs: Math.Round(value, 2, MidpointRounding.AwayFromZero), all values are positive.
const roundedDivide = (numerator, divisor) => Number((numerator + divisor / 2n) / divisor);

/** Line amount in cents: quantity × unit price, both with two decimals, rounded to cents. */
export const lineCents = (item) => roundedDivide(BigInt(toCents(item.quantity)) * BigInt(toCents(item.unitPrice)), 100n);

export function totals(input) {
  const subtotal = input.items.reduce((sum, item) => sum + lineCents(item), 0);
  const tax = roundedDivide(BigInt(subtotal) * BigInt(Math.round(input.taxRate * 10_000)), 10_000n);
  return { subtotal, tax, total: subtotal + tax };
}

export const formatMoney = (amount, input) => `${new Intl.NumberFormat(input.culture, {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(amount / 100)} ${input.currency}`;

export const formatNumber = (value, input) => new Intl.NumberFormat(input.culture, { maximumFractionDigits: 2 }).format(Number(value));

export function formatDate(iso, input) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return '';
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(input.culture, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Splits rows into preview pages. The live preview only approximates page breaks; the sample PDF and the
 * code package show the engine's real layout.
 */
export function paginate(items, { first = 15, next = 30, closing = 7, charsPerLine = 46 } = {}) {
  const pages = [[]];
  let room = first;
  for (const item of items) {
    const height = Math.max(1, Math.ceil(String(item.description).length / charsPerLine));
    if (height > room && pages.at(-1).length) { pages.push([]); room = next; }
    pages.at(-1).push(item);
    room -= height;
  }
  const totalsOnNewPage = room < closing;
  return { pages, totalsOnNewPage };
}

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

// Share links carry the inputs in the URL fragment: browsers do not send it to the server.
function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  // In chunks: spreading a large array into fromCharCode exceeds the argument limit of some browsers.
  for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const fromBase64Url = (text) => new TextDecoder('utf-8', { fatal: true }).decode(
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (character) => character.charCodeAt(0)),
);

export function encodeShare(state) {
  return toBase64Url(JSON.stringify({
    v: 1, l: state.language, a: state.accent, c: state.customer, r: state.reference, d: state.date,
    i: state.items.map((item) => [item.description, item.quantity, item.unitPrice]),
    s: stressTests.filter((test) => state.stress[test.key]).map((test) => test.key),
  }));
}

const isText = (value, max) => typeof value === 'string' && value.length <= max;
const isAmount = (value, max) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;

/** Returns the shared state, or null when the link is damaged or outside the limits. */
export function decodeShare(encoded) {
  try {
    if (typeof encoded !== 'string' || encoded.length > limits.link) return null;
    const value = JSON.parse(fromBase64Url(encoded));
    if (value?.v !== 1 || !languages.some((language) => language.code === value.l)) return null;
    if (!accents.some(([, hex]) => hex === value.a)) return null;
    if (!isText(value.c, limits.text) || !isText(value.r, limits.reference) || !/^(\d{4}-\d{2}-\d{2})?$/.test(value.d)) return null;
    if (!Array.isArray(value.i) || value.i.length > limits.items) return null;
    const items = value.i.map((item) => {
      if (!Array.isArray(item) || !isText(item[0], limits.text) || !isAmount(item[1], limits.quantity) || !isAmount(item[2], limits.price)) throw new Error('item');
      return { description: item[0], quantity: item[1], unitPrice: item[2] };
    });
    if (!Array.isArray(value.s) || !value.s.every((key) => stressTests.some((test) => test.key === key))) return null;
    return {
      language: value.l, accent: value.a, customer: value.c, reference: value.r, date: value.d, items,
      stress: Object.fromEntries(stressTests.map((test) => [test.key, value.s.includes(test.key)])),
      edited: true,
    };
  } catch {
    return null;
  }
}

/** Characters the Arabic sample font can draw besides Arabic letters (see tools/demo-samples Program.cs). */
export function arabicFontProblems(input) {
  if (input.language !== 'ar') return [];
  const texts = [input.buyer.name, input.number, ...input.items.map((item) => item.description)];
  return texts.filter((text) => /[\u0600-\u06FF]/.test(text) && /[^\u0600-\u06FF !,\-.0-9:\u00A0]/.test(text));
}

const csString = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const csDecimal = (value) => `${Number(value).toFixed(2)}m`;

export function codeSamples(input) {
  const shown = input.items.slice(0, 3);
  const more = input.items.length - shown.length;
  const csharp = `// Program.cs in the code package renders this data with the public PVAD.Pdf API.
// Save the Data tab as input/invoice.${input.language}.json and run: dotnet run -- input output
var invoice = data with
{
    Accent = ${csString(input.accent)},
    Buyer = data.Buyer with { Name = ${csString(input.buyer.name)} },
    Number = ${csString(input.number)},
    Date = ${csString(input.date)},
    Items =
    [
${shown.map((item) => `        new LineItem(${csString(item.description)}, ${Number(item.quantity)}, ${csDecimal(item.unitPrice)}),`).join('\n')}${more ? `\n        // … ${more} more` : ''}
    ],
};
Samples.Invoice(invoice, fonts).Save("invoice.pdf");`;
  const json = JSON.stringify({ ...input, items: shown }, null, 2);
  const javascript = `// Placeholder: no JavaScript call for PDF rendering is documented yet.
const invoice = ${json};${more ? `\n// items: … ${more} more (see the Data tab)` : ''}
const pdf = await [SDK CALL](invoice);`;
  const curl = `# Placeholder: no HTTP endpoint for this example is documented yet.
# invoice.${input.language}.json is the file from the Data tab.
curl -X POST "[API ENDPOINT]" \\
  -H "Content-Type: application/json" \\
  --data @invoice.${input.language}.json \\
  --output invoice.pdf`;
  return { 'C#': csharp, JavaScript: javascript, curl };
}
