/** @jest-environment jsdom */
import { act } from 'react';
import { serialize, deserialize } from 'node:v8';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import DocsPage from '@/pages/DocsPage';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';
import { DOC_GROUPS } from '@/features/docs/navigation';
import de from '@/locales/de/docs.json';
import DocsText from '@/features/docs/DocsText';
import referenceSearch from '@/features/docs/reference-search.json';

globalThis.structuredClone = <T,>(value: T): T => deserialize(serialize(value));

jest.mock('@/components/Layout/AppHeader', () => ({ __esModule: true, default: () => <header>Designer</header> }));
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const i18n = createInstance();

function HistoryControls() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>Back test</button><button onClick={() => navigate(1)}>Forward test</button></>;
}

let host: HTMLDivElement;
let root: Root;
beforeAll(async () => { await i18n.init({ lng: 'de', returnEmptyString: false, resources: { de: { docs: de } }, interpolation: { escapeValue: false } }); });
beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
function render(hash = '') {
  act(() => root.render(<I18nextProvider i18n={i18n}><MemoryRouter initialEntries={['/docs' + hash]}><HistoryControls /><DocsPage /></MemoryRouter></I18nextProvider>));
}
function click(node: Element | null | undefined) {
  expect(node).toBeTruthy();
  act(() => node!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
}
function button(text: string) { return Array.from(host.querySelectorAll('button')).find(node => node.textContent === text); }
function searchFor(value: string) {
  const input = document.querySelector<HTMLInputElement>('[data-docs-search] input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return input;
}

test('documentation search has empty/no-result states and restores focus on Escape', () => {
  render();
  const opener = host.querySelector<HTMLButtonElement>('.dw-search-trigger')!;
  opener.focus(); click(opener);
  expect(document.querySelector('[data-docs-search] [role="status"]')?.textContent).toBe(de.search.empty);
  const input = searchFor('zzzz-missing-documentation');
  expect(document.querySelector('.dw-search-message')?.textContent).toBe(de.search.noResults);
  expect(document.querySelectorAll('[data-docs-search] [role="option"]')).toHaveLength(0);
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  expect(document.querySelector('[data-docs-search]')).not.toBeNull();
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('[data-docs-search]')).toBeNull();
  expect(document.activeElement).toBe(opener);
  expect(host.hasAttribute('inert')).toBe(false);
});

test('searching a property opens and focuses its exact row without network requests or document changes', () => {
  const previousFetch = global.fetch;
  global.fetch = jest.fn();
  try {
    render(); click(host.querySelector('.dw-search-trigger'));
    const input = searchFor('style.fontSize');
    expect(document.querySelector('[data-docs-search] [role="option"] strong')?.textContent).toBe('style.fontSize');
    act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
    expect(document.querySelector('[data-docs-search]')).toBeNull();
    expect(host.querySelector('.docs-section')?.id).toBe('elements');
    expect(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe(de.examples.tabs.properties);
    expect(host.querySelector('.dw-property-match')?.id).toBe('docs-property-text-style.fontSize');
    expect(document.activeElement?.id).toBe('docs-property-text-style.fontSize');
    expect(global.fetch).not.toHaveBeenCalled();
  } finally { global.fetch = previousFetch; }
});

test('search reaches English reference sections and whole references that have no subheadings', () => {
  render(); click(host.querySelector('.dw-search-trigger')); searchFor('ARCHITECTURE.md');
  click(document.querySelector('[data-docs-search] [role="option"]'));
  expect(host.querySelector('.docs-section')?.id).toBe('documentation-map');
  expect(host.querySelector<HTMLDetailsElement>('.dw-reference')?.open).toBe(true);
  expect(host.querySelector('.docs-reference-body')?.textContent).toContain('ARCHITECTURE.md');
  expect(host.querySelector('.dw-notice')).toBeNull();
  click(host.querySelector('.dw-search-trigger')); searchFor('render-design');
  click(document.querySelector('[data-docs-search] [role="option"]'));
  expect(host.querySelector<HTMLDetailsElement>('.dw-reference')?.open).toBe(true);
  expect(host.querySelector('.docs-reference-body')?.textContent).toContain('render-design');
  expect(host.querySelector('.dw-notice')).toBeNull();
});

test('slash opens documentation search but does not open another modal while typing', () => {
  render();
  act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })));
  expect(document.querySelectorAll('[data-docs-search]')).toHaveLength(1);
  const input = searchFor('/api');
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true })));
  expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
});

