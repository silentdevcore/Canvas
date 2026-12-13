// Shared pieces of the report and viewer demos (checklists/Try-PVADE-Redesign.md, step 5).
import { icon, renderCrumbs } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import { codePackage, escapeHtml as e, samplePath } from './invoiceModel.js';

let manifestPromise = null;

/** The sample manifest written by tools/demo-samples/generate.mjs (hashes, page counts, Program.cs excerpts). */
export function loadManifest() {
  manifestPromise ??= fetch(`${samplePath}manifest.json`)
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  return manifestPromise;
}

/** Shown instead of a Program.cs excerpt: still loading (manifest undefined) or the manifest failed (null). */
export function missingExcerpt(manifest) {
  return manifest === undefined
    ? '<p class="tw-muted" role="status">Loading the code…</p>'
    : `<p class="tw-muted" role="status">The code could not be loaded here. It is in <code>Program.cs</code> in the <a href="${codePackage}" download>code package</a>.</p>`;
}

export function renderHead({ title, lede, crumb, actions = '' }) {
  return `
    <section class="co-page-head tw-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Try PVADE', '#'], [crumb]])}
        <div class="tw-head__row">
          <div>
            <h1 id="tw-title" tabindex="-1">${e(title)}</h1>
            <p class="co-lede">${lede}</p>
          </div>
          ${actions ? `<div class="tw-head__actions">${actions}</div>` : ''}
        </div>
        <p class="tw-status" role="status" data-tw-status></p>
      </div>
    </section>`;
}

export function renderProgressList(steps, done) {
  return steps.map(([key, text], index) => {
    const complete = done.has(key);
    return `<li class="${complete ? 'is-done' : ''}"><span class="tw-step" aria-hidden="true">${complete ? icon('check', 12) : index + 1}</span><span>${text}<span class="dm-visually-hidden">${complete ? ' (done)' : ''}</span></span></li>`;
  }).join('');
}

export function renderDetails(tabs, active, panel) {
  return `
    <section class="tw-card tw-details">
      <div class="dm-tabs tw-tabs" role="tablist" aria-label="Details">
        ${tabs.map((tab) => `<button type="button" role="tab" id="tw-tab-${tab.toLowerCase()}" aria-controls="tw-panel" aria-selected="${active === tab}" tabindex="${active === tab ? 0 : -1}" data-detail-tab="${tab}">${tab}</button>`).join('')}
      </div>
      <div class="tw-panel" id="tw-panel" role="tabpanel" aria-labelledby="tw-tab-${active.toLowerCase()}" data-tw-panel>${panel}</div>
    </section>`;
}

/** Tabs pattern (click, arrow keys, Home, End). `render(tab)` returns the panel content. */
export function bindDetails(root, tabs, { get, set, render }, signal) {
  const select = (tab, focus) => {
    set(tab);
    root.querySelectorAll('[data-detail-tab]').forEach((button) => {
      const active = button.dataset.detailTab === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });
    const panel = root.querySelector('[data-tw-panel]');
    panel.setAttribute('aria-labelledby', `tw-tab-${tab.toLowerCase()}`);
    panel.innerHTML = render(tab);
  };
  root.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-detail-tab]');
    if (tab) select(tab.dataset.detailTab, false);
  }, { signal });
  root.addEventListener('keydown', (event) => {
    const tab = event.target.closest('[data-detail-tab]');
    if (!tab) return;
    const index = tabs.indexOf(tab.dataset.detailTab);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length], true);
  }, { signal });
  return { refresh: () => select(get(), false) };
}

export function setStatus(text) {
  const status = document.querySelector('[data-tw-status]');
  if (!status) return;
  status.textContent = '';
  window.setTimeout(() => { status.textContent = text; }, 30);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadBytes(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const codeBlock = (code) => `<pre class="tw-code" tabindex="0"><code>${e(code)}</code></pre>`;

export function renderViews(active) {
  return `<div class="tw-views" role="group" aria-label="Show">
    ${[['input', 'Input'], ['result', 'Result'], ['guide', 'Guide']].map(([key, label]) => `<button type="button" data-view="${key}" aria-pressed="${active === key}">${label}</button>`).join('')}
  </div>`;
}

export function bindViews(root, signal) {
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    root.querySelector('.tw-layout').dataset.viewActive = button.dataset.view;
    root.querySelectorAll('[data-view]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }, { signal });
}
