/**
 * @jest-environment jsdom
 */
import { TEMPLATES } from '@/data/templates';
import { PDF_TRUST_TEMPLATE_IDS, pdfTrustTemplateElements, type PdfTrustLocale } from '@/data/pdfTrustTemplates';
import {
  activeFilterCount,
  EMPTY_FILTER,
  exportProfilesOf,
  filterCatalog,
  groupOf,
  templateFacts,
  type CatalogEntry,
} from '@/features/templates/catalog';
import { resolveTemplatePages, templateContentLanguage, templatePageSettings } from '@/hooks/useTemplateLoader';
import { validateDesignerAccessibility } from '@/accessibility/designerAccessibility';
import { validatePdfTrustSettings } from '@/utils/pdfTrustValidation';
import { DEFAULT_PAGE_SETTINGS, normalizePageSettings, useEditorStore, type Template } from '@/store';

const LOCALES: PdfTrustLocale[] = ['en', 'de', 'fr', 'es', 'it', 'ar'];
const archive = TEMPLATES.find(template => template.id === 'report-pdf-a-archive')!;
const accessible = TEMPLATES.find(template => template.id === 'report-pdf-ua-accessible')!;
const entries: CatalogEntry[] = TEMPLATES.map(template => ({
  template,
  name: template.name,
  description: template.description,
  group: groupOf(template.category),
}));
const none = new Set<string>();

const asTemplate = (id: string, name: string): Template => ({
  id, name, category: 'report', description: '', pages: [{ id: 'page-1', elements: [] }], sharedElements: [], data: {},
});