test('overview offers six topic cards without mounting all article examples', () => {
  render();
  expect(host.querySelector('h1')?.textContent).toBe(de.workspace.title);
  expect(host.querySelectorAll('.dw-card')).toHaveLength(6);
  expect(host.querySelectorAll('.docs-section')).toHaveLength(0);
  expect(host.querySelectorAll('iframe')).toHaveLength(0);
});

test('a guide has translated sections, a native-project workflow and an explicitly English reference', () => {
  render('#quick-start');
  expect(host.querySelector('.dw-article-summary')?.textContent).toBe(de.articles['quick-start'].summary);
  expect(host.querySelectorAll('.dw-guide-part h3')).toHaveLength(3);
  expect(host.querySelector('#quick-start--guide-3')?.parentElement?.textContent).toContain(de.compactReference['quick-start']);
  expect(host.querySelector('.docs-reference-body')).toBeNull();
  expect(host.querySelector('.dw-reference summary')?.textContent).toContain('English');
});

test('articles without optional instructions do not expose translation keys or empty lists', () => {
  render('#quick-start');
  expect(host.querySelectorAll('.dw-guide-instructions')).toHaveLength(0);
  expect(host.textContent).not.toContain('articles.quick-start.parts.0.instructions');
});

test.each([['document-ops', 3], ['json-to-csharp', 3], ['import-export', 3], ['migrations', 3], ['documentation-map', 2]] as const)('%s workflow instructions preserve direct links and keep the English reference collapsed', (id, count) => {
  const previousFetch = global.fetch;
  global.fetch = jest.fn();
  try {
    render(`#${id}--guide-1`);
    expect(host.querySelectorAll('.dw-guide-instructions li')).toHaveLength(0);
    expect(host.querySelectorAll('.dw-guide-part a[href*="handbook-"]')).toHaveLength(count);
    expect(host.querySelector('.dw-notice')).toBeNull();
    expect(host.querySelector('.docs-reference-body')).toBeNull();
    expect(host.querySelector('h1')?.textContent).toBe(de.sections[id]);
    expect(global.fetch).not.toHaveBeenCalled();
  } finally { global.fetch = previousFetch; }
});

test('workflow links open existing product routes and the configured Account license page', () => {
  render('#document-ops--guide-3');
  expect(Array.from(host.querySelectorAll('.dw-workflow-links a')).map(link => link.getAttribute('href'))).toEqual(['/pdf/viewer', '/pdf/e-invoice']);
  click(host.querySelector('.dw-left a[href="/docs#migrations"]'));
  expect(host.querySelector('.dw-workflow-links a')?.getAttribute('href')).toBe('/pdf/migrations');
  click(host.querySelector('.dw-left a[href="/docs#documentation-map"]'));
  const href = host.querySelector<HTMLAnchorElement>('.dw-workflow-links a')!.href;
  expect(new URL(href).pathname).toBe('/licenses');
  expect(new URL(href).protocol).toMatch(/^https?:$/);
});

test('precision guides keep their anchors and hand off to the handbook without mounting workflow steps', () => {
  render('#editor-overview--guide-3');
  expect(host.querySelectorAll('.dw-guide-instructions')).toHaveLength(0);
  expect(host.querySelectorAll('.dw-guide-part a[href*="handbook-"]')).toHaveLength(3);
  expect(host.querySelectorAll('.dw-guide-instructions li')).toHaveLength(0);
  expect(document.getElementById('editor-overview--guide-3')?.textContent).toBe(de.articles['editor-overview'].parts[2].title);
  expect(host.querySelector('.dw-notice')).toBeNull();
  expect(host.querySelector('.docs-reference-body')).toBeNull();
});

