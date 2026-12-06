/** @jest-environment jsdom */
import { act } from 'react';
import { serialize, deserialize } from 'node:v8';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { ElementExample, documentationExample } from '@/features/docs/ElementReference';
import DocsCode from '@/features/docs/DocsCode';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions } from '@/auth/designerPermissions';
import { DEFAULT_PAGE_SETTINGS, useEditorStore } from '@/store';
import ExportService from '@/services/ExportService';
import docs from '@/locales/de/docs.json';

globalThis.structuredClone = <T,>(value: T): T => deserialize(serialize(value));

jest.mock('@/auth/DesignerAuthGate', () => ({ useOptionalDesignerAuth: jest.fn() }));
jest.mock('@/services/ExportService', () => ({ __esModule: true, default: { renderDesignPdfBlob: jest.fn() } }));
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const i18n = createInstance();
const auth = useOptionalDesignerAuth as jest.Mock;
const renderPdf = ExportService.renderDesignPdfBlob as jest.Mock;
let host: HTMLDivElement, root: Root;
let write: jest.Mock, createUrl: jest.Mock, revokeUrl: jest.Mock;
const text = ELEMENT_CATALOG.find(doc => doc.type === 'text')!;
const allPermissions = [designerPermissions.pdfAccess, designerPermissions.pdfCreate, designerPermissions.pdfEdit, designerPermissions.pdfExport];
const user = (permissions = allPermissions, accountCapabilities = ['export.pdf']) => ({ user: { permissions, accountCapabilities } });
beforeAll(async () => { await i18n.init({ lng: 'de', resources: { de: { docs } }, interpolation: { escapeValue: false } }); });
beforeEach(() => {
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  auth.mockReturnValue(user()); renderPdf.mockReset();
  write = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
  createUrl = jest.fn(() => 'blob:docs-test'); revokeUrl = jest.fn();
  URL.createObjectURL = createUrl; URL.revokeObjectURL = revokeUrl;
  useEditorStore.setState({ currentTemplate: null, pageSettings: structuredClone(DEFAULT_PAGE_SETTINGS), jsonData: {}, backgroundPdf: null });
});
afterEach(() => { act(() => root.unmount()); host.remove(); jest.clearAllMocks(); });
function show(type = 'text') {
  const doc = ELEMENT_CATALOG.find(item => item.type === type)!;
  act(() => root.render(<I18nextProvider i18n={i18n}><MemoryRouter><ElementExample key={type} doc={doc} /></MemoryRouter></I18nextProvider>));
}
function button(label: string) { return Array.from(document.querySelectorAll('button')).find(node => node.textContent === label)!; }
async function click(label: string) { await act(async () => { button(label).click(); }); }

test('reading and switching examples does not change the document or issue a render request', async () => {
  const existing = documentationExample(text, 'Existing').template;
  useEditorStore.setState({ currentTemplate: existing });
  show(); await click('JSON');
  const json = JSON.parse(host.querySelector('pre code')!.textContent!);
  expect(json.pages[0].elements[0]).toEqual(text.example);
  expect(useEditorStore.getState().currentTemplate).toBe(existing);
  expect(renderPdf).not.toHaveBeenCalled();
  expect(host.querySelector('pre')?.dir).toBe('ltr');
});

test('copy failure is visible and can be retried', async () => {
  show(); await click('JSON'); write.mockRejectedValueOnce(new Error('clipboard denied'));
  await click(docs.copy);
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(docs.examples.copyFailed);
  await click(docs.copy);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(docs.copied);
  expect(write).toHaveBeenLastCalledWith(host.querySelector('pre code')?.textContent);
});

test('technical tab names keep their left-to-right order in an RTL document', () => {
  document.documentElement.dir = 'rtl';
  try {
    show();
    const labels = Array.from(host.querySelectorAll('[role="tab"] bdi'));
    expect(labels.map(node => node.textContent)).toEqual(['JSON', 'C#']);
    expect(labels.every(node => node.getAttribute('dir') === 'ltr')).toBe(true);
  } finally { document.documentElement.dir = ''; }
});

test('elements without a C# equivalent do not offer a C# tab', () => {
  const doc = ELEMENT_CATALOG.find(item => !item.csharpExample)!;
  show(doc.type);
  expect(Array.from(host.querySelectorAll('[role="tab"]')).some(node => node.textContent === 'C#')).toBe(false);
});

