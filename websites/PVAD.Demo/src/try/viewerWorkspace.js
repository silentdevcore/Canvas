// Viewer demo "Review a PDF and fill in a form" (checklists/Try-PVADE-Redesign.md, step 5; concept: open a supplied
// PDF, search, zoom and change form fields; save only as far as technically supported). Runs fully in the browser.
import form from '../../../../tools/demo-samples/input/form.json' with { type: 'json' };
import { icon, renderTrialCallout } from '../../../shared/siteChrome.js';
import {
  bindDetails, bindViews, codeBlock, downloadBytes, loadManifest, missingExcerpt, renderDetails, renderHead,
  renderProgressList, renderViews, setStatus,
} from './common.js';
import { codePackage, escapeHtml as e, samplePath } from './invoiceModel.js';
import { mountPdfStage, renderPdfStage } from './pdfStage.js';

export const viewerRoute = 'try/viewer';
export const viewerFiles = {
  form: { file: 'form.pdf', title: 'Equipment request form', text: 'Fillable text fields and check boxes.', search: 'request' },
  report: { file: 'report.orders.long.pdf', title: 'Quarterly sales report', text: 'Many pages; search for an order number.', search: 'SO-10250' },
  invoice: { file: 'invoice.de.pdf', title: 'Invoice (German)', text: 'One page; search for “Rechnung”.', search: 'Rechnung' },
};
const tabs = ['Guide', 'Code', 'Data', 'Limits'];
const steps = [['fill', 'Type your name into “Your name”'], ['check', 'Tick “Urgent”'], ['search', 'Search for a word'], ['save', 'Download the filled-in PDF']];

let state = { file: 'form' };
let ui = { tab: 'Guide', progress: new Set(), fields: [] };
let stage = null;
let controller = null;
let manifest; // undefined while loading, null when manifest.json could not be read
let generation = 0;

export function loadViewerState(hash) {
  const requested = new URLSearchParams(hash.split('?')[1] ?? '').get('f');
  state = { file: viewerFiles[requested] ? requested : 'form' };
  ui = { ...ui, progress: new Set(), fields: [] };
}

export const getViewerState = () => state;

function renderFiles() {
  return `
    <form class="tw-form" aria-label="File" data-viewer-form>
      <fieldset class="tw-card tw-choices">
        <legend><h2>File</h2></legend>
        ${Object.entries(viewerFiles).map(([key, item]) => `
          <label class="tw-choice"><input type="radio" name="file" value="${key}"${state.file === key ? ' checked' : ''}>
            <span><b>${e(item.title)}</b><br>${e(item.text)}</span></label>`).join('')}
      </fieldset>
      <section class="tw-card" aria-labelledby="tw-fields-title" data-viewer-fields>${renderFields()}</section>
    </form>`;
}

function renderFields() {
  if (state.file !== 'form') {
    return `<h2 id="tw-fields-title">Form data</h2><p class="tw-muted">This file has no form fields. Choose the equipment request form to fill one in.</p>`;
  }
  const rows = ui.fields.length
    ? `<dl class="tw-fields">${ui.fields.map((field) => `<div><dt>${e(field.name)}</dt><dd>${field.type === 'checkbox' ? (field.value ? 'Ticked' : 'Not ticked') : e(field.value) || '<span class="tw-muted">empty</span>'}</dd></div>`).join('')}</dl>`
    : '<p class="tw-muted" role="status">Reading the form fields…</p>';
  return `
    <h2 id="tw-fields-title">Form data</h2>
    <p class="tw-muted">Read from the PDF as you type. Nothing is sent anywhere.</p>
    ${rows}
    <div class="tw-actions">
      <button type="button" class="co-button co-button--primary co-button--small" data-save-filled disabled>${icon('download', 16)} Download filled PDF</button>
      <button type="button" class="co-button co-button--outline co-button--small" data-reset-fields disabled>${icon('rotate', 16)} Reset fields</button>
    </div>`;
}

function renderResult() {
  const { file, title } = viewerFiles[state.file];
  return `
    ${renderPdfStage({ label: title, file, href: `${samplePath}${file}` })}
    <div class="tw-sample">
      <div class="tw-sample__text"><span class="tw-muted">Made with PVADE when this site was built. Viewing, search and form filling run in your browser.</span></div>
      <a class="co-button co-button--outline co-button--small" href="${samplePath}${file}" download>${icon('download', 16)} Original PDF</a>
      <a class="co-button co-button--outline co-button--small" href="${codePackage}" download>${icon('package', 16)} Code package</a>
    </div>`;
}

const viewerCode = `// The calls this page uses to show the sample PDF (pdf.js, as in the PVADE Designer).
import * as pdfjs from 'pdfjs-dist';
import { EventBus, PDFFindController, PDFLinkService, PDFViewer } from 'pdfjs-dist/web/pdf_viewer.mjs';

const eventBus = new EventBus();
const linkService = new PDFLinkService({ eventBus });
const findController = new PDFFindController({ eventBus, linkService });
const viewer = new PDFViewer({ container, eventBus, linkService, findController,
  annotationMode: pdfjs.AnnotationMode.ENABLE_FORMS });
linkService.setViewer(viewer);

const pdf = await pdfjs.getDocument({ url: '/examples/try/form.pdf' }).promise;
viewer.setDocument(pdf);
linkService.setDocument(pdf);

// Form values typed into the viewer, and the filled-in file:
const fields = await pdf.getFieldObjects();
const filled = await pdf.saveDocument();`;

