// PDF stage for the report and viewer demos (checklists/Try-PVADE-Redesign.md, step 5): pdf.js, loaded only when a
// demo needs it (E2). Page navigation, zoom, text search and form fields are pdf.js features; the files are the
// sample PDFs that tools/demo-samples rendered with PVAD.Pdf.
import { icon } from '../../../shared/siteChrome.js';
import { escapeHtml as e } from './invoiceModel.js';

// The worker of the same pdfjs-dist install (see vite.config.js); Vite copies it into the build.
const workerUrl = new URL('../../../../pvad-designer/node_modules/pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
let libraries = null;

// Loads pdf.js once: core and stylesheet in parallel, then the viewer (it reads the core from a global). One worker
// is started as soon as the core is there and shared by every document, so switching files does not start a new one.
function loadLibraries() {
  libraries ??= (async () => {
    const [pdfjs] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/web/pdf_viewer.css')]);
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const worker = new pdfjs.PDFWorker();
    globalThis.pdfjsLib = pdfjs;
    const viewer = await import('pdfjs-dist/web/pdf_viewer.mjs');
    return { pdfjs, viewer, worker };
  })().catch((error) => {
    libraries = null;
    throw error;
  });
  return libraries;
}

/** Starts loading the PDF viewer before it is needed, e.g. when a pointer or focus reaches a link to a PDF demo. */
export function preloadPdfViewer() {
  loadLibraries().catch(() => {});
}

/**
 * Counts how often `query` occurs in the text pdf.js extracts from a PDF (case-insensitive, NFKC). Independent of
 * PVADE: the redaction demo uses it to show that removed text cannot be found any more.
 */
export async function countMatches(url, query) {
  const needle = query.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!needle) return 0;
  const { pdfjs, worker } = await loadLibraries();
  const data = await (await fetch(url)).arrayBuffer();
  const document = await pdfjs.getDocument({ data, worker, isEvalSupported: false }).promise;
  try {
    let count = 0;
    for (let number = 1; number <= document.numPages; number += 1) {
      const content = await (await document.getPage(number)).getTextContent();
      const text = content.items.map((item) => `${item.str}${item.hasEOL ? ' ' : ''}`).join('')
        .normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
      for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length)) count += 1;
    }
    return count;
  } finally {
    document.destroy();
  }
}

export function renderPdfStage({ label, file, href, badge = 'Sample file' }) {
  return `
    <div class="tw-toolbar tw-pdf-toolbar" data-pdf-toolbar>
      <span class="tw-badge tw-badge--sample">${e(badge)}</span><b class="tw-pdf-file">${e(file)}</b>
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
export async function mountPdfStage(root, url, { forms = false, onChange = () => {}, outlines = [] } = {}) {
  const $ = (selector) => root.querySelector(selector);
  const controller = { document: null, destroyed: false, abort: new AbortController() };
  const { signal } = controller.abort;
  controller.destroy = () => {
    controller.destroyed = true;
    controller.abort.abort();
    controller.viewer?.setDocument?.(null);
    controller.document?.destroy();
  };
  // The file downloads while pdf.js loads instead of after it.
  const bytes = fetch(url, { signal }).then((response) => {
    if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
    return response.arrayBuffer();
  });
  bytes.catch(() => {});
  let pdfjs;
  let viewerModule;
  let worker;
  try {
    ({ pdfjs, viewer: viewerModule, worker } = await loadLibraries());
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
    document = await pdfjs.getDocument({ data: await bytes, worker, isEvalSupported: false }).promise;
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
  // Fit the page to the width until the user zooms. A stage inside a hidden pane (phone: Input or Guide shown)
  // has no width yet, so fit again whenever the width changes instead of computing a scale from 0.
  let fitToWidth = true;
  const fit = () => { if (fitToWidth && container.clientWidth > 0 && viewer.pagesCount) viewer.currentScaleValue = 'page-width'; };
  let lastWidth = container.clientWidth;
  const resize = new ResizeObserver(() => {
    if (container.clientWidth === lastWidth) return;
    lastWidth = container.clientWidth;
    fit();
  });
  resize.observe(container);
  signal.addEventListener('abort', () => resize.disconnect(), { once: true });
  eventBus.on('pagesinit', () => {
    fit();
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
  // Dashed outlines (PDF points from the bottom left), e.g. the regions a redaction removes; an optional kind (text,
  // shape) draws the thin boxes of the PDF import instead. Drawn over the page,
  // not into the PDF, and redrawn whenever pdf.js renders the page at another scale.
  eventBus.on('pagerendered', ({ pageNumber, source }) => {
    const page = source?.div;
    if (!page || !outlines.length) return;
    page.querySelectorAll('.tw-pdf-outline').forEach((element) => element.remove());
    const { scale, viewBox } = source.viewport;
    const pageHeight = viewBox[3] - viewBox[1];
    for (const outline of outlines.filter((item) => item.page === pageNumber)) {
      const box = Object.assign(window.document.createElement('span'), { className: `tw-pdf-outline${outline.kind ? ` tw-pdf-outline--${outline.kind}` : ''}` });
      box.setAttribute('aria-hidden', 'true');
      Object.assign(box.style, {
        left: `${outline.x * scale}px`, top: `${(pageHeight - outline.y - outline.height) * scale}px`,
        width: `${outline.width * scale}px`, height: `${outline.height * scale}px`,
      });
      page.append(box);
    }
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
      fitToWidth = false;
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
