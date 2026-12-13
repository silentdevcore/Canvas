// Report demo "Build a multi-page report" (checklists/Try-PVADE-Redesign.md, step 5; concept: choose dataset and
// size, get a PDF with repeated table headers, page numbers and breaks). Every combination is a real sample PDF.
import report from '../../../../tools/demo-samples/input/report.json' with { type: 'json' };
import { renderTrialCallout } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import { icon } from '../../../shared/siteChrome.js';
import {
  bindDetails, bindViews, codeBlock, loadManifest, missingExcerpt, renderDetails, renderHead, renderProgressList, renderViews,
} from './common.js';
import { codePackage, escapeHtml as e, samplePath } from './invoiceModel.js';
import { mountPdfStage, renderPdfStage } from './pdfStage.js';

export const reportRoute = 'try/report';
export const datasets = {
  orders: { text: 'One long table: every order with region and product.', checks: ['The table header repeats on page 2', '“(continued)” marks the break', 'Page numbers: “Page x of y”'] },
  grouped: { text: 'Master-detail: one table per region with a subtotal.', checks: ['Each region starts with its own heading', 'A subtotal follows each region', 'Headers repeat when a region spans pages'] },
  chart: { text: 'A bar chart of revenue by region, then the order list.', checks: ['Bar lengths follow the totals beside them', 'The order list starts on page 2', 'Page numbers count the chart page too'] },
};
const scopeText = (scope) => `${report.scopes[scope]} orders`;
const tabs = ['Guide', 'Code', 'Data', 'Limits'];
const steps = [['dataset', 'Choose another dataset'], ['long', 'Switch to the long version'], ['search', 'Search for an order number, e.g. SO-10250'], ['download', 'Download the PDF or the code package']];

let state = { dataset: 'orders', scope: 'short' };
let ui = { tab: 'Guide', progress: new Set() };
let stage = null;
let controller = null;
let manifest; // undefined while loading, null when manifest.json could not be read

export const reportFile = ({ dataset, scope }) => `report.${dataset}.${scope}.pdf`;

export function loadReportState(hash) {
  const params = new URLSearchParams(hash.split('?')[1] ?? '');
  state = {
    dataset: report.datasets[params.get('d')] ? params.get('d') : 'orders',
    scope: report.scopes[params.get('s')] ? params.get('s') : 'short',
  };
  ui = { ...ui, progress: new Set() };
}

export const getReportState = () => state;

function renderChoices() {
  return `
    <form class="tw-form" aria-label="Report options" data-report-form>
      <fieldset class="tw-card tw-choices">
        <legend><h2>Dataset</h2></legend>
        ${Object.entries(report.datasets).map(([key, label]) => `
          <label class="tw-choice"><input type="radio" name="dataset" value="${key}"${state.dataset === key ? ' checked' : ''}>
            <span><b>${e(label)}</b><br>${e(datasets[key].text)}</span></label>`).join('')}
      </fieldset>
      <fieldset class="tw-card tw-choices">
        <legend><h2>Size</h2></legend>
        ${Object.keys(report.scopes).map((scope) => `
          <label class="tw-choice"><input type="radio" name="scope" value="${scope}"${state.scope === scope ? ' checked' : ''}>
            <span><b>${scope === 'short' ? 'Short' : 'Long'}</b><br>${scopeText(scope)}</span></label>`).join('')}
      </fieldset>
      <section class="tw-card" aria-labelledby="tw-check-title">
        <h2 id="tw-check-title">What to check</h2>
        <ul class="tw-checklist" data-report-checks>${datasets[state.dataset].checks.map((check) => `<li>${icon('check', 14)} ${e(check)}</li>`).join('')}</ul>
      </section>
    </form>`;
}

function renderResult() {
  const file = reportFile(state);
  return `
    ${renderPdfStage({ label: `${report.datasets[state.dataset]}, ${scopeText(state.scope)}`, file, href: `${samplePath}${file}` })}
    <div class="tw-sample">
      <div class="tw-sample__text">
        <span class="tw-muted">Made with PVADE when this site was built, from <code>input/report.json</code> in the code package (fixed seed, fictitious data).</span>
      </div>
      <a class="co-button co-button--primary co-button--small" href="${samplePath}${file}" download data-progress="download">${icon('download', 16)} Download PDF</a>
      <a class="co-button co-button--outline co-button--small" href="${codePackage}" download data-progress="download">${icon('package', 16)} Code package</a>
    </div>`;
}

