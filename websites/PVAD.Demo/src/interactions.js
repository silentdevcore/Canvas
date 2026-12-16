// Tabs of a "View example" page (checklists/Try-PVADE-Redesign.md, step 6). The start page binds in src/try/startPage.js.
// Tabs follow the WAI-ARIA tabs pattern: arrow keys, Home and End move between them.
function bindDemoTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-demo-tab]'));
  const panels = Array.from(document.querySelectorAll('[data-demo-panel]'));
  const select = (tab) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => panel.classList.toggle('is-active', panel.dataset.demoPanel === tab.dataset.demoTab));
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      select(target);
      target.focus();
    });
  });
}

export function bindDetail() {
  bindDemoTabs();
}