function renderPanel(tab) {
  if (tab === 'Guide') {
    return `
      <ol class="tw-guide">
        <li>Choose a file; the viewer opens the sample PDF.</li>
        <li>Fill in the form: the values appear under “Form data”.</li>
        <li>Search with the field above the page; matches are highlighted.</li>
        <li>“Download filled PDF” saves the file with your values, made in your browser.</li>
      </ol>`;
  }
  if (tab === 'Code') {
    const excerpt = manifest?.excerpts?.form;
    return `<p class="tw-muted">Viewer: the pdf.js calls of this page.</p>${codeBlock(viewerCode)}
      <p class="tw-muted">Form: the method in Program.cs that created <code>form.pdf</code> with PVAD.Pdf.</p>
      ${excerpt ? codeBlock(excerpt) : missingExcerpt(manifest)}`;
  }
  if (tab === 'Data') {
    return `<p class="tw-muted">The input behind <code>form.pdf</code>: <code>input/form.json</code> in the code package.</p>${codeBlock(JSON.stringify(form, null, 2))}`;
  }
  const sample = manifest?.samples?.find((item) => item.file === viewerFiles[state.file].file);
  return `
    <ul class="tw-limits">
      <li>The viewer is pdf.js running in your browser, the library the PVADE Designer uses. Files are not uploaded.</li>
      <li>“Download filled PDF” is saved by pdf.js. The original sample file is unchanged.</li>
      <li>Search finds page text. Values typed into form fields are listed under “Form data” instead.</li>
      <li>In the Arabic invoice, search does not find Arabic words yet: the text is stored in display order.</li>
      ${sample ? `<li>Check the file: SHA-256 <code class="tw-hash">${e(sample.sha256)}</code>, ${sample.pages} ${sample.pages === 1 ? 'page' : 'pages'}, PVADE ${e(manifest.engine.version)}.</li>` : ''}
    </ul>`;
}

export function renderViewerWorkspace() {
  return `
    ${renderHead({ title: 'Review a PDF and fill in a form', crumb: 'PDF viewer',
      lede: 'Open a sample PDF, search and zoom, and fill in the form fields. Expected result: a PDF with your values, saved in your browser.' })}
    <section class="tw-section">
      <div class="co-container">
        ${renderViews('result')}
        <div class="tw-layout" data-view-active="result">
          <div class="tw-pane tw-pane--input" data-viewer-files>${renderFiles()}</div>
          <section class="tw-pane tw-pane--result" aria-label="Result" data-viewer-result>${renderResult()}</section>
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

async function refreshFields() {
  if (state.file !== 'form' || !controller?.fieldValues) return;
  ui.fields = await controller.fieldValues();
  if (ui.fields.find((field) => field.name === 'requester')?.value) progress('fill');
  if (ui.fields.find((field) => field.name === 'urgent')?.value) progress('check');
  const host = document.querySelector('[data-viewer-fields]');
  if (!host) return;
  host.innerHTML = renderFields();
  host.querySelectorAll('[disabled]').forEach((element) => { element.disabled = false; });
}

async function openStage() {
  const mine = ++generation;
  controller?.destroy();
  controller = null;
  ui.fields = [];
  document.querySelector('[data-viewer-fields]').innerHTML = renderFields();
  const result = document.querySelector('[data-viewer-result]');
  result.innerHTML = renderResult();
  const opened = await mountPdfStage(result, `${samplePath}${viewerFiles[state.file].file}`, {
    forms: true,
    onChange: (change) => {
      if (change.type === 'found') progress('search');
      if (change.type === 'ready' || change.type === 'fields') refreshFields();
    },
  });
  if (mine === generation && stage) controller = opened;
  else opened.destroy();
  refreshFields();
}

export function bindViewerWorkspace() {
  stage?.abort();
  stage = new AbortController();
  const { signal } = stage;
  const root = document.querySelector('.pvad-site-main');
  bindViews(root, signal);
  const details = bindDetails(root, tabs, { get: () => ui.tab, set: (tab) => { ui.tab = tab; }, render: renderPanel }, signal);
  root.addEventListener('change', (event) => {
    if (event.target.name !== 'file') return;
    state = { file: event.target.value };
    window.history.replaceState(null, '', `#${viewerRoute}?f=${state.file}`);
    details.refresh();
    openStage();
  }, { signal });
  root.addEventListener('click', async (event) => {
    if (event.target.closest('[data-save-filled]') && controller?.save) {
      downloadBytes(await controller.save(), 'equipment-request-filled.pdf', 'application/pdf');
      progress('save');
      setStatus('Filled PDF saved by your browser.');
    }
    if (event.target.closest('[data-reset-fields]')) {
      openStage();
      setStatus('Form fields reset to the values in the sample file.');
    }
  }, { signal });
  loadManifest().then((value) => { manifest = value; if (!signal.aborted) details.refresh(); });
  openStage();
}

export function unbindViewerWorkspace() {
  generation += 1;
  stage?.abort();
  stage = null;
  controller?.destroy();
  controller = null;
}