describe('PDF Trust starter templates', () => {
  test('both templates sit in the reports group and preset exactly one profile', () => {
    expect(archive).toBeDefined();
    expect(accessible).toBeDefined();
    expect(groupOf(archive.category)).toBe('reports');
    expect(groupOf(accessible.category)).toBe('reports');
    expect(exportProfilesOf(archive)).toEqual(['PdfA2B']);
    expect(exportProfilesOf(accessible)).toEqual(['PdfUa1']);
    expect(TEMPLATES.filter(template => exportProfilesOf(template).length > 0).map(template => template.id))
      .toEqual([...PDF_TRUST_TEMPLATE_IDS]);
  });

  test('content exists in all six designer languages with the same structure', () => {
    for (const template of [archive, accessible]) {
      expect(templateFacts(template).languages.sort()).toEqual([...LOCALES].sort());
      const english = resolveTemplatePages(template, 'en')[0].elements;
      for (const locale of LOCALES) {
        const localized = resolveTemplatePages(template, locale)[0].elements;
        expect(localized.map(element => element.type)).toEqual(english.map(element => element.type));
        expect(templateContentLanguage(template, locale)).toBe(locale);
      }
    }
    const arabic = resolveTemplatePages(accessible, 'ar')[0].elements.filter(element => element.type === 'text');
    expect(arabic.every(element => element.textDirection === 'rtl' && element.language === 'ar')).toBe(true);
  });

  test('the export profile filter and translated keywords find the templates', () => {
    const pdfUa = filterCatalog(entries, { ...EMPTY_FILTER, profiles: ['PdfUa1'] }, none);
    expect(pdfUa.map(entry => entry.template.id)).toEqual(['report-pdf-ua-accessible']);
    const both = filterCatalog(entries, { ...EMPTY_FILTER, profiles: ['PdfA2B', 'PdfUa1'] }, none);
    expect(both).toHaveLength(2);
    expect(activeFilterCount({ ...EMPTY_FILTER, profiles: ['PdfA2B', 'PdfUa1'] })).toBe(2);
    expect(filterCatalog(entries, { ...EMPTY_FILTER, query: 'pdf trust' }, none)).toHaveLength(2);

    const german = entries.map(entry => entry.template.id === archive.id
      ? { ...entry, keywords: 'PDF Trust Archivierung Langzeitarchivierung' }
      : entry);
    expect(filterCatalog(german, { ...EMPTY_FILTER, query: 'Archivierung' }, none).map(entry => entry.template.id))
      .toEqual(['report-pdf-a-archive']);
  });

  test('opening a template sets its profile, title and content language', () => {
    const settings = normalizePageSettings(templatePageSettings(accessible, 'de', 'Barrierefreier Kurzbericht'));
    expect(settings.accessibilityProfile).toBe('PdfUa1');
    expect(settings.complianceProfile).toBeUndefined();
    expect(settings.systemLanguage).toBe('de');
    expect(settings.metadata.title).toBe('Barrierefreier Kurzbericht');
    expect(settings.exportDefaults.accessibilityTagged).toBe(true);

    const archiveSettings = normalizePageSettings(templatePageSettings(archive, 'fr', 'Rapport d’archivage'));
    expect(archiveSettings.complianceProfile).toBe('PdfA2B');
    expect(archiveSettings.accessibilityProfile).toBeUndefined();
    expect(archiveSettings.encryption).toBeUndefined();
    expect(validatePdfTrustSettings(archiveSettings)).toEqual([]);

    const plain = TEMPLATES.find(template => template.id === 'report-executive')!;
    expect(templatePageSettings(plain, 'de', 'Executive Report')).toEqual({});
  });

  test.each(LOCALES)('the PDF/UA template passes the Designer preflight in %s', (locale) => {
    const elements = pdfTrustTemplateElements('report-pdf-ua-accessible', locale);
    const settings = normalizePageSettings(templatePageSettings(accessible, locale, 'Title'));
    expect(validateDesignerAccessibility({ name: 'Title' }, [{ id: 'page-1', elements }], [], settings)).toEqual([]);
    const figure = elements.find(element => element.type === 'image')!;
    expect(figure.accessibility).toMatchObject({ role: 'Figure' });
    expect(figure.accessibility?.alternateText?.length).toBeGreaterThan(20);
    expect(elements.filter(element => element.accessibility?.role === 'H1')).toHaveLength(1);
  });

  test('the preflight reports a missing alternative text', () => {
    const elements = pdfTrustTemplateElements('report-pdf-ua-accessible', 'en').map(element => element.type === 'image'
      ? { ...element, accessibility: { ...element.accessibility!, alternateText: '' } }
      : element);
    const settings = normalizePageSettings(templatePageSettings(accessible, 'en', 'Title'));
    expect(validateDesignerAccessibility({ name: 'Title' }, [{ id: 'page-1', elements }], [], settings).map(issue => issue.code))
      .toContain('PVADPDFUA007');
  });
});

describe('opening another document', () => {
  test('does not carry profiles, protection or metadata over to the next template', () => {
    const store = useEditorStore.getState();
    store.setCurrentTemplate(asTemplate('ua', 'Accessible'), templatePageSettings(accessible, 'en', 'Accessible'));
    useEditorStore.getState().updatePageSettings({
      complianceProfile: 'PdfA2B',
      encryption: { enabled: true, algorithm: 'Aes256', userPassword: 'synthetic', ownerPassword: 'synthetic-owner', permissions: {} } as never,
      metadata: { title: 'Old title', author: 'Someone', subject: '', keywords: '' },
    });
    expect(useEditorStore.getState().pageSettings.accessibilityProfile).toBe('PdfUa1');

    useEditorStore.getState().setCurrentTemplate(asTemplate('plain', 'Plain report'));
    const next = useEditorStore.getState().pageSettings;
    expect(next).toEqual(DEFAULT_PAGE_SETTINGS);
    expect(next.accessibilityProfile).toBeUndefined();
    expect(next.complianceProfile).toBeUndefined();
    expect(next.encryption).toBeUndefined();
    expect(next.metadata.title).toBe('');
    expect(useEditorStore.getState().undoStack).toEqual([]);
  });
});
