import './site.css';
import { initializeBrowserTelemetry } from '../../shared/browserTelemetry.js';
import { bindDemoInteractions, bindDetail } from './interactions.js';
import { renderApp, renderDemoDetail } from './renderers.js';
import { getActiveDemo } from './state.js';
import { initializeStorageNotice } from '../../shared/storageNotice.js';
import { siteLinks } from '../../shared/siteLinks.js';
import { bindSiteHeader } from '../../shared/siteChrome.js';
import { publicDemos } from './demoData.js';
import { bindStatusPage, renderStatusPage } from '../../shared/statusPages.ts';

initializeBrowserTelemetry({ application: 'demo' });

function mount({ fromHashChange = false } = {}) {
  const requestedDemo = window.location.hash.match(/^#demo\/([^/]+)$/)?.[1];
  const routeMissing = window.location.pathname !== '/';
  // Planned demos are not public (decision L): their old links end on the not-found page like any unknown demo.
  const demoMissing = Boolean(requestedDemo && !publicDemos.some((demo) => demo.id === requestedDemo));
  if (routeMissing || demoMissing) {
    document.title = 'Demo not found | PVADE Demo';
    document.querySelector('#app').innerHTML = renderStatusPage('notFound', {
      product: 'PVADE Demo',
      title: demoMissing ? 'Demo not found' : undefined,
      message: demoMissing ? 'This demo is unavailable or has moved.' : undefined,
      homeHref: siteLinks.demo,
      supportHref: siteLinks.demo,
      secondaryHref: siteLinks.documentation,
      secondaryLabel: 'Open documentation',
      allowedOrigins: new URL(siteLinks.documentation).origin,
    });
    bindStatusPage();
    return;
  }
  document.title = 'PVADE Demo | PVADE';
  const detail = document.querySelector('#demo-detail');
  if (detail) {
    // Choosing another demo only changes the detail area; filters, search and the header stay as they are.
    const active = getActiveDemo();
    detail.innerHTML = renderDemoDetail(active);
    document.querySelectorAll('[data-demo-gallery] > .dm-card').forEach((card) => {
      card.classList.toggle('is-active', card.querySelector('h3 a')?.getAttribute('href') === `#demo/${active.id}`);
    });
    bindDetail();
  } else {
    renderApp(document.querySelector('#app'));
    bindSiteHeader();
    bindDemoInteractions();
  }

  if (window.location.hash.startsWith('#demo/')) {
    document.querySelector('#demo-detail')?.scrollIntoView({ block: 'start' });
    // After choosing a demo, keyboard and screen-reader users continue at its title.
    if (fromHashChange) document.querySelector('#dm-detail-title')?.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', () => mount({ fromHashChange: true }));

mount();
initializeStorageNotice();
