import { areas, publicDemos, siteLinks } from './demoData.js';
import { getActiveDemo, getBookingState } from './state.js';
import {
  icon, renderCrumbs, renderSiteFooter, renderSiteHeader, renderTrialCallout,
} from '../../shared/siteChrome.js';

// Demo gallery (checklists/Docs-Demo-Redesign.md, step 2): shared header and footer (M), only public demos (L).
const areaIcons = {
  'PDF documents': 'file', Spreadsheets: 'grid', 'PDF Viewer': 'eye', Designer: 'layout', Migration: 'repeat', Import: 'upload',
};

const fileName = (path) => path.split('/').pop();
const docsHref = (demo) => `${siteLinks.documentation}${demo.docs}`;
const fileLink = (path) => `<a href="${path}" target="_blank" rel="noreferrer">${fileName(path)}</a>`;

function renderStatus(status) {
  return `<span class="dm-status dm-status--${status.toLowerCase()}">${status}</span>`;
}

function renderFilters() {
  return ['All', ...areas]
    .map((area, index) => `<button class="dm-filter" type="button" data-area="${area}" aria-pressed="${index === 0}">${area}</button>`)
    .join('');
}

export function renderReceiptPreview(preview) {
  return `
    <div class="pvad-demo-preview pvad-demo-preview--receipt">
      <div class="pvad-receipt">
        <div class="pvad-receipt__head">
          <div>
            <strong>Booking Receipt</strong>
            <span>${preview.reference}</span>
          </div>
          <span>${preview.date}</span>
        </div>
        <div class="pvad-receipt__customer">${preview.customer}</div>
        <table>
          <thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
          <tbody>
            ${preview.items
              .map((item) => `<tr><td>${item.label}</td><td>${item.quantity}</td><td>${item.amount}</td></tr>`)
              .join('')}
          </tbody>
          <tfoot><tr><td colspan="2">Total</td><td>${preview.total}</td></tr></tfoot>
        </table>
      </div>
    </div>
  `;
}

function renderBookingInputs(preview) {
  return `
    <form class="pvad-demo-form" data-booking-form>
      <label>
        <span>Customer</span>
        <input name="customer" value="${preview.customer}" autocomplete="off">
      </label>
      <div class="pvad-demo-form__row">
        <label>
          <span>Reference</span>
          <input name="reference" value="${preview.reference}" autocomplete="off">
        </label>
        <label>
          <span>Date</span>
          <input name="date" type="date" value="${preview.date}">
        </label>
      </div>
      <label>
        <span>First item</span>
        <input name="item0Label" value="${preview.items[0].label}" autocomplete="off">
      </label>
      <div class="pvad-demo-form__row">
        <label>
          <span>Quantity</span>
          <input name="item0Quantity" type="number" min="1" value="${preview.items[0].quantity}">
        </label>
        <label>
          <span>Amount</span>
          <input name="item0Amount" inputmode="decimal" value="${preview.items[0].amount}">
        </label>
      </div>
    </form>
  `;
}

