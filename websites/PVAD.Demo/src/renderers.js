import { siteLinks } from './demoData.js';
import { renderStartPage } from './try/startPage.js';
import {
  icon, renderCrumbs, renderSiteFooter, renderSiteHeader, renderTrialCallout,
} from '../../shared/siteChrome.js';

// "View example" pages (checklists/Try-PVADE-Redesign.md, step 6): public demos without a hands-on workspace keep
// their #demo/<id> address. The start page and the workspaces live in src/try/.
const fileName = (path) => path.split('/').pop();
const docsHref = (demo) => `${siteLinks.documentation}${demo.docs}`;
const fileLink = (path) => `<a href="${path}" target="_blank" rel="noreferrer">${fileName(path)}</a>`;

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
  const { preview } = demo;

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
  const tabs = ['Preview', 'Input', 'Output', 'Data'];
  const panels = {
    preview: renderDemoPreview(demo),
    input: `<div class="pvad-demo-preview"><p>${demo.input}</p></div>`,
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

export function renderExamplePage(demo) {
  return `
      <section class="co-page-head">
        <div class="co-container">
          ${renderCrumbs([['Home', siteLinks.company], ['Try PVADE', '#examples'], [demo.title]])}
          <p class="ts-kicker ts-kicker--dark">View example</p>
          <h1 id="tw-title" tabindex="-1">${demo.title}</h1>
          <p class="co-lede">${demo.text}</p>
          <p class="dm-legend">${icon('info', 16)} This example is shown with sample data. It is not connected to the live runtime and you cannot change its data yet.</p>
        </div>
      </section>

      <section class="co-section co-section--soft" aria-label="Example details">
        <div class="co-container">
          <div class="dm-detail">
            <div class="dm-detail__facts">
              <dl class="dm-facts">
                <div><dt>Input</dt><dd>${demo.input}</dd></div>
                <div><dt>Output</dt><dd>${demo.output}</dd></div>
                <div><dt>Files</dt><dd>${[demo.inputFile, demo.outputFile, demo.source].filter(Boolean).map(fileLink).join(' · ')}</dd></div>
              </dl>
              <div class="co-actions">
                ${demo.docs ? `<a class="co-button co-button--primary co-button--small" href="${docsHref(demo)}">Read the guide</a>` : ''}
                <a class="co-button co-button--outline co-button--small" href="${demo.download}" target="_blank" rel="noreferrer">Download example</a>
              </div>
              <a class="dm-back" href="#examples">${icon('arrowLeft', 15)} All examples</a>
            </div>
            <div class="dm-detail__work">
              ${renderDemoWorkbench(demo)}
            </div>
          </div>
        </div>
      </section>

      ${renderTrialCallout()}
  `;
}

export function renderApp(root, content = renderStartPage()) {
  root.innerHTML = `
  <div class="pvad-site pvad-site--demo">
    <a class="co-skip-link" href="#co-main">Skip to content</a>
    ${renderSiteHeader({ active: 'demo' })}
    <main class="pvad-site-main" id="co-main" tabindex="-1">
      ${content}
    </main>
    ${renderSiteFooter()}
  </div>
`;
}
