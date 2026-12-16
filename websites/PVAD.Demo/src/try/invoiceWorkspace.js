// Invoice workspace "Create an invoice" (checklists/Try-PVADE-Redesign.md, step 4; design board
// "Demo-Arbeitsbereich: Rechnung"). Live HTML preview, sample PDF built with the engine, share link, code and data.
import { icon, renderCrumbs, renderTrialCallout } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import {
  accents, arabicFontProblems, codePackage, codeSamples, decodeShare, defaultState, encodeShare, escapeHtml as e,
  formatDate, formatMoney, formatNumber, invoiceInput, languages, limits, lineCents, paginate, samplePath, stressTests,
  switchLanguage, toCents, totals,
} from './invoiceModel.js';
import { loadManifest } from './common.js';

export const invoiceRoute = 'try/invoice';
const detailTabs = ['Guide', 'Code', 'Data', 'Limits'];
const codeLanguages = ['C#', 'JavaScript', 'curl'];
const zoomSteps = [50, 75, 100, 125, 150];

let state = defaultState();
let ui = { tab: 'Code', code: 'C#', zoom: 100, view: 'input', notice: '', progress: new Set() };
let manifest = null;

/** Reads the state from a share link (`#try/invoice?s=…`); a damaged link falls back to the defaults with a notice. */
export function loadWorkspaceState(hash) {
  const shared = new URLSearchParams(hash.split('?')[1] ?? '').get('s');
  const decoded = shared ? decodeShare(shared) : null;
  state = decoded ?? defaultState();
  ui = { ...ui, notice: shared && !decoded ? 'This share link could not be read. You see the default example.' : '', progress: new Set() };
}

export const getWorkspaceState = () => state;

const sampleFile = (language) => `invoice.${language}.pdf`;
const fieldId = (name) => `tw-${name}`;

// The date picker shows the browser's date format; the hint shows the format of the document language.
const dateHint = () => {
  const formatted = formatDate(state.date, invoiceInput(state));
  return formatted ? `On the invoice: ${formatted}` : 'No date on the invoice';
};

function renderItemRow(item, index) {
  const label = index + 1;
  return `
    <div class="tw-item" data-item="${index}">
      <label class="dm-visually-hidden" for="tw-item-${index}-description">Item ${label} description</label>
      <input id="tw-item-${index}-description" class="tw-item__description" data-item-field="description" value="${e(item.description)}" maxlength="${limits.text}" autocomplete="off" placeholder="Description">
      <div class="tw-item__row">
        <span aria-hidden="true">Qty</span>
        <label class="dm-visually-hidden" for="tw-item-${index}-quantity">Item ${label} quantity</label>
        <input id="tw-item-${index}-quantity" data-item-field="quantity" type="number" min="0" max="${limits.quantity}" step="1" inputmode="numeric" value="${e(item.quantity)}">
        <span aria-hidden="true">Unit price</span>
        <label class="dm-visually-hidden" for="tw-item-${index}-price">Item ${label} unit price</label>
        <input id="tw-item-${index}-price" data-item-field="unitPrice" type="number" min="0" max="${limits.price}" step="0.01" inputmode="decimal" value="${e(item.unitPrice)}">
        <button type="button" class="tw-icon-button" data-remove-item="${index}" aria-label="Remove item ${label}"${state.items.length <= 1 ? ' disabled' : ''}>${icon('trash', 16)}</button>
      </div>
    </div>`;
}

