import { getActiveDemo, updateBookingState } from './state.js';
import { renderDemoCode, renderReceiptPreview } from './renderers.js';

function applyFilters() {
  const gallery = document.querySelector('[data-demo-gallery]');
  const search = document.querySelector('[data-demo-search]');
  const activeArea = document.querySelector('.dm-filter[aria-pressed="true"]')?.dataset.area || 'All';
  const query = search.value.trim().toLowerCase();
  let visible = 0;

  Array.from(gallery.children).forEach((card) => {
    const matchesArea = activeArea === 'All' || card.dataset.area === activeArea;
    const matchesSearch = !query || card.dataset.search.includes(query);
    card.hidden = !(matchesArea && matchesSearch);
    if (!card.hidden) visible += 1;
  });
  document.querySelector('[data-demo-empty]').hidden = visible > 0;
}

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

function bindBookingForm() {
  const form = document.querySelector('[data-booking-form]');
  if (!form) return;

  form.addEventListener('input', () => {
    const formData = new FormData(form);
    const bookingState = updateBookingState((currentState) => ({
      ...currentState,
      customer: formData.get('customer'),
      reference: formData.get('reference'),
      date: formData.get('date'),
      items: currentState.items.map((item, index) => {
        if (index !== 0) return item;
        return {
          label: formData.get('item0Label'),
          quantity: Number(formData.get('item0Quantity')) || 1,
          amount: formData.get('item0Amount'),
        };
      }),
    }));

    document.querySelector('[data-demo-panel="preview"]').innerHTML = renderReceiptPreview(bookingState);
    document.querySelector('[data-demo-panel="data"]').innerHTML = renderDemoCode(getActiveDemo());
  });
}

// Filters and search: bound once per gallery render.
export function bindGallery() {
  const search = document.querySelector('[data-demo-search]');
  const filters = Array.from(document.querySelectorAll('.dm-filter'));

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      filters.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      applyFilters();
    });
  });

  search.addEventListener('input', applyFilters);
}

// Tabs and the booking form: bound again whenever the selected demo changes.
export function bindDetail() {
  bindDemoTabs();
  bindBookingForm();
}

export function bindDemoInteractions() {
  bindGallery();
  bindDetail();
}
