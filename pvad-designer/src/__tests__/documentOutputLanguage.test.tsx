/**
 * @jest-environment jsdom
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import ExportModal from '@/components/Editor/ExportModal';
import { TEMPLATES } from '@/data/templates';
import { resolveTemplatePages, templatePageSettings } from '@/hooks/useTemplateLoader';
import { ExportService } from '@/services/ExportService';
import { normalizePageSettings, useEditorStore, type PageSettings, type Template } from '@/store';
import { documentOutputLanguage } from '@/utils/documentLanguage';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, options?: { label?: string }) => options?.label ? `${key}:${options.label}` : key }),
}));

const accessible = TEMPLATES.find(template => template.id === 'report-pdf-ua-accessible')!;
const pdfBytes = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37];

/** Opens the PDF/UA template in the given content language, as the catalog's loader does. */
const openTemplate = (locale: 'en' | 'ar', browserLanguage: string) => {
  const { pageSettings: _preset, ...definition } = accessible;
  const pages = resolveTemplatePages(accessible, locale);
  const template: Template = { ...definition, pages, sharedElements: [], data: {} };
  useEditorStore.getState().setCurrentTemplate(template, templatePageSettings(accessible, locale, 'Accessible short report'));
  // The store starts the language tab from the browser; opening a template does not change it.
  useEditorStore.setState({ currentPreviewLanguage: browserLanguage.split('-')[0] });
  return template;
};

type SentPayload = { pageSettings: { systemLanguage: string; targetLanguage: string | null; accessibilityProfile: string } };

describe('Document language on export', () => {
  const originalFetch = global.fetch;
  const originalLanguage = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language')!;
  const originalCreateObjectUrl = URL.createObjectURL;
  const originalRevokeObjectUrl = URL.revokeObjectURL;
  let sent: SentPayload[];

  const setBrowserLanguage = (language: string) =>
    Object.defineProperty(Navigator.prototype, 'language', { configurable: true, get: () => language });

  beforeEach(() => {
    sent = [];
    URL.createObjectURL = jest.fn(() => 'blob:export');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).endsWith('/export/formats')) return { ok: true, json: async () => [] } as Response;
      sent.push(JSON.parse(String(init?.body)));
      return {
        ok: true, status: 200, statusText: 'OK',
        headers: new Headers({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="report.pdf"' }),
        blob: async () => new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
        json: async () => ({}),
      } as Response;
    }) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectUrl;
    URL.revokeObjectURL = originalRevokeObjectUrl;
    Object.defineProperty(Navigator.prototype, 'language', originalLanguage);
    jest.restoreAllMocks();
  });

  test('an explicit export language wins; the language tab only counts in a multilingual document', () => {
    expect(documentOutputLanguage({ systemLanguage: 'en', activeLanguages: [] }, 'de', 'de-DE')).toBe('en');
    expect(documentOutputLanguage({ systemLanguage: 'ar', activeLanguages: [] }, 'fr', 'fr-FR')).toBe('ar');
    expect(documentOutputLanguage({ systemLanguage: 'en', activeLanguages: ['en', 'de'] }, 'de', 'en-US')).toBe('de');
    expect(documentOutputLanguage({ systemLanguage: 'en', activeLanguages: ['en', 'de'] }, 'fr', 'fr-FR')).toBe('en');
    expect(documentOutputLanguage({ systemLanguage: 'en', activeLanguages: ['en', 'de'], targetLanguage: 'de' }, 'en')).toBe('de');
    expect(documentOutputLanguage({ activeLanguages: [] }, null, 'it-IT')).toBe('it-IT');
  });

  // Mirrors CreatePage's export button: normalized settings, language from the shared rule.
  const exportLikeTheEditorButton = async () => {
    const active = useEditorStore.getState();
    const settings = normalizePageSettings(active.pageSettings);
    const targetLanguage = documentOutputLanguage(settings, active.currentPreviewLanguage);
    await ExportService.exportToPDF(active.currentTemplate!, active.currentTemplate!.pages, [], { ...settings, targetLanguage });
  };

  test.each([
    ['en', 'de-DE'],
    ['ar', 'fr-FR'],
  ] as const)('the %s PDF/UA template keeps its language in a %s browser (export button)', async (locale, browser) => {
    setBrowserLanguage(browser);
    openTemplate(locale, browser);
    await exportLikeTheEditorButton();
    expect(sent).toHaveLength(1);
    expect(sent[0].pageSettings).toMatchObject({ systemLanguage: locale, targetLanguage: locale, accessibilityProfile: 'PdfUa1' });
  });

  const renderExportModal = async (template: Template, pageSettings: PageSettings) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    let root!: Root;
    await act(async () => {
      root = createRoot(container);
      root.render(<ExportModal template={template} pages={template.pages} sharedElements={[]} pageSettings={pageSettings} onClose={() => undefined} />);
    });
    const button = [...container.querySelectorAll('button')]
      .find(candidate => candidate.getAttribute('aria-label') === 'export.exportAriaLabel:export.formats.pdf.label')!;
    expect(button).toBeDefined();
    await act(async () => { button.click(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    act(() => root.unmount());
    container.remove();
  };

  test.each([
    ['en', 'de-DE'],
    ['ar', 'fr-FR'],
  ] as const)('the %s PDF/UA template keeps its language in a %s browser (more formats)', async (locale, browser) => {
    setBrowserLanguage(browser);
    const template = openTemplate(locale, browser);
    await renderExportModal(template, useEditorStore.getState().pageSettings);
    expect(sent).toHaveLength(1);
    expect(sent[0].pageSettings).toMatchObject({ systemLanguage: locale, targetLanguage: locale });
  });

  test('a multilingual document exports the language chosen in the language tab', async () => {
    setBrowserLanguage('en-US');
    openTemplate('en', 'en-US');
    useEditorStore.getState().updatePageSettings({ activeLanguages: ['en', 'de'] });
    useEditorStore.setState({ currentPreviewLanguage: 'de' });
    await exportLikeTheEditorButton();
    await renderExportModal(useEditorStore.getState().currentTemplate!, useEditorStore.getState().pageSettings);
    expect(sent.map(payload => payload.pageSettings.targetLanguage)).toEqual(['de', 'de']);
  });

  test('an explicitly chosen export language is kept', async () => {
    setBrowserLanguage('de-DE');
    openTemplate('en', 'de-DE');
    useEditorStore.getState().updatePageSettings({ activeLanguages: ['en', 'de', 'fr'], targetLanguage: 'fr' });
    await exportLikeTheEditorButton();
    expect(sent[0].pageSettings).toMatchObject({ systemLanguage: 'en', targetLanguage: 'fr' });
  });
});