function renderForm() {
  return `
    <form class="tw-form" aria-label="Invoice data" data-tw-form novalidate>
      <section class="tw-card">
        <h2>Invoice data</h2>
        <label class="tw-field" for="${fieldId('customer')}">Customer
          <input id="${fieldId('customer')}" data-field="customer" value="${e(state.customer)}" maxlength="${limits.text}" autocomplete="off" required aria-describedby="tw-customer-error">
        </label>
        <p class="tw-error" id="tw-customer-error"${state.customer.trim() ? ' hidden' : ''}>Enter a customer name.</p>
        <div class="tw-pair">
          <label class="tw-field" for="${fieldId('reference')}">Reference
            <input id="${fieldId('reference')}" data-field="reference" value="${e(state.reference)}" maxlength="${limits.reference}" autocomplete="off">
          </label>
          <div class="tw-group">
            <label class="tw-field" for="${fieldId('date')}">Date
              <input id="${fieldId('date')}" data-field="date" type="date" value="${e(state.date)}" aria-describedby="tw-date-hint">
            </label>
            <span class="tw-hint" id="tw-date-hint" data-date-hint>${e(dateHint())}</span>
          </div>
        </div>
      </section>
      <section class="tw-card" aria-labelledby="tw-items-title">
        <h2 id="tw-items-title">Line items</h2>
        <div class="tw-items" data-tw-items>${state.items.map(renderItemRow).join('')}</div>
        <button type="button" class="tw-add" data-add-item${state.items.length >= limits.items ? ' disabled' : ''}>${icon('plus', 15)} Add line item</button>
      </section>
      <section class="tw-card">
        <h2>Look and language</h2>
        <div class="tw-group">
          <span class="tw-group__label" id="tw-accent-label">Accent colour</span>
          <div class="tw-swatches" role="group" aria-labelledby="tw-accent-label">
            ${accents.map(([name, hex]) => `<button type="button" class="tw-swatch" style="--swatch: ${hex}" data-accent="${hex}" aria-label="${name}" aria-pressed="${state.accent === hex}"></button>`).join('')}
          </div>
        </div>
        <div class="tw-group">
          <span class="tw-group__label" id="tw-language-label">Document language</span>
          <div class="tw-segmented" role="group" aria-labelledby="tw-language-label">
            ${languages.map((language) => `<button type="button" data-language="${language.code}" lang="${language.code}" aria-pressed="${state.language === language.code}">${language.label}</button>`).join('')}
          </div>
          <span class="tw-hint">العربية is laid out right to left. The page itself stays in English.</span>
        </div>
      </section>
      <fieldset class="tw-card tw-stress">
        <legend><h2>Stress tests</h2></legend>
        ${stressTests.map((test) => `
          <label class="tw-check"><input type="checkbox" data-stress="${test.key}"${state.stress[test.key] ? ' checked' : ''}>
            <span><b>${test.title}</b><br>${test.text}</span></label>`).join('')}
      </fieldset>
    </form>`;
}

function renderPage(input, rows, number, count, { first, last, totalsOnly = false }) {
  const { subtotal, tax, total } = totals(input);
  // <bdi> keeps Latin text, numbers and amounts in their own order inside the Arabic page.
  const money = (value) => `<bdi dir="ltr">${e(formatMoney(value, input))}</bdi>`;
  const text = (value) => `<bdi>${e(value)}</bdi>`;
  const meta = [[input.labels.number, input.number], [input.labels.date, formatDate(input.date, input)], [input.labels.due, formatDate(input.due, input)]]
    .filter(([, value]) => value);
  const head = first ? `
      <div class="tw-doc__top">
        <div><p class="tw-doc__title">${e(input.labels.title)}</p><p class="tw-doc__seller"><b>${text(input.seller.name)}</b>${input.seller.lines.map((line) => `<br>${text(line)}`).join('')}</p></div>
        <dl class="tw-doc__meta">${meta.map(([label, value]) => `<div><dt>${e(label)}</dt><dd><bdi dir="ltr">${e(value)}</bdi></dd></div>`).join('')}</dl>
      </div>
      <p class="tw-doc__buyer"><span>${e(input.labels.billTo)}</span><b>${input.buyer.name ? text(input.buyer.name) : '<span class="tw-doc__missing">—</span>'}</b>${input.buyer.lines.map((line) => `<br>${text(line)}`).join('')}</p>` : '';
  const table = totalsOnly ? '' : `
      <table class="tw-doc__table">
        <thead><tr><th scope="col">${e(input.labels.description)}</th><th scope="col">${e(input.labels.quantity)}</th><th scope="col">${e(input.labels.unitPrice)}</th><th scope="col">${e(input.labels.amount)}</th></tr></thead>
        <tbody>${rows.map((item) => `<tr><td>${text(item.description)}</td><td>${e(formatNumber(item.quantity, input))}</td><td>${money(toCents(item.unitPrice))}</td><td>${money(lineCents(item))}</td></tr>`).join('')}</tbody>
      </table>`;
  const closing = last ? `
      <dl class="tw-doc__totals">
        <div><dt>${e(input.labels.subtotal)}</dt><dd>${money(subtotal)}</dd></div>
        <div><dt>${e(input.labels.tax)}</dt><dd>${money(tax)}</dd></div>
        <div class="tw-doc__total"><dt>${e(input.labels.total)}</dt><dd>${money(total)}</dd></div>
      </dl>
      ${input.note ? `<p class="tw-doc__note">${e(input.note)}</p>` : ''}` : '';
  const counter = input.labels.pageCounter.replace('{page}', number).replace('{total}', count);
  return `
    <article class="tw-doc" lang="${input.language}" dir="${input.direction}" style="--accent: ${input.accent}" aria-label="Page ${number} of ${count}">
      ${head}${table}${closing}
      <footer class="tw-doc__foot"><span>${e(input.sampleNotice)}</span><span>${e(counter)}</span></footer>
    </article>`;
}

