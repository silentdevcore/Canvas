// PDF stage for the report and viewer demos (checklists/Try-PVADE-Redesign.md, step 5): pdf.js, loaded only when a
// demo needs it (E2). Page navigation, zoom, text search and form fields are pdf.js features; the files are the
// sample PDFs that tools/demo-samples rendered with PVAD.Pdf.
import { icon } from '../../../shared/siteChrome.js';
import { escapeHtml as e } from './invoiceModel.js';

// The worker of the same pdfjs-dist install (see vite.config.js); Vite copies it into the build.
const workerUrl = new URL('../../../../pvad-designer/node_modules/pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
let libraries = null;

async function loadLibraries() {
  libraries ??= (async () => {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    // pdf_viewer.mjs reads the core library from this global.
    globalThis.pdfjsLib = pdfjs;
    const viewer = await import('pdfjs-dist/web/pdf_viewer.mjs');
    await import('pdfjs-dist/web/pdf_viewer.css');
    return { pdfjs, viewer };
  })();
  try {
    return await libraries;
  } catch (error) {
    libraries = null;
    throw error;
  }
}

export function renderPdfStage({ label, file, href }) {
  return `
    <div class="tw-toolbar tw-pdf-toolbar" data-pdf-toolbar>
      <span class="tw-badge tw-badge--sample">Sample file</span><b class="tw-pdf-file">${e(file)}</b>
      <span class="tw-toolbar__zoom">
        <button type="button" class="tw-icon-button" data-pdf-page="-1" aria-label="Previous page" disabled>${icon('arrowLeft', 16)}</button>
        <label class="tw-pdf-page"><span class="dm-visually-hidden">Page</span><input data-pdf-page-input inputmode="numeric" value="1" aria-describedby="tw-pdf-pages" disabled></label>
        <span class="tw-muted" id="tw-pdf-pages" data-pdf-pages>of –</span>
        <button type="button" class="tw-icon-button" data-pdf-page="1" aria-label="Next page" disabled>${icon('arrow', 16)}</button>
        <button type="button" class="tw-icon-button" data-pdf-zoom="-1" aria-label="Zoom out" disabled>${icon('zoomOut', 16)}</button>
        <span class="tw-zoom" data-pdf-scale aria-live="polite">–</span>
        <button type="button" class="tw-icon-button" data-pdf-zoom="1" aria-label="Zoom in" disabled>${icon('zoomIn', 16)}</button>
      </span>
      <form class="tw-pdf-search" role="search" data-pdf-search>
        <label class="dm-visually-hidden" for="tw-pdf-query">Search in the PDF</label>
        ${icon('search', 15)}<input id="tw-pdf-query" type="search" placeholder="Search in the PDF" data-pdf-query disabled>
        <button type="button" class="tw-icon-button tw-flip" data-pdf-find="previous" aria-label="Previous match" disabled>${icon('chevron', 15)}</button>
        <button type="submit" class="tw-icon-button" data-pdf-find="next" aria-label="Next match" disabled>${icon('chevron', 15)}</button>
        <span class="tw-muted" data-pdf-matches role="status"></span>
      </form>
    </div>
    <div class="tw-pdf" data-pdf-host>
      <div class="tw-pdf__scroll" tabindex="0" role="region" aria-label="${e(label)}" data-pdf-scroll><div class="pdfViewer"></div></div>
      <p class="tw-pdf__state" data-pdf-state role="status">Loading the PDF viewer…</p>
    </div>
    <p class="tw-pdf__fallback" data-pdf-fallback hidden>The viewer could not be loaded. <a href="${href}" download>Download the PDF</a> and open it in any PDF reader.</p>`;
}

/**
 * Opens a PDF in the stage rendered by renderPdfStage. Returns a controller; call destroy() before re-rendering.
 * @param {HTMLElement} root element that contains the stage
 */
export async function mountPdfStage(root, url, { forms = false, onChange = () => {} } = {}) {
  const $ = (selector) => root.querySelector(selector);
  const controller = { document: null, destroyed: false, abort: new AbortController() };
  const { signal } = controller.abort;
  controller.destroy = () => {
    controller.destroyed = true;
    controller.abort.abort();
    controller.viewer?.setDocument?.(null);
    controller.document?.destroy();
  };
  let pdfjs;
  let viewerModule;
  try {
    ({ pdfjs, viewer: viewerModule } = await loadLibraries());
  } catch (error) {
    console.error('PDF viewer could not be loaded.', error);
    $('[data-pdf-state]').textContent = '';
    $('[data-pdf-fallback]').hidden = false;
    return controller;
  }
  if (controller.destroyed) return controller;
  const eventBus = new viewerModule.EventBus();
  const linkService = new viewerModule.PDFLinkService({ eventBus });
  const findController = new viewerModule.PDFFindController({ eventBus, linkService });
  const container = $('[data-pdf-scroll]');
  const viewer = new viewerModule.PDFViewer({
    container, viewer: container.firstElementChild, eventBus, linkService, findController,
    annotationMode: forms ? pdfjs.AnnotationMode.ENABLE_FORMS : pdfjs.AnnotationMode.ENABLE,
    removePageBorders: false,
  });
  linkService.setViewer(viewer);
  controller.viewer = viewer;

  let document;
  try {
    document = await pdfjs.getDocument({ url, isEvalSupported: false }).promise;
  } catch (error) {
    console.error('PDF could not be opened.', error);
    if (controller.destroyed) return controller;
    $('[data-pdf-state]').textContent = '';
    $('[data-pdf-fallback]').hidden = false;
    return controller;
  }
  if (controller.destroyed) { document.destroy(); return controller; }
  controller.document = document;
  viewer.setDocument(document);
  linkService.setDocument(document);

  const pageInput = $('[data-pdf-page-input]');
  const update = () => {
    const page = viewer.currentPageNumber;
    pageInput.value = String(page);
    $('[data-pdf-pages]').textContent = `of ${document.numPages}`;
    $('[data-pdf-page="-1"]').disabled = page <= 1;
    $('[data-pdf-page="1"]').disabled = page >= document.numPages;
    $('[data-pdf-scale]').textContent = `${Math.round(viewer.currentScale * 100)}%`;
    $('[data-pdf-zoom="-1"]').disabled = viewer.currentScale <= 0.5;
    $('[data-pdf-zoom="1"]').disabled = viewer.currentScale >= 3;
  };
  eventBus.on('pagesinit', () => {
    viewer.currentScaleValue = 'page-width';
    $('[data-pdf-state]').textContent = '';
    root.querySelectorAll('[data-pdf-toolbar] [disabled]').forEach((element) => { element.disabled = false; });
    update();
    onChange({ type: 'ready', pages: document.numPages });
  });
  // pdf.js puts a field's accessible name (/TU) only on the wrapping section as title; give it to the control itself.
  eventBus.on('annotationlayerrendered', ({ source }) => {
    source?.div?.querySelectorAll('.annotationLayer section[title]').forEach((section) => {
      section.querySelectorAll('input, select, textarea').forEach((control) => {
        if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', section.title);
      });
    });
  });
  eventBus.on('pagechanging', update);
  eventBus.on('scalechanging', update);
  eventBus.on('updatefindcontrolstate', ({ state, matchesCount }) => {
    const total = matchesCount?.total ?? 0;
    // FindState.NOT_FOUND === 1
    $('[data-pdf-matches]').textContent = state === 1 || !total ? 'No match' : `${matchesCount.current} of ${total}`;
    if (total) onChange({ type: 'found', total });
  });
  eventBus.on('updatefindmatchescount', ({ matchesCount }) => {
    if (matchesCount?.total) $('[data-pdf-matches]').textContent = `${matchesCount.current} of ${matchesCount.total}`;
  });

  const find = (previous = false, again = true) => {
    const query = $('[data-pdf-query]').value.trim();
    if (!query) { $('[data-pdf-matches]').textContent = ''; return; }
    eventBus.dispatch('find', { source: controller, type: again ? 'again' : '', query, caseSensitive: false,
      entireWord: false, highlightAll: true, findPrevious: previous, matchDiacritics: false });
  };
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.pdfPage) viewer.currentPageNumber = Math.min(document.numPages, Math.max(1, viewer.currentPageNumber + Number(button.dataset.pdfPage)));
    if (button.dataset.pdfZoom) {
      const next = Number(button.dataset.pdfZoom) > 0 ? viewer.currentScale * 1.25 : viewer.currentScale / 1.25;
      viewer.currentScale = Math.min(3, Math.max(0.5, next));
    }
    if (button.dataset.pdfFind === 'previous') find(true);
  }, { signal });
  $('[data-pdf-search]').addEventListener('submit', (event) => { event.preventDefault(); find(false); }, { signal });
  $('[data-pdf-query]').addEventListener('input', () => find(false, false), { signal });
  pageInput.addEventListener('change', () => {
    const page = Number(pageInput.value);
    if (Number.isInteger(page) && page >= 1 && page <= document.numPages) viewer.currentPageNumber = page;
    else update();
  }, { signal });
  if (forms) {
    const changed = () => onChange({ type: 'fields' });
    container.addEventListener('input', changed, { signal });
    container.addEventListener('change', changed, { signal });
  }

  controller.fieldValues = async () => {
    const fields = (await document.getFieldObjects()) ?? {};
    return Object.entries(fields).map(([name, [field]]) => {
      const stored = document.annotationStorage.getRawValue(field.id)?.value;
      const value = stored ?? field.value;
      return { name, type: field.type, value: field.type === 'checkbox' ? value !== 'Off' && value !== false && value !== undefined && value !== '' : value ?? '' };
    });
  };
  controller.save = () => document.saveDocument();
  return controller;
}
