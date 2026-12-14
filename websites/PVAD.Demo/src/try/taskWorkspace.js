// Workspace for the PDF task demos of wave 2 (checklists/Try-PVADE-Alle-Produktbereiche.md, E3): pick a prepared
// file, see it in the viewer next to the report PVADE wrote for it. Every file and report was made when the site was
// built (tools/demo-samples: PVAD.DemoTasks, PVAD.DemoFixtures); nothing is processed in the browser except pdf.js.
import { icon, renderTrialCallout } from '../../../shared/siteChrome.js';
import {
  bindDetails, bindViews, codeBlock, loadManifest, renderDetails, renderHead, renderProgressList, renderViews,
} from './common.js';
import { escapeHtml as e, samplePath } from './invoiceModel.js';
import { mountPdfStage, renderPdfStage } from './pdfStage.js';

export const tasksPackage = `${samplePath}pvade-demo-pdf-tasks-code.zip`;
const tabs = ['Guide', 'Code', 'Data', 'Limits'];

const reports = new Map();
/** A report JSON next to the samples; cached, null when it cannot be read. */
export function loadReport(name) {
  if (!reports.has(name)) {
    reports.set(name, fetch(`${samplePath}${name}`).then((response) => (response.ok ? response.json() : null)).catch(() => null));
  }
  return reports.get(name);
}

const statusIcons = { ok: 'check', bad: 'close', warn: 'alert', info: 'info' };
/** One line of a check report: state is ok, bad, warn or info; the icon and words carry it, not only the colour. */
export const reportRow = (state, text, detail = '') => `
  <li class="tw-report__row tw-report__row--${state}">
    <span class="tw-report__icon" aria-hidden="true">${icon(statusIcons[state], 13)}</span>
    <span><span class="dm-visually-hidden">${{ ok: 'Passed: ', bad: 'Failed: ', warn: 'Warning: ', info: 'Note: ' }[state]}</span>${text}${detail ? `<small>${detail}</small>` : ''}</span>
  </li>`;

export const labelBadge = (text, kind = 'label') => `<span class="tw-badge tw-badge--${kind}">${e(text)}</span>`;

/**
 * @param {object} demo
 *   id, route, title, crumb, lede, steps [[key, text]], options [{ value, group?, label, text, file, report, badge? }],
 *   optionLegend, label (honest label of the check, W3), renderReport(report, option), excerpt (name in the manifest)
 *   or code(option), guide(option), data(option, report), limits [html], extraInput?(state), bindExtra?(root, ctx),
 *   viewToggle? { name, options: [[value, label]] }, stageFile?(state, option), outlines?(state, report), downloads(option),
 *   customStage?(state, option) – when it returns true the result shows renderStage(state, option, report) instead of the
 *   PDF viewer (wave 3: sheet, code, boxes over a page), sampleText?(option) – the line under the sample file name
 */