function renderPreviewPages(input) {
  const { pages, totalsOnNewPage } = paginate(input.items);
  const count = pages.length + (totalsOnNewPage ? 1 : 0);
  const html = pages.map((rows, index) => renderPage(input, rows, index + 1, count, {
    first: index === 0, last: !totalsOnNewPage && index === pages.length - 1,
  }));
  if (totalsOnNewPage) html.push(renderPage(input, [], count, count, { first: false, last: true, totalsOnly: true }));
  return { html: html.join(''), count };
}

function renderResult() {
  const input = invoiceInput(state);
  const { html, count } = renderPreviewPages(input);
  const file = sampleFile(state.language);
  return `
    <div class="tw-toolbar">
      <span class="tw-badge tw-badge--live">Live preview</span><span class="tw-muted">Updates as you type · page breaks approximate</span>
      <span class="tw-toolbar__zoom">
      <span class="tw-muted" data-page-count>${count === 1 ? '1 page' : `${count} pages`}</span>
      <button type="button" class="tw-icon-button" data-zoom="-1" aria-label="Zoom out"${ui.zoom <= zoomSteps[0] ? ' disabled' : ''}>${icon('zoomOut', 16)}</button>
      <span class="tw-zoom" aria-live="polite">${ui.zoom}%</span>
      <button type="button" class="tw-icon-button" data-zoom="1" aria-label="Zoom in"${ui.zoom >= zoomSteps.at(-1) ? ' disabled' : ''}>${icon('zoomIn', 16)}</button>
      </span>
    </div>
    <div class="tw-stage" style="--zoom: ${ui.zoom / 100}" tabindex="0" role="region" aria-label="Live preview, ${count} ${count === 1 ? 'page' : 'pages'}">${html}</div>
    <div class="tw-sample">
      <div class="tw-sample__text">
        <span><span class="tw-badge tw-badge--sample">Sample file</span> <b>${file}</b></span>
        <span class="tw-muted">Made with PVADE when this site was built, from the default ${e(languages.find((language) => language.code === state.language).label)} data. Your changes are not in it.</span>
      </div>
      <a class="co-button co-button--primary co-button--small" href="${samplePath}${file}" download data-progress="download">${icon('download', 16)} Download sample PDF</a>
      <a class="co-button co-button--outline co-button--small" href="${codePackage}" download data-progress="download">${icon('package', 16)} Code package</a>
    </div>`;
}

const progressSteps = [
  ['customer', 'Change the customer name'],
  ['item', 'Add a line item'],
  ['arabic', 'Switch the document language to العربية'],
  ['download', 'Download the sample PDF or the code package'],
];

function renderProgress() {
  return progressSteps.map(([key, text], index) => {
    const done = ui.progress.has(key);
    return `<li class="${done ? 'is-done' : ''}"><span class="tw-step" aria-hidden="true">${done ? icon('check', 12) : index + 1}</span><span>${text}<span class="dm-visually-hidden">${done ? ' (done)' : ''}</span></span></li>`;
  }).join('');
}