function renderChartPreview(preview) {
  const maxValue = Math.max(...preview.series.map((item) => item.value));

  return `
    <div class="pvad-demo-preview">
      <div class="pvad-chart-preview">
        ${preview.series
          .map(
            (item) => `
              <div class="pvad-chart-preview__bar" style="--bar-height: ${(item.value / maxValue) * 100}%">
                <span>${item.value}</span>
                <i></i>
                <b>${item.label}</b>
              </div>
            `,
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderTablePreview(preview) {
  return `
    <div class="pvad-demo-preview">
      <table class="pvad-table-preview">
        <thead><tr>${preview.columns.map((column) => `<th>${column}</th>`).join('')}</tr></thead>
        <tbody>
          ${preview.rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderListPreview(preview, label) {
  const items = preview.sections || preview.tools || preview.steps || [];

  return `
    <div class="pvad-demo-preview">
      <div class="pvad-list-preview">
        <strong>${label}</strong>
        <ol>
          ${items.map((item) => `<li>${item}</li>`).join('')}
        </ol>
        ${preview.note ? `<p>${preview.note}</p>` : ''}
      </div>
    </div>
  `;
}

function renderDemoPreview(demo) {
  if (demo.preview.type === 'receipt') return renderReceiptPreview(getBookingState());
  if (demo.preview.type === 'chart') return renderChartPreview(demo.preview);
  if (demo.preview.type === 'table') return renderTablePreview(demo.preview);
  if (demo.preview.type === 'sheet') return renderTablePreview({
    columns: demo.preview.cells[0] ?? [],
    rows: demo.preview.cells.slice(1),
  });
  if (demo.preview.type === 'report') return renderListPreview(demo.preview, 'Mapped sections');
  if (demo.preview.type === 'viewer') return renderListPreview(demo.preview, 'Viewer tools');
  if (demo.preview.type === 'migration') return renderListPreview(demo.preview, 'Migration flow');
  return renderListPreview(demo.preview, 'Importer flow');
}

export function renderDemoCode(demo) {
  const preview = demo.id === 'booking-receipt' ? getBookingState() : demo.preview;

  return `<p class="dm-data-note">Illustrative demo descriptor: the data behind this example, not integration code. For working code, use the source and documentation links.</p>
  <pre class="pvad-code"><code>${JSON.stringify(
    {
      id: demo.id,
      status: demo.status,
      source: demo.source,
      download: demo.download,
      preview,
    },
    null,
    2,
  )}</code></pre>`;
}

function renderDemoWorkbench(demo) {
  const isBookingDemo = demo.id === 'booking-receipt';
  const tabs = ['Preview', 'Input', 'Output', 'Data'];
  const panels = {
    preview: renderDemoPreview(demo),
    input: isBookingDemo ? renderBookingInputs(getBookingState()) : `<div class="pvad-demo-preview"><p>${demo.input}</p></div>`,
    output: `
      <div class="pvad-demo-output">
        <strong>${demo.output}</strong>
        <a class="co-button co-button--primary co-button--small" href="${demo.download}" target="_blank" rel="noreferrer">Download example</a>
      </div>`,
    data: renderDemoCode(demo),
  };
  return `
    <div class="pvad-demo-workbench">
      <div class="dm-tabs" role="tablist" aria-label="Demo detail views">
        ${tabs.map((tab, index) => `<button type="button" role="tab" id="dm-tab-${tab.toLowerCase()}" aria-controls="dm-panel-${tab.toLowerCase()}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-demo-tab="${tab.toLowerCase()}"${index === 0 ? ' class="is-active"' : ''}>${tab}</button>`).join('')}
      </div>
      ${tabs.map((tab, index) => `
      <div class="pvad-demo-tab-panel${index === 0 ? ' is-active' : ''}" role="tabpanel" id="dm-panel-${tab.toLowerCase()}" aria-labelledby="dm-tab-${tab.toLowerCase()}" data-demo-panel="${tab.toLowerCase()}">
        ${panels[tab.toLowerCase()]}
      </div>`).join('')}
    </div>
  `;
}

function renderDemoCard(demo, activeDemoId) {
  return `
    <article class="dm-card${demo.id === activeDemoId ? ' is-active' : ''}" data-area="${demo.area}" data-search="${`${demo.title} ${demo.area} ${demo.category} ${demo.tags.join(' ')}`.toLowerCase()}">
      <div class="dm-card__picture" aria-hidden="true">${icon(areaIcons[demo.area] ?? 'file', 44)}</div>
      <div class="dm-card__body">
        <div class="dm-card__meta">${renderStatus(demo.status)}<span>${demo.area}</span></div>
        <h3><a href="#demo/${demo.id}">${demo.title}</a></h3>
        <p>${demo.text}</p>
        <div class="dm-card__links">
          <a class="co-more" href="#demo/${demo.id}" aria-label="Open demo: ${demo.title}">Open demo ${icon('arrow', 14)}</a>
          <a href="${docsHref(demo)}" aria-label="Documentation: ${demo.title}">Docs</a>
          <a href="${demo.source}" target="_blank" rel="noreferrer" aria-label="Source: ${demo.title}">Source</a>
        </div>
      </div>
    </article>`;
}

export function renderDemoDetail(demo) {
  return `
    <div class="co-container">
      <p class="co-kicker">Selected demo</p>
      <h2 id="dm-detail-title" tabindex="-1">${demo.title}</h2>
      <div class="dm-detail">
        <div class="dm-detail__facts">
          <div class="dm-card__meta">${renderStatus(demo.status)}<span>${demo.area}</span></div>
          <p class="co-lede">${demo.text}</p>
          <dl class="dm-facts">
            <div><dt>Input</dt><dd>${demo.input}</dd></div>
            <div><dt>Output</dt><dd>${demo.output}</dd></div>
            <div><dt>Files</dt><dd>${[demo.inputFile, demo.outputFile, demo.source].filter(Boolean).map(fileLink).join(' · ')}</dd></div>
          </dl>
          <div class="co-actions">
            <a class="co-button co-button--primary co-button--small" href="${docsHref(demo)}">Read the guide</a>
            <a class="co-button co-button--outline co-button--small" href="${demo.download}" target="_blank" rel="noreferrer">Download example</a>
          </div>
        </div>
        <div class="dm-detail__work">
          ${renderDemoWorkbench(demo)}
        </div>
      </div>
    </div>
  `;
}

export function renderMain() {
  const activeDemo = getActiveDemo();
  const previews = publicDemos.filter((demo) => demo.status === 'Preview').length;
  return `
      <section class="co-page-head">
        <div class="co-container">
          ${renderCrumbs([['Home', siteLinks.company], ['Demos']])}
          <h1>Explore document automation workflows in action.</h1>
          <p class="co-lede">Browse examples for PDF documents, spreadsheets, the PDF Viewer, the Designer and migration.
            Each demo links to its documentation and source.</p>
        </div>
      </section>

      <section class="dm-gallery-section" aria-labelledby="dm-gallery-title">
        <div class="co-container">
          <h2 class="dm-visually-hidden" id="dm-gallery-title">All demos</h2>
          <div class="dm-toolbar">
            <div class="dm-filters" role="group" aria-label="Filter by product">${renderFilters()}</div>
            <label class="dm-search">${icon('search', 16)}<span class="dm-visually-hidden">Search demos</span>
              <input type="search" placeholder="Search demos" data-demo-search></label>
          </div>
          ${previews ? `<p class="dm-legend">${renderStatus('Preview')} The flow is shown with sample data; it is not yet connected to the live runtime.</p>` : ''}
          <div class="dm-grid" data-demo-gallery data-active-demo="${activeDemo.id}">
            ${publicDemos.map((demo) => renderDemoCard(demo, activeDemo.id)).join('')}
          </div>
          <p class="dm-empty" data-demo-empty role="status" hidden>No demo matches this filter.</p>
        </div>
      </section>

      <section class="co-section co-section--soft" id="demo-detail" aria-labelledby="dm-detail-title">
        ${renderDemoDetail(activeDemo)}
      </section>

      ${renderTrialCallout()}
  `;
}

export function renderApp(root) {
  root.innerHTML = `
  <div class="pvad-site pvad-site--demo">
    <a class="co-skip-link" href="#co-main">Skip to content</a>
    ${renderSiteHeader({ active: 'demo' })}
    <main class="pvad-site-main" id="co-main" tabindex="-1">
      ${renderMain()}
    </main>
    ${renderSiteFooter()}
  </div>
`;
}
