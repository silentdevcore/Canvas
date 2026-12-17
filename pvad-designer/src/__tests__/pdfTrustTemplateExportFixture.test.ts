/**
 * @jest-environment jsdom
 */
import fs from 'node:fs';
import path from 'node:path';
import { TEMPLATES } from '@/data/templates';
import { PDF_TRUST_TEMPLATE_IDS, type PdfTrustLocale } from '@/data/pdfTrustTemplates';
import { resolveTemplatePages, templatePageSettings } from '@/hooks/useTemplateLoader';
import { ExportService } from '@/services/ExportService';
import { normalizePageSettings } from '@/store';
import type { Template } from '@/types';
import { documentOutputLanguage } from '@/utils/documentLanguage';

// The export payloads of both PDF Trust templates in every language, exactly as the Designer sends them to
// /templates/render-design. PVAD.Api.Tests renders this file with the server exporter (PdfTrustDesignerTemplateExportTests).
// Regenerate after changing a template: PVAD_WRITE_PDF_TRUST_FIXTURE=1 npx jest pdfTrustTemplateExportFixture
const FIXTURE = path.resolve(__dirname, '../../../test-assets/pdf-trust/designer-templates.json');
const LOCALES: PdfTrustLocale[] = ['en', 'de', 'fr', 'es', 'it', 'ar'];
// The document title is the translated template name, as useTemplateLoader sets it.
const titleOf = (templateId: string, locale: string): string =>
  JSON.parse(fs.readFileSync(path.resolve(__dirname, `../locales/${locale}/templates.json`), 'utf8')).template[templateId].name;

function buildFixture() {
  const cases = PDF_TRUST_TEMPLATE_IDS.flatMap(templateId => LOCALES.map(locale => {
    const definition = TEMPLATES.find(template => template.id === templateId)!;
    const { pageSettings: _preset, ...definitionWithoutPreset } = definition;
    const template = { ...definitionWithoutPreset, data: {} } as Template;
    const pages = resolveTemplatePages(definition, locale);
    const settings = normalizePageSettings(templatePageSettings(definition, locale, titleOf(templateId, locale)));
    // As the export button sends it from a browser whose language differs from the content (German, else French).
    const targetLanguage = documentOutputLanguage(settings, locale === 'de' ? 'fr' : 'de');
    return {
      templateId,
      locale,
      design: ExportService.buildDesignPayload(template, pages, [], { ...settings, targetLanguage }),
    };
  }));
  return `${JSON.stringify({ generatedBy: 'pvad-designer/src/__tests__/pdfTrustTemplateExportFixture.test.ts', cases }, null, 2)}\n`;
}

describe('PDF Trust template export fixture', () => {
  beforeEach(() => { jest.spyOn(Date, 'now').mockReturnValue(1797465600000); });
  afterEach(() => { jest.restoreAllMocks(); });

  test('matches the current templates', () => {
    const current = buildFixture();
    if (process.env.PVAD_WRITE_PDF_TRUST_FIXTURE === '1') fs.writeFileSync(FIXTURE, current);
    expect(fs.readFileSync(FIXTURE, 'utf8')).toBe(current);
  });
});