function renderDetailPanel(tab) {
  const input = invoiceInput(state);
  if (tab === 'Guide') {
    return `
      <ol class="tw-guide">
        <li>Change the data on the left; the preview follows as you type.</li>
        <li>Open <b>Data</b> and download the JSON. It has the same shape as <code>input/invoice.${state.language}.json</code> in the code package.</li>
        <li>Download the <a href="${codePackage}" download data-progress="download">code package</a>, replace the input file and run <code>dotnet run -- input output</code>.</li>
        <li>The package needs a PVADE license file; the README lists what to set.</li>
      </ol>
      <a class="tw-doc-link" href="${siteLinks.documentation}#code-path">${icon('book', 15)} Guide: generate PDFs from code</a>`;
  }
  if (tab === 'Code') {
    const code = codeSamples(input)[ui.code];
    return `
      <div class="tw-code-bar">
        <div class="tw-code-languages" role="group" aria-label="Code language">
          ${codeLanguages.map((language) => `<button type="button" data-code-language="${language}" aria-pressed="${ui.code === language}">${language}</button>`).join('')}
        </div>
        <button type="button" class="tw-icon-button" data-copy-code aria-label="Copy code">${icon('copy', 15)}</button>
      </div>
      <pre class="tw-code" tabindex="0"><code>${e(code)}</code></pre>
      <p class="tw-muted">${ui.code === 'C#' ? 'Filled with your current inputs. <code>data</code>, <code>LineItem</code> and <code>Samples.Invoice</code> come from Program.cs in the code package.' : 'Text in [SQUARE BRACKETS] is a placeholder until this call is documented.'}</p>`;
  }
  if (tab === 'Data') {
    const problems = arabicFontProblems(input);
    return `
      <p class="tw-muted">Your current inputs, including stress tests, in the input format of the code package. Nothing leaves your browser.</p>
      ${problems.length ? `<p class="tw-warning" role="status">${icon('alert', 15)} The Arabic sample font cannot draw some characters in: ${problems.map((text) => `“${e(text)}”`).join(', ')}. The code package would stop with an error; use Arabic letters, digits and spaces.</p>` : ''}
      <button type="button" class="co-button co-button--outline co-button--small" data-download-data>${icon('download', 15)} Download invoice.${state.language}.json</button>
      <pre class="tw-code tw-code--data" tabindex="0"><code>${e(JSON.stringify(input, null, 2))}</code></pre>`;
  }
  const sample = manifest?.samples?.find((item) => item.file === sampleFile(state.language));
  return `
    <ul class="tw-limits">
      <li><b>Live preview</b> is HTML drawn in your browser. Page breaks are approximate; the sample PDF and the code package show the engine's layout.</li>
      <li><b>Sample file</b> was rendered from the default data when this site was built. Your changes are not in it.</li>
      <li>Up to ${limits.items} line items; quantity up to ${limits.quantity.toLocaleString('en')}, unit price up to ${limits.price.toLocaleString('en')}. Each line is rounded to whole cents, as in the code package.</li>
      <li>Nothing you type is sent or stored. A share link carries your inputs after the <code>#</code>, which browsers do not send to the server.</li>
      <li>Document languages: English, German and Arabic. Arabic uses Noto Sans Arabic, which covers Arabic letters, digits and a few punctuation marks.</li>
      <li>In the Arabic PDF, letter pairs drawn as one ligature, such as lam-alef, are copied as a single character (ﻻ instead of لا).</li>
      <li>JavaScript and curl show placeholders in [SQUARE BRACKETS]; only the C# code package is runnable today.</li>
      ${sample ? `<li>Check the sample file: SHA-256 <code class="tw-hash">${e(sample.sha256)}</code>, ${sample.pages} ${sample.pages === 1 ? 'page' : 'pages'}, PVADE ${e(manifest.engine.version)}.</li>` : ''}
    </ul>`;
}

function renderAside() {
  return `
    <section class="tw-card" aria-labelledby="tw-progress-title">
      <h2 id="tw-progress-title">Try this</h2>
      <ol class="tw-progress" data-tw-progress>${renderProgress()}</ol>
    </section>
    <section class="tw-card tw-details">
      <div class="dm-tabs tw-tabs" role="tablist" aria-label="Details">
        ${detailTabs.map((tab) => `<button type="button" role="tab" id="tw-tab-${tab.toLowerCase()}" aria-controls="tw-panel" aria-selected="${ui.tab === tab}" tabindex="${ui.tab === tab ? 0 : -1}" data-detail-tab="${tab}">${tab}</button>`).join('')}
      </div>
      <div class="tw-panel" id="tw-panel" role="tabpanel" aria-labelledby="tw-tab-${ui.tab.toLowerCase()}" data-tw-panel>${renderDetailPanel(ui.tab)}</div>
    </section>`;
}