function renderPanel(tab) {
  if (tab === 'Guide') {
    return `
      <ol class="tw-guide">
        <li>Choose a dataset and a size; the viewer opens the matching PDF.</li>
        <li>Page through it and check the points under “What to check”.</li>
        <li>Download the <a href="${codePackage}" download data-progress="download">code package</a> and run <code>dotnet run -- input output</code>; it writes all ${Object.keys(report.datasets).length * Object.keys(report.scopes).length} report files.</li>
        <li>Change <code>input/report.json</code> (regions, products, sizes) and run it again.</li>
      </ol>
      <a class="tw-doc-link" href="${siteLinks.documentation}#code-path">${icon('book', 15)} Guide: generate PDFs from code</a>`;
  }
  if (tab === 'Code') {
    const excerpt = manifest?.excerpts?.report;
    return excerpt
      ? `<p class="tw-muted">The method in Program.cs that produced this PDF (public PVAD.Pdf API).</p>${codeBlock(excerpt)}`
      : missingExcerpt(manifest);
  }
  if (tab === 'Data') {
    return `<p class="tw-muted">The input behind every report: <code>input/report.json</code>. Orders are generated from the seed, so each run gives the same PDF.</p>
      ${codeBlock(JSON.stringify(report, null, 2))}`;
  }
  const sample = manifest?.samples?.find((item) => item.file === reportFile(state));
  return `
    <ul class="tw-limits">
      <li>Each dataset and size is a <b>sample file</b> rendered when this site was built; nothing is generated live.</li>
      <li>The chart is drawn with page drawing calls (rectangles and text). PVAD.Pdf has no chart element.</li>
      <li>Viewer, search and zoom on this page use pdf.js in your browser, as in the PVADE Designer.</li>
      ${sample ? `<li>Check the file: SHA-256 <code class="tw-hash">${e(sample.sha256)}</code>, ${sample.pages} pages, PVADE ${e(manifest.engine.version)}.</li>` : ''}
    </ul>`;
}

export function renderReportWorkspace() {
  return `
    ${renderHead({ title: 'Build a multi-page report', crumb: 'Multi-page report',
      lede: 'Pick a dataset and a size, then page through the PDF. Expected result: tables that continue across pages with repeated headers and page numbers.' })}
    <section class="tw-section">
      <div class="co-container">
        ${renderViews('result')}
        <div class="tw-layout" data-view-active="result">
          <div class="tw-pane tw-pane--input" data-report-choices>${renderChoices()}</div>
          <section class="tw-pane tw-pane--result" aria-label="Result" data-report-result>${renderResult()}</section>
          <aside class="tw-pane tw-pane--guide" aria-label="Guide and code">
            <section class="tw-card" aria-labelledby="tw-progress-title">
              <h2 id="tw-progress-title">Try this</h2>
              <ol class="tw-progress" data-tw-progress>${renderProgressList(steps, ui.progress)}</ol>
            </section>
            ${renderDetails(tabs, ui.tab, renderPanel(ui.tab))}
          </aside>
        </div>
      </div>
    </section>
    ${renderTrialCallout()}`;
}

function progress(key) {
  ui.progress.add(key);
  document.querySelector('[data-tw-progress]').innerHTML = renderProgressList(steps, ui.progress);
}

let generation = 0;

async function openStage() {
  // A newer choice wins: an older viewer that finishes loading later is discarded.
  const mine = ++generation;
  controller?.destroy();
  controller = null;
  const result = document.querySelector('[data-report-result]');
  result.innerHTML = renderResult();
  const opened = await mountPdfStage(result, `${samplePath}${reportFile(state)}`, {
    onChange: (change) => { if (change.type === 'found') progress('search'); },
  });
  if (mine === generation && stage) controller = opened;
  else opened.destroy();
}

export function bindReportWorkspace() {
  stage?.abort();
  stage = new AbortController();
  const { signal } = stage;
  const root = document.querySelector('.pvad-site-main');
  bindViews(root, signal);
  const details = bindDetails(root, tabs, { get: () => ui.tab, set: (tab) => { ui.tab = tab; }, render: renderPanel }, signal);
  root.addEventListener('change', (event) => {
    const { name, value } = event.target;
    if (name !== 'dataset' && name !== 'scope') return;
    state = { ...state, [name]: value };
    if (name === 'dataset') progress('dataset');
    if (name === 'scope' && value === 'long') progress('long');
    // The choice is part of the address, so the link opens the same report.
    window.history.replaceState(null, '', `#${reportRoute}?d=${state.dataset}&s=${state.scope}`);
    document.querySelector('[data-report-checks]').innerHTML = datasets[state.dataset].checks.map((check) => `<li>${icon('check', 14)} ${e(check)}</li>`).join('');
    details.refresh();
    openStage();
  }, { signal });
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-progress]')) progress('download');
  }, { signal });
  loadManifest().then((value) => { manifest = value; if (!signal.aborted) details.refresh(); });
  openStage();
}

export function unbindReportWorkspace() {
  generation += 1;
  stage?.abort();
  stage = null;
  controller?.destroy();
  controller = null;
}