export function createTaskWorkspace(demo) {
  let state = { option: demo.options[0].value, view: demo.viewToggle?.options[0][0] };
  let ui = { tab: 'Guide', progress: new Set() };
  let stage = null;
  let controller = null;
  let manifest; // undefined while loading, null when manifest.json could not be read
  let generation = 0;

  const option = () => demo.options.find((item) => item.value === state.option);
  const stageFile = () => demo.stageFile?.(state, option()) ?? option().file;

  function load(hash) {
    const params = new URLSearchParams(hash.split('?')[1] ?? '');
    const requested = params.get('o');
    const view = params.get('show');
    state = {
      option: demo.options.some((item) => item.value === requested) ? requested : demo.options[0].value,
      view: demo.viewToggle?.options.some(([value]) => value === view) ? view : demo.viewToggle?.options[0][0],
    };
    ui = { ...ui, progress: new Set() };
  }

  function renderChoices() {
    if (demo.options.length < 2 && !demo.extraInput) return demo.inputSummary?.() ?? '';
    const groups = [...new Set(demo.options.map((item) => item.group ?? demo.optionLegend))];
    return `
      <form class="tw-form" aria-label="${e(demo.optionLegend)}" data-task-form>
        ${demo.inputSummary?.() ?? ''}
        ${demo.options.length > 1 ? groups.map((group) => `
          <fieldset class="tw-card tw-choices">
            <legend><h2>${e(group)}</h2></legend>
            ${demo.options.filter((item) => (item.group ?? demo.optionLegend) === group).map((item) => `
              <label class="tw-choice"><input type="radio" name="option" value="${item.value}"${state.option === item.value ? ' checked' : ''}>
                <span><b>${e(item.label)}</b>${item.badge ? ` ${item.badge}` : ''}<br>${item.text}</span></label>`).join('')}
          </fieldset>`).join('') : ''}
        ${demo.extraInput?.(state) ?? ''}
      </form>`;
  }

  function renderViewToggle() {
    if (!demo.viewToggle) return '';
    return `<div class="tw-segmented tw-task-view" role="group" aria-label="${e(demo.viewToggle.label)}">
      ${demo.viewToggle.options.map(([value, label]) => `<button type="button" data-task-view="${value}" aria-pressed="${state.view === value}">${e(label)}</button>`).join('')}
    </div>`;
  }

  const custom = () => Boolean(demo.customStage?.(state, option()));

  function renderResult() {
    const file = stageFile();
    return `
      ${renderViewToggle()}
      ${custom()
        ? '<div class="tw-card tw-custom-stage" data-task-stage><p class="tw-muted" role="status">Loading…</p></div>'
        : renderPdfStage({ label: `${demo.title}: ${file}`, file, href: `${samplePath}${file}` })}
      <section class="tw-card tw-report" aria-labelledby="tw-report-title">
        <div class="tw-report__head"><h2 id="tw-report-title">${e(demo.reportTitle ?? 'Check report')}</h2>${labelBadge(demo.label)}</div>
        <div data-task-report><p class="tw-muted" role="status">Loading the report…</p></div>
      </section>
      <div class="tw-sample">
        <div class="tw-sample__text">
          <span>${labelBadge('Sample file', 'sample')} <b>${e(option().file)}</b></span>
          <span class="tw-muted">${demo.sampleText?.(option()) ?? 'Made with PVADE when this site was built. Nothing on this page is processed on a server.'}</span>
        </div>
        ${demo.downloads(option())}
      </div>`;
  }

  function renderPanel(tab) {
    if (tab === 'Guide') return demo.guide(option());
    if (tab === 'Code') {
      if (demo.code) return demo.code(option(), manifest);
      const excerpt = manifest?.tasks?.excerpts?.[demo.excerpt];
      if (excerpt) return `<p class="tw-muted">The method in Program.cs that produced this file.</p>${codeBlock(excerpt)}`;
      return manifest === undefined
        ? '<p class="tw-muted" role="status">Loading the code…</p>'
        : `<p class="tw-muted" role="status">The code could not be loaded here. It is in <code>Program.cs</code> in the <a href="${tasksPackage}" download>code package</a>.</p>`;
    }
    if (tab === 'Data') return demo.data(option(), state);
    const sample = [...(manifest?.tasks?.samples ?? []), ...(manifest?.wave3?.samples ?? [])].find((item) => item.file === option().file);
    const pages = sample?.pages ? `, ${sample.pages} page${sample.pages === 1 ? '' : 's'}` : '';
    return `
      <ul class="tw-limits">
        ${demo.limits.map((item) => `<li>${item}</li>`).join('')}
        ${sample ? `<li>Check the file: SHA-256 <code class="tw-hash">${e(sample.sha256)}</code>${pages}, PVADE ${e(manifest.engine.version)}.</li>` : ''}
      </ul>`;
  }

  function render() {
    return `
      ${renderHead({ title: demo.title, crumb: demo.crumb, lede: demo.lede })}
      <section class="tw-section">
        <div class="co-container">
          ${renderViews('result')}
          <div class="tw-layout" data-view-active="result">
            <div class="tw-pane tw-pane--input" data-task-choices>${renderChoices()}</div>
            <section class="tw-pane tw-pane--result" aria-label="Result" data-task-result>${renderResult()}</section>
            <aside class="tw-pane tw-pane--guide" aria-label="Guide and code">
              <section class="tw-card" aria-labelledby="tw-progress-title">
                <h2 id="tw-progress-title">Try this</h2>
                <ol class="tw-progress" data-tw-progress>${renderProgressList(demo.steps, ui.progress)}</ol>
              </section>
              ${renderDetails(tabs, ui.tab, renderPanel(ui.tab))}
            </aside>
          </div>
        </div>
      </section>
      ${renderTrialCallout()}`;
  }

  function progress(key) {
    if (!demo.steps.some(([step]) => step === key)) return;
    ui.progress.add(key);
    const list = document.querySelector('[data-tw-progress]');
    if (list) list.innerHTML = renderProgressList(demo.steps, ui.progress);
  }

  async function showReport(mine) {
    const report = await loadReport(option().report);
    if (mine !== generation) return report;
    const host = document.querySelector('[data-task-report]');
    if (host) {
      host.innerHTML = report
        ? demo.renderReport(report, option(), state)
        : `<p class="tw-muted" role="status">The report could not be loaded. Download it: <a href="${samplePath}${option().report}" download>${e(option().report)}</a>.</p>`;
      if (report) progress('open');
    }
    return report;
  }

  async function open() {
    // A newer choice wins: an older viewer that finishes loading later is discarded.
    const mine = ++generation;
    controller?.destroy();
    controller = null;
    const result = document.querySelector('[data-task-result]');
    result.innerHTML = renderResult();
    const report = await showReport(mine);
    if (mine !== generation) return;
    if (custom()) {
      const host = result.querySelector('[data-task-stage]');
      if (host) host.innerHTML = report
        ? demo.renderStage(state, option(), report)
        : `<p class="tw-muted" role="status">This view could not be loaded. Download the files below.</p>`;
      if (report) demo.afterStage?.(host, state, option(), report);
      return;
    }
    const opened = await mountPdfStage(result, `${samplePath}${stageFile()}`, {
      outlines: demo.outlines?.(state, report) ?? [],
      onChange: (change) => { if (change.type === 'found') progress('search'); },
    });
    if (mine === generation && stage) controller = opened;
    else opened.destroy();
  }

  function address() {
    const params = new URLSearchParams();
    if (state.option !== demo.options[0].value) params.set('o', state.option);
    if (demo.viewToggle && state.view !== demo.viewToggle.options[0][0]) params.set('show', state.view);
    const query = params.toString();
    window.history.replaceState(null, '', `#${demo.route}${query ? `?${query}` : ''}`);
  }

  function bind() {
    stage?.abort();
    stage = new AbortController();
    const { signal } = stage;
    const root = document.querySelector('.pvad-site-main');
    bindViews(root, signal);
    const details = bindDetails(root, tabs, {
      get: () => ui.tab,
      set: (tab) => { ui.tab = tab; if (tab === 'Data') progress('data'); },
      render: renderPanel,
    }, signal);
    root.addEventListener('change', (event) => {
      if (event.target.name !== 'option') return;
      state = { ...state, option: event.target.value };
      progress(`option:${state.option}`);
      address();
      details.refresh();
      demo.onOptionChange?.(root, state);
      open();
    }, { signal });
    root.addEventListener('click', (event) => {
      const view = event.target.closest('[data-task-view]');
      if (view) {
        state = { ...state, view: view.dataset.taskView };
        progress(`view:${state.view}`);
        address();
        open();
      }
      if (event.target.closest('[data-progress]')) progress(event.target.closest('[data-progress]').dataset.progress);
    }, { signal });
    demo.bindExtra?.(root, { signal, state: () => state, option, progress });
    loadManifest().then((value) => { manifest = value; if (!signal.aborted) details.refresh(); });
    open();
  }

  function unbind() {
    generation += 1;
    stage?.abort();
    stage = null;
    controller?.destroy();
    controller = null;
  }

  return { route: demo.route, title: demo.title, load, render, bind, unbind, getState: () => state };
}