test('opening can be cancelled without losing the original document', async () => {
  const existing = documentationExample(text, 'Keep this work').template;
  useEditorStore.setState({ currentTemplate: existing, jsonData: { secret: 'local-test' } });
  show(); await click(docs.examples.open);
  expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
  const descriptionId = document.querySelector('[role="alertdialog"]')?.getAttribute('aria-describedby');
  expect(document.getElementById(descriptionId!)?.textContent).toContain('Keep this work');
  expect(host.hasAttribute('inert')).toBe(true);
  await click(docs.examples.cancel);
  expect(host.hasAttribute('inert')).toBe(false);
  expect(useEditorStore.getState().currentTemplate).toBe(existing);
  expect(useEditorStore.getState().jsonData).toEqual({ secret: 'local-test' });
});

test('confirmed opening resets document settings and data, retaining an undo entry for local work', async () => {
  const existing = documentationExample(text, 'Old').template;
  useEditorStore.setState({ currentTemplate: existing, jsonData: { old: 1 }, generatedCode: 'old code', documentMode: 'word',
    pageSettings: { ...structuredClone(DEFAULT_PAGE_SETTINGS), width: 999, dataSource: { source: 'old' } as never } });
  show(); await click(docs.examples.open); await click(docs.examples.replace);
  const state = useEditorStore.getState();
  expect(state.currentTemplate?.name).not.toBe('Old');
  expect(state.currentTemplate?.persistence).toBeUndefined();
  expect(state.currentTemplate?.pages[0].elements[0]).toEqual(text.example);
  expect(state.pageSettings.width).toBe(595); expect(state.pageSettings.dataSource).toBeUndefined();
  expect(state.documentMode).toBe('pdf'); expect(state.jsonData).toEqual({}); expect(state.generatedCode).toBe('');
  expect(state.undoStack).toHaveLength(1);
});

test('a role or account denial disables preview and opening without issuing requests', () => {
  auth.mockReturnValue(user([], [])); show();
  expect(button(docs.examples.open).disabled).toBe(true);
  expect(button(docs.elementCard.renderPreview).disabled).toBe(true);
  expect(renderPdf).not.toHaveBeenCalled();
});

test('account PDF export denial blocks preview even when the role permits export', () => {
  auth.mockReturnValue(user(allPermissions, [])); show();
  expect(button(docs.elementCard.renderPreview).disabled).toBe(true);
  expect(button(docs.examples.open).disabled).toBe(false);
});

test('permission is rechecked when confirming replacement', async () => {
  const existing = documentationExample(text, 'Preserve').template;
  useEditorStore.setState({ currentTemplate: existing });
  show(); await click(docs.examples.open);
  auth.mockReturnValue(user([], [])); show(); await click(docs.examples.replace);
  expect(useEditorStore.getState().currentTemplate).toBe(existing);
});

test('preview uses a cancellable request, isolated sample data and revokes its object URL', async () => {
  renderPdf.mockResolvedValue(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
  show(); await click(docs.elementCard.renderPreview);
  expect(renderPdf.mock.calls[0][0].data).toEqual({});
  expect(renderPdf.mock.calls[0][5]).toBeInstanceOf(AbortSignal);
  expect(host.querySelector('iframe')?.getAttribute('src')).toBe('blob:docs-test');
  show('circle');
  expect(revokeUrl).toHaveBeenCalledWith('blob:docs-test');
});

test('late preview responses cannot create a URL after the element is changed', async () => {
  let resolve!: (blob: Blob) => void;
  renderPdf.mockReturnValue(new Promise<Blob>(yes => { resolve = yes; }));
  show(); await click(docs.elementCard.renderPreview);
  const signal = renderPdf.mock.calls[0][5] as AbortSignal;
  show('circle'); expect(signal.aborted).toBe(true);
  await act(async () => { resolve(new Blob(['%PDF-1.7'])); });
  expect(createUrl).not.toHaveBeenCalled(); expect(host.querySelector('iframe')).toBeNull();
});

test('server permission failures are shown without internal exception details', async () => {
  renderPdf.mockRejectedValue(Object.assign(new Error('internal diagnostic'), { status: 403 }));
  show(); await click(docs.elementCard.renderPreview);
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(docs.examples.previewDenied);
  expect(host.textContent).not.toContain('internal diagnostic');
});

test('image examples are self-contained without changing the shared catalog', () => {
  const doc = ELEMENT_CATALOG.find(item => item.type === 'image')!;
  const old = structuredClone(doc.example);
  expect(documentationExample(doc, 'Image').element.content).toMatch(/^data:image\/png;base64,/);
  expect(doc.example).toEqual(old);
});

test('a clipboard promise resolving after unmount is ignored', async () => {
  let resolve!: () => void;
  write.mockReturnValue(new Promise<void>(yes => { resolve = yes; }));
  act(() => root.render(<I18nextProvider i18n={i18n}><DocsCode>{'example'}</DocsCode></I18nextProvider>));
  await click(docs.copy); act(() => root.render(<div>Other article</div>));
  await act(async () => { resolve(); });
  expect(host.textContent).toBe('Other article');
});