export function renderInvoiceWorkspace() {
  return `
    <section class="co-page-head tw-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Try PVADE', '#'], ['Create an invoice']])}
        <div class="tw-head__row">
          <div>
            <h1 id="tw-title" tabindex="-1">Create an invoice</h1>
            <p class="co-lede">Change the recipient and line items, then check the result. Expected result: an invoice PDF, one page with the default data.</p>
          </div>
          <div class="tw-head__actions">
            <button type="button" class="co-button co-button--outline co-button--small" data-reset>${icon('rotate', 16)} Reset</button>
            <button type="button" class="co-button co-button--outline co-button--small" data-share>${icon('link', 16)} Copy share link</button>
          </div>
        </div>
        <p class="tw-status" role="status" data-tw-status>${e(ui.notice)}</p>
        <label class="tw-share-fallback" data-share-fallback hidden>Copy this link<input readonly data-share-field></label>
      </div>
    </section>
    <section class="tw-section">
      <div class="co-container">
        <div class="tw-views" role="group" aria-label="Show">
          ${[['input', 'Input'], ['result', 'Result'], ['guide', 'Guide']].map(([key, label]) => `<button type="button" data-view="${key}" aria-pressed="${ui.view === key}">${label}</button>`).join('')}
        </div>
        <div class="tw-layout" data-view-active="${ui.view}">
          <div class="tw-pane tw-pane--input" data-tw-form-host>${renderForm()}</div>
          <section class="tw-pane tw-pane--result" aria-label="Result" data-tw-result>${renderResult()}</section>
          <aside class="tw-pane tw-pane--guide" aria-label="Guide and code" data-tw-aside>${renderAside()}</aside>
        </div>
      </div>
    </section>
    ${renderTrialCallout()}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Behaviour

const $ = (selector, root = document) => root.querySelector(selector);

function refresh({ form = false, focus = null } = {}) {
  if (form) $('[data-tw-form-host]').innerHTML = renderForm();
  $('[data-tw-result]').innerHTML = renderResult();
  $('[data-tw-panel]').innerHTML = renderDetailPanel(ui.tab);
  $('[data-tw-progress]').innerHTML = renderProgress();
  const hint = $('[data-date-hint]');
  if (hint) hint.textContent = dateHint();
  if (focus) $(focus)?.focus();
}

function setStatus(text) {
  const status = $('[data-tw-status]');
  status.textContent = '';
  // A fresh text node makes screen readers announce repeated messages too.
  window.setTimeout(() => { status.textContent = text; }, 30);
}

function update(change, options) {
  state = { ...state, ...change };
  refresh(options);
}

function onInput(event) {
  const target = event.target;
  if (target.dataset.field) {
    const value = target.value;
    if (target.dataset.field === 'customer') {
      if (value.trim() && value !== defaultState(state.language).customer) ui.progress.add('customer');
      $('#tw-customer-error').hidden = Boolean(value.trim());
      target.setAttribute('aria-invalid', String(!value.trim()));
    }
    update({ [target.dataset.field]: value, edited: true });
    return;
  }
  const row = target.closest('[data-item]');
  if (row && target.dataset.itemField) {
    const index = Number(row.dataset.item);
    const field = target.dataset.itemField;
    const max = field === 'quantity' ? limits.quantity : limits.price;
    const value = field === 'description' ? target.value : Math.min(max, Math.max(0, Number(target.value) || 0));
    update({ items: state.items.map((item, position) => (position === index ? { ...item, [field]: value } : item)), edited: true });
  }
}

function onChange(event) {
  const key = event.target.dataset.stress;
  if (key) update({ stress: { ...state.stress, [key]: event.target.checked } });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function share() {
  const encoded = encodeShare(state);
  const fallback = $('[data-share-fallback]');
  if (encoded.length > limits.link) {
    // A link this long would not open again (decodeShare) and many apps cut it off.
    fallback.hidden = true;
    setStatus('Too much data for a share link. Download the data in the Data tab instead.');
    return;
  }
  const link = `${window.location.origin}${window.location.pathname}#${invoiceRoute}?s=${encoded}`;
  if (await copyText(link)) {
    fallback.hidden = true;
    setStatus('Share link copied. It contains your inputs; nothing is stored on a server.');
  } else {
    fallback.hidden = false;
    $('[data-share-field]').value = link;
    $('[data-share-field]').select();
    setStatus('Copy the link from the field below. It contains your inputs; nothing is stored on a server.');
  }
}

