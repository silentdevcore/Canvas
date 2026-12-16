import './site.css';
import { initializeBrowserTelemetry } from '../../shared/browserTelemetry.js';
import { bindDetail } from './interactions.js';
import { renderApp, renderExamplePage } from './renderers.js';
import { initializeStorageNotice } from '../../shared/storageNotice.js';
import { companyPage, siteLinks } from '../../shared/siteLinks.js';
import { bindSiteHeader, renderSiteFooter, renderSiteHeader } from '../../shared/siteChrome.js';
import { bindStatusPage, renderStatusPage } from '../../shared/statusPages.ts';
import {
  bindInvoiceWorkspace, invoiceRoute, loadWorkspaceState, renderInvoiceWorkspace, unbindInvoiceWorkspace,
} from './try/invoiceWorkspace.js';
import {
  bindReportWorkspace, loadReportState, renderReportWorkspace, reportRoute, unbindReportWorkspace,
} from './try/reportWorkspace.js';
import {
  bindViewerWorkspace, loadViewerState, renderViewerWorkspace, unbindViewerWorkspace, viewerRoute,
} from './try/viewerWorkspace.js';
import { bindStartPage, legacyRoutes, renderStartPage, viewExamples } from './try/startPage.js';
import { preloadPdfViewer } from './try/pdfStage.js';
import { taskDemos } from './try/taskDemos.js';
import { wave3Demos } from './try/wave3Demos.js';

// Try PVADE demos (checklists/Try-PVADE-Redesign.md, steps 4–5). Options follow the route after "?".
const workspaces = [
  { route: invoiceRoute, title: 'Create an invoice', load: loadWorkspaceState, render: renderInvoiceWorkspace, bind: bindInvoiceWorkspace, unbind: unbindInvoiceWorkspace },
  { route: reportRoute, title: 'Multi-page report', load: loadReportState, render: renderReportWorkspace, bind: bindReportWorkspace, unbind: unbindReportWorkspace },
  { route: viewerRoute, title: 'PDF viewer', load: loadViewerState, render: renderViewerWorkspace, bind: bindViewerWorkspace, unbind: unbindViewerWorkspace },
  // Wave 2: PDF task demos (checklists/Try-PVADE-Alle-Produktbereiche.md, E3).
  ...taskDemos,
  ...wave3Demos,
];

initializeBrowserTelemetry({ application: 'demo' });

const startAnchors = ['', '#examples', '#developers'];

function showPage({ title, content, bind = () => {}, focus }) {
  document.title = title;
  renderApp(document.querySelector('#app'), content);
  bindSiteHeader();
  bind();
  window.scrollTo?.(0, 0);
  if (focus) document.querySelector('#tw-title')?.focus({ preventScroll: true });
}

function mount({ fromHashChange = false } = {}) {
  const { hash } = window.location;
  const requestedDemo = hash.match(/^#demo\/([^/?]+)$/)?.[1];
  // Old gallery links lead to the demo that replaced them (step 6); replaceState keeps the back button usable.
  if (requestedDemo && Object.hasOwn(legacyRoutes, requestedDemo)) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${legacyRoutes[requestedDemo]}`);
    mount({ fromHashChange });
    return;
  }
  const routeMissing = window.location.pathname !== '/';
  const example = requestedDemo ? viewExamples.find((demo) => demo.id === requestedDemo) : null;
  // Planned demos are not public (decision L): their old links end on the not-found page like any unknown demo.
  workspaces.forEach((item) => item.unbind());
  if (routeMissing || (requestedDemo && !example)) {
    document.title = 'Example not found | Try PVADE';
    document.querySelector('#app').innerHTML = renderStatusPage('notFound', {
      product: 'Try PVADE',
      title: requestedDemo ? 'Example not found' : undefined,
      message: requestedDemo ? 'This example is unavailable or has moved.' : undefined,
      primaryLabel: 'Go to all demos',
      homeHref: siteLinks.demo,
      supportHref: companyPage('support'),
      secondaryHref: siteLinks.documentation,
      secondaryLabel: 'Open documentation',
      header: renderSiteHeader({ active: 'demo' }),
      footer: renderSiteFooter(),
      links: [
        { title: 'All demos', text: 'PDF, spreadsheet and migration examples', href: siteLinks.demo },
        { title: 'Documentation', text: 'Guides, API reference, migration', href: siteLinks.documentation },
        { title: 'Products', text: 'What PVADE includes', href: companyPage('products') },
      ],
      allowedOrigins: [siteLinks.documentation, siteLinks.company].map((href) => new URL(href).origin).join(','),
    });
    bindSiteHeader();
    bindStatusPage();
    return;
  }
  const workspace = workspaces.find(({ route }) => hash === `#${route}` || hash.startsWith(`#${route}?`));
  if (workspace) {
    workspace.load(hash);
    showPage({ title: `${workspace.title} | Try PVADE`, content: workspace.render(), bind: workspace.bind, focus: fromHashChange });
    return;
  }
  if (example) {
    showPage({ title: `${example.title} | Try PVADE`, content: renderExamplePage(example), bind: bindDetail, focus: fromHashChange });
    return;
  }
  // Start page. Its own anchors (#examples, #developers) only scroll when the page is already shown.
  const anchor = startAnchors.includes(hash) ? hash : '';
  const shown = document.querySelector('[data-try-start]');
  if (!shown || !anchor) {
    showPage({ title: 'PVADE | Try PVADE', content: renderStartPage(), bind: bindStartPage, focus: fromHashChange && !anchor });
  }
  if (anchor) {
    const target = document.querySelector(anchor);
    target?.scrollIntoView({ block: 'start' });
    if (fromHashChange) target?.focus({ preventScroll: true });
  } else if (shown && hash === '') {
    window.scrollTo?.(0, 0);
  }
}

window.addEventListener('hashchange', () => mount({ fromHashChange: true }));

mount();
initializeStorageNotice();

// Pointer or focus on a link to a PDF demo starts loading pdf.js, so the viewer is ready sooner after the click.
const pdfDemoLink = 'a[href*="#try/report"], a[href*="#try/viewer"], a[href*="#try/einvoice"], a[href*="#try/redact"], a[href*="#try/sign"], a[href*="#try/pdfa"], a[href*="#try/convert"], a[href*="#demo/master-detail-report"], a[href*="#demo/chart-report"], a[href*="#demo/pdf-viewer-annotations-forms"]';
const preloadOnIntent = (event) => {
  if (!event.target.closest?.(pdfDemoLink)) return;
  preloadPdfViewer();
  for (const type of ['pointerover', 'focusin', 'touchstart']) document.removeEventListener(type, preloadOnIntent);
};
for (const type of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(type, preloadOnIntent, { passive: true });