test('previous and next article links follow the topic order without wrapping at the boundaries', () => {
  render('#quick-start');
  expect(host.querySelectorAll('.dw-pagination a')).toHaveLength(1);
  click(host.querySelector('.dw-pagination a'));
  expect(host.querySelector('.docs-section')?.id).toBe('documentation-map');
  expect(host.querySelectorAll('.dw-pagination a')).toHaveLength(2);
  click(host.querySelector('.dw-pagination a'));
  expect(host.querySelector('.docs-section')?.id).toBe('quick-start');
  click(host.querySelector('.dw-left a[href="/docs#ai-codegen"]'));
  expect(host.querySelectorAll('.dw-pagination a')).toHaveLength(1);
});

test('localized subsection links open the guide without mounting the English reference', () => {
  render('#quick-start--guide-2');
  expect(document.getElementById('quick-start--guide-2')?.textContent).toBe(de.articles['quick-start'].parts[1].title);
  expect(host.querySelector('.docs-reference-body')).toBeNull();
  expect(host.querySelector('.dw-notice')).toBeNull();
});

test('an old element link opens the new detail without duplicate IDs', () => {
  render('#element-text');
  expect(host.querySelector<HTMLDetailsElement>('details')?.open).toBe(false);
  expect(host.querySelector('#element-text [role="tablist"]')).not.toBeNull();
  const ids = Array.from(host.querySelectorAll('[id]')).map(node => node.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test.each(ELEMENT_CATALOG.map(doc => doc.type))('element %s remains mounted through its contents heading and browser history', type => {
  render(`#element-${type}`);
  expect(host.querySelector(`#element-${type} [role="tablist"]`)).not.toBeNull();
  click(Array.from(host.querySelectorAll('[role="tab"]')).find(node => node.textContent === de.examples.tabs.properties));
  const ids = Array.from(host.querySelectorAll('[id]')).map(node => node.id);
  expect(new Set(ids).size).toBe(ids.length);

  click(host.querySelector(`.dw-right a[href="/docs#elements--example-${type}"]`));
  expect(document.getElementById(`elements--example-${type}`)).not.toBeNull();
  expect(host.querySelector('.dw-notice')).toBeNull();
  click(button('Back test'));
  expect(host.querySelector(`#element-${type} [role="tablist"]`)).not.toBeNull();
  click(button('Forward test'));
  expect(document.getElementById(`elements--example-${type}`)).not.toBeNull();
});

test.each(DOC_GROUPS.flatMap(group => [...group.articles]))('legacy #%s opens only its article, with unique IDs', id => {
  render('#' + id);
  expect(host.querySelectorAll('.docs-section')).toHaveLength(1);
  expect(host.querySelector('.docs-section')?.id).toBe(id);
  expect(host.querySelector('h1')?.textContent).toBe(de.sections[id]);
  const ids = Array.from(host.querySelectorAll('[id]')).map(node => node.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(host.querySelector('.dw-notice')).toBeNull();
});

test.each(['#data-binding-render', '#element-text', '#quick-start--heading-1'])('legacy or subsection target %s is present and drives the contents', hash => {
  render(hash);
  expect(document.getElementById(hash.slice(1))).not.toBeNull();
  expect(host.querySelector('.dw-notice')).toBeNull();
  expect(host.querySelectorAll('.dw-contents li a').length).toBeGreaterThan(0);
});

test.each(referenceSearch.entries)('indexed reference $target reaches a mounted target', entry => {
  render(`${entry.revealReference ? '?docsReference=1' : ''}#${entry.target}`);
  expect(document.getElementById(entry.target)).not.toBeNull();
  expect(host.querySelector<HTMLDetailsElement>('.dw-reference')?.open).toBe(true);
  expect(host.querySelector('.docs-reference-body')).not.toBeNull();
  expect(host.querySelector('.dw-notice')).toBeNull();
});

test.each(['#%E0%A4%A', '#missing', '#element-nonexistent'])('invalid target %s offers recovery instead of crashing', hash => {
  render(hash);
  expect(host.querySelector('[role="status"]')?.textContent).toContain(de.workspace.unknownTarget);
  click(host.querySelector('[role="status"] a'));
  expect(host.querySelector('.dw-notice')).toBeNull();
  expect(host.querySelector('h1')?.textContent).toBe(de.workspace.title);
});

test('article navigation, Back and Forward restore content and the active link', () => {
  render('#quick-start');
  click(host.querySelector('.dw-left a[href="/docs#data-binding"]'));
  expect(host.querySelector('.docs-section')?.id).toBe('data-binding');
  expect(host.querySelector('.dw-left [aria-current="page"]')?.getAttribute('href')).toBe('/docs#data-binding');
  click(button('Back test'));
  expect(host.querySelector('.docs-section')?.id).toBe('quick-start');
  click(button('Forward test'));
  expect(host.querySelector('.docs-section')?.id).toBe('data-binding');
});

test('topic branches can collapse and re-open without navigating away', () => {
  render('#quick-start');
  const toggle = button(de.workspace.groups.start.title)!;
  click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(host.querySelector('.dw-left a[href="/docs#quick-start"]')).toBeNull();
  expect(host.querySelector('.docs-section')?.id).toBe('quick-start');
  click(toggle);
  expect(host.querySelector('.dw-left a[href="/docs#quick-start"]')).not.toBeNull();
});

test('drawer traps focus, closes on Escape and returns focus; skip link preserves the article', () => {
  render('#quick-start');
  const opener = host.querySelector<HTMLButtonElement>('.dw-mobile-bar button')!;
  opener.focus(); click(opener);
  const dialog = host.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(document.body.style.overflow).toBe('hidden');
  const links = dialog.querySelectorAll('a');
  const last = links[links.length - 1]; last.focus();
  act(() => last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })));
  expect(document.activeElement).toBe(dialog.querySelector('button'));
  act(() => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(host.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(opener);
  expect(document.body.style.overflow).toBe('');
  click(host.querySelector('.dw-skip'));
  expect(document.activeElement?.id).toBe('documentation-content');
  expect(host.querySelector('.docs-section')?.id).toBe('quick-start');
});


test('C# names remain isolated left-to-right in RTL documentation without changing copyable text', () => {
  const text = 'المصدر C# و C# Model و C# PDF';
  act(() => root.render(<div dir="rtl"><DocsText>{text}</DocsText></div>));
  expect(host.textContent).toBe(text);
  expect(Array.from(host.querySelectorAll('bdi')).map(node => [node.textContent, node.dir])).toEqual([
    ['C#', 'ltr'], ['C# Model', 'ltr'], ['C# PDF', 'ltr'],
  ]);
});

test('handbook cards have topic-specific accessible names and safe new-tab links without extra outline headings', () => {
  render('#editor-overview--guide-1');
  const cards = host.querySelectorAll<HTMLAnchorElement>('.dw-handbook-card');
  expect(cards).toHaveLength(3);
  cards.forEach((card, index) => {
    const title = de.articles['editor-overview'].parts[index].title;
    expect(card.querySelector('strong')?.textContent).toBe(title);
    expect(card.textContent).toContain(de.article.handbookDescription);
    expect(card.querySelector('.dw-handbook-action')?.textContent).toContain(de.article.handbookOpen);
    expect(card.getAttribute('aria-label')).toContain(title);
    expect(card.getAttribute('aria-label')).toContain('neuen Tab');
    expect(card.target).toBe('_blank');
    expect(card.rel).toBe('noopener noreferrer');
    expect(new URL(card.href).searchParams.get('lang')).toBe('de');
    expect(new URL(card.href).hash).toBe(`#handbook-editor-overview--guide-${index + 1}`);
    expect(card.querySelector('button, h3, h4')).toBeNull();
  });
});