function downloadData() {
  const input = invoiceInput(state);
  const blob = new Blob([`${JSON.stringify(input, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: `invoice.${input.language}.json` });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function selectTab(tab, focus = false) {
  ui.tab = tab;
  document.querySelectorAll('[data-detail-tab]').forEach((button) => {
    const active = button.dataset.detailTab === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    if (active && focus) button.focus();
  });
  const panel = $('[data-tw-panel]');
  panel.setAttribute('aria-labelledby', `tw-tab-${tab.toLowerCase()}`);
  panel.innerHTML = renderDetailPanel(tab);
}

async function onClick(event) {
  const target = event.target.closest('button, a');
  if (!target) return;
  const data = target.dataset;
  if ('progress' in data) { ui.progress.add(data.progress); $('[data-tw-progress]').innerHTML = renderProgress(); return; }
  if ('addItem' in data) {
    if (state.items.length >= limits.items) return;
    ui.progress.add('item');
    update({ items: [...state.items, { description: '', quantity: 1, unitPrice: 0 }], edited: true },
      { form: true, focus: `#tw-item-${state.items.length}-description` });
    return;
  }
  if ('removeItem' in data) {
    const index = Number(data.removeItem);
    if (state.items.length <= 1) return;
    const items = state.items.filter((_, position) => position !== index);
    update({ items, edited: true }, { form: true, focus: `#tw-item-${Math.min(index, items.length - 1)}-description` });
    setStatus(`Item ${index + 1} removed.`);
    return;
  }
  if (data.accent) { update({ accent: data.accent }, { form: true, focus: `[data-accent="${data.accent}"]` }); return; }
  if (data.language) {
    if (data.language === 'ar') ui.progress.add('arabic');
    state = switchLanguage(state, data.language);
    refresh({ form: true, focus: `[data-language="${data.language}"]` });
    return;
  }
  if (data.zoom) {
    const index = Math.min(zoomSteps.length - 1, Math.max(0, zoomSteps.indexOf(ui.zoom) + Number(data.zoom)));
    ui.zoom = zoomSteps[index];
    refresh({ focus: `[data-zoom="${data.zoom}"]:not([disabled])` });
    return;
  }
  if ('reset' in data) {
    state = defaultState(state.language);
    ui.progress = new Set();
    refresh({ form: true });
    setStatus('The example is back to its default data.');
    return;
  }
  if ('share' in data) { await share(); return; }
  if (data.detailTab) { selectTab(data.detailTab); return; }
  if (data.codeLanguage) { ui.code = data.codeLanguage; selectTab('Code'); $(`[data-code-language="${ui.code}"]`)?.focus(); return; }
  if ('copyCode' in data) {
    setStatus(await copyText(codeSamples(invoiceInput(state))[ui.code]) ? 'Code copied.' : 'Copying is blocked by the browser; select the code instead.');
    return;
  }
  if ('downloadData' in data) { downloadData(); return; }
  if (data.view) {
    ui.view = data.view;
    $('.tw-layout').dataset.viewActive = ui.view;
    document.querySelectorAll('[data-view]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === ui.view)));
  }
}

function onKeydown(event) {
  const tab = event.target.closest('[data-detail-tab]');
  if (!tab) return;
  const index = detailTabs.indexOf(tab.dataset.detailTab);
  const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: detailTabs.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  selectTab(detailTabs[(next + detailTabs.length) % detailTabs.length], true);
}

let controller = null;

export function bindInvoiceWorkspace() {
  controller?.abort();
  controller = new AbortController();
  const root = $('.pvad-site-main');
  const options = { signal: controller.signal };
  root.addEventListener('input', onInput, options);
  root.addEventListener('change', onChange, options);
  root.addEventListener('click', onClick, options);
  root.addEventListener('keydown', onKeydown, options);
  root.addEventListener('submit', (event) => event.preventDefault(), options);
  const { signal } = controller;
  loadManifest().then((value) => {
    manifest = value;
    if (manifest && ui.tab === 'Limits' && !signal.aborted) $('[data-tw-panel]').innerHTML = renderDetailPanel('Limits');
  });
}

export function unbindInvoiceWorkspace() {
  controller?.abort();
  controller = null;
}
