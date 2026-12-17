import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '@/store';
import { getTemplateElementsLocalized, getTemplatePagesLocalized } from '@/data/templateContent.i18n';
import { OVERRIDES_BY_LOCALE } from '@/data/templateOverrides';
import type { TemplateDefinition } from '@/data/templates';
import type { Page, PageSettings, SimpleElement } from '@/types';
import ExportService from '@/services/ExportService';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { formatCapability, hasAccountCapability } from '@/auth/designerPermissions';

export function createStarterElements(template: TemplateDefinition): SimpleElement[] {
  const now = Date.now();
  const isFormTemplate = ['invoice', 'receipt', 'certificate', 'letter'].includes(template.category);

  const baseElements: SimpleElement[] = [
    {
      id: `title-${now}`,
      type: 'text',
      x: 72,
      y: 72,
      width: 360,
      height: 54,
      content: template.name,
      style: { fontSize: 24, color: '#101828', fontWeight: 'bold' }
    },
    {
      id: `intro-${now}`,
      type: 'richtext',
      x: 72,
      y: 138,
      width: 420,
      height: 86,
      htmlContent: `<p><strong>${template.category.toUpperCase()}</strong></p><p>${template.description}</p>`
    },
    {
      id: `signature-${now}`,
      type: 'signature',
      x: 72,
      y: 660,
      width: 300,
      height: 96,
      signatureLabel: 'Signature'
    }
  ];

  if (!isFormTemplate) return baseElements;

  return [
    ...baseElements,
    {
      id: `field-name-${now}`,
      type: 'field',
      x: 72,
      y: 260,
      width: 300,
      height: 64,
      fieldLabel: 'Full name',
      fieldName: 'full_name',
      required: true
    },
    {
      id: `field-email-${now}`,
      type: 'field',
      x: 72,
      y: 348,
      width: 300,
      height: 64,
      fieldLabel: 'Email address',
      fieldName: 'email',
      required: true
    },
    {
      id: `checkbox-${now}`,
      type: 'checkbox',
      x: 72,
      y: 442,
      width: 320,
      height: 44,
      fieldLabel: 'I confirm the information is correct',
      fieldName: 'confirmation',
      required: false
    }
  ];
}

/** The pages a catalog template opens with: multi-page content, single-page content, or a starter page. */
export function resolveTemplatePages(def: TemplateDefinition, locale: string): Page[] {
  const multiPages = getTemplatePagesLocalized(def.id, locale);
  if (multiPages) return multiPages;
  const specificElements = getTemplateElementsLocalized(def.id, locale);
  const elements = specificElements.length > 0 ? specificElements : createStarterElements(def);
  return [{ id: 'page-1', elements }];
}

/** Language of the content a template opens with: the interface language when translated, else English. */
export function templateContentLanguage(def: TemplateDefinition, locale: string): string {
  if (def.direction === 'rtl') return 'ar';
  const language = locale.split('-')[0];
  const overrides = OVERRIDES_BY_LOCALE[language];
  return overrides?.elements?.[def.id] || overrides?.pages?.[def.id] ? language : 'en';
}

/**
 * Page settings a catalog template opens with, starting from the defaults. A preset export profile
 * also sets the document title and language that PDF/UA-1 needs; both stay editable.
 */
export function templatePageSettings(def: TemplateDefinition, locale: string, title: string): Partial<PageSettings> {
  const settings: Partial<PageSettings> = {};
  if (def.format === 'widescreen' && def.pageWidth && def.pageHeight) {
    // Presentation/widescreen templates use pixel units and hide margin guides.
    Object.assign(settings, { width: def.pageWidth, height: def.pageHeight, orientation: 'landscape', unit: 'px', showMarginGuide: false });
  } else if (def.pageWidth && def.pageHeight) {
    Object.assign(settings, { width: def.pageWidth, height: def.pageHeight });
  }
  const preset = def.pageSettings;
  if (preset?.complianceProfile || preset?.accessibilityProfile) {
    if (preset.complianceProfile) settings.complianceProfile = preset.complianceProfile;
    if (preset.accessibilityProfile) settings.accessibilityProfile = preset.accessibilityProfile;
    settings.systemLanguage = templateContentLanguage(def, locale);
    settings.metadata = { title, author: '', subject: '', keywords: '' };
    if (preset.accessibilityProfile === 'PdfUa1') {
      settings.exportDefaults = { quality: 'printer', embedFonts: true, compressImages: true, accessibilityTagged: true };
    }
  }
  return settings;
}

export function useTemplateLoader() {
  const auth = useOptionalDesignerAuth();
  const { setCurrentTemplate, updatePageSettings } = useEditorStore();
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const loadTemplate = (def: TemplateDefinition, mode: 'editor' | 'code' = 'editor') => {
    const pages = resolveTemplatePages(def, i18n.language);
    const language = templateContentLanguage(def, i18n.language);
    const title = i18n.t(`template.${def.id}.name`, { ns: 'templates', lng: language, defaultValue: def.name });
    // The preset is applied as page settings below; it is not part of the document itself.
    const { pageSettings: _preset, ...definition } = def;
    setCurrentTemplate({
      ...definition,
      pages,
      sharedElements: [],
      data: {}
    }, templatePageSettings(def, i18n.language, title));
    navigate(mode === 'code' ? '/pdf/create?mode=code' : '/pdf/create');
  };

  const loadBlank = (mode: 'editor' | 'code' = 'editor') => {
    setCurrentTemplate({
      id: `blank-${Date.now()}`,
      name: 'Untitled document',
      category: 'blank',
      description: '',
      pages: [{ id: 'page-1', elements: [] }],
      sharedElements: [],
      data: {}
    });
    navigate(mode === 'code' ? '/pdf/create?mode=code' : '/pdf/create');
  };

  const loadFromFile = async (
    file:         File,
    formatId?:    string,
    pageWidthPt?: number,
    pageHeightPt?: number,
    options: {
      imageOcrLanguages?: string;
      includeImageOcrBackgroundImage?: boolean;
      includeImageOcrDiagnostics?: boolean;
      includeImageOcrDebugOverlay?: boolean;
      enableImageOcrPreprocessing?: boolean;
      imageOcrLowConfidenceThreshold?: number;
      imageOcrLayoutMode?: string;
      markdownAssetBaseUri?: string;
    } = {},
  ): Promise<void> => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (formatId === 'image-analysis') throw new Error('The custom image-analysis importer has been removed. Choose image OCR instead.');
    const capability = formatId === 'image-ocr' ? 'image.ocr' : formatCapability('import', ext);
    if (!hasAccountCapability(auth?.user, capability))
      throw new Error('This import format is not included in your account rights.');
    const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tiff', 'tif'];
    let design: any;
    let imageOcrMeta: any = null;
    let markdownImportMeta: any = null;
    if (formatId === 'image-ocr') {
      const result: any = await ExportService.importImageOcr(
        file,
        pageWidthPt,
        pageHeightPt,
        {
          languages: options.imageOcrLanguages,
          includeBackgroundImage: options.includeImageOcrBackgroundImage,
          includeDiagnostics: options.includeImageOcrDiagnostics,
          includeDebugOverlay: options.includeImageOcrDebugOverlay,
          enablePreprocessing: options.enableImageOcrPreprocessing,
          lowConfidenceThreshold: options.imageOcrLowConfidenceThreshold,
          layoutMode: options.imageOcrLayoutMode,
        },
      );
      if (result?.design) {
        design = result.design;
        imageOcrMeta = {
          diagnostics: result.diagnostics,
          warnings: result.warnings,
          ocrPages: result.ocrPages,
          debugOverlay: result.debugOverlay,
          importedAt: new Date().toISOString(),
        };
      } else {
        design = result;
      }
    }
    else if (ext === 'pdf')             design = await ExportService.importPdf(file);
    else if (ext === 'doc')             design = await ExportService.importDoc(file);
    else if (ext === 'docx')            design = await ExportService.importDocx(file);
    else if (ext === 'odt')             design = await ExportService.importOdt(file);
    else if (ext === 'md' || ext === 'markdown') {
      design = await ExportService.importMarkdown(file, options.markdownAssetBaseUri);
      if (Array.isArray(design?.importDiagnostics) && design.importDiagnostics.length > 0) {
        markdownImportMeta = {
          diagnostics: design.importDiagnostics,
          assetBaseUri: options.markdownAssetBaseUri?.trim() || null,
          importedAt: new Date().toISOString(),
        };
      }
    }
    else if (ext === 'svg')             design = await ExportService.importSvg(file);
    else if (ext === 'pptx')            design = await ExportService.importPptx(file);
    else if (imageExts.includes(ext))   design = await ExportService.importImage(file);
    else throw new Error(`Unsupported file type: .${ext}`);

    const pages = design.pages ?? [{ id: 'page-1', elements: [] }];
    const pagesWithOcrDebugOverlay = imageOcrMeta?.debugOverlay && design.pageSettings?.width && design.pageSettings?.height
      ? [
          ...pages,
          {
            id: 'image-ocr-debug-overlay',
            elements: [
              {
                id: `image-ocr-debug-overlay-${Date.now()}`,
                type: 'image',
                x: 0,
                y: 0,
                width: design.pageSettings.width,
                height: design.pageSettings.height,
                content: imageOcrMeta.debugOverlay,
                fitMode: 'fill',
                locked: true,
                style: { imageOcrType: 'debug-overlay' },
              },
            ],
          },
        ]
      : pages;

    setCurrentTemplate({
      id: design.id ?? `import-${Date.now()}`,
      name: design.name ?? file.name.replace(/\.[^.]+$/, ''),
      category: 'imported',
      description: `Imported from ${ext.toUpperCase()}`,
      pages: pagesWithOcrDebugOverlay,
      sharedElements: design.sharedElements ?? [],
      sharedLayerTree: design.sharedLayerTree,
      data: {
        ...(imageOcrMeta ? { imageOcr: imageOcrMeta } : {}),
        ...(markdownImportMeta ? { markdownImport: markdownImportMeta } : {}),
      },
    });
    // Apply page dimensions returned by the backend so the canvas matches the import
    if (design.pageSettings?.width && design.pageSettings?.height) {
      updatePageSettings({
        width:       design.pageSettings.width,
        height:      design.pageSettings.height,
        orientation: design.pageSettings.orientation ?? 'portrait',
      });
    }
    navigate('/pdf/create');
  };

  /** Opens a design that was already imported (for example after the PDF import review step). */
  const openImportedDesign = (design: any, fileName: string, extraData: Record<string, unknown> = {}, pageIndex = 0) => {
    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    setCurrentTemplate({
      id: design.id ?? `import-${Date.now()}`,
      name: design.name ?? fileName.replace(/\.[^.]+$/, ''),
      category: 'imported',
      description: `Imported from ${ext.toUpperCase()}`,
      pages: design.pages?.length ? design.pages : [{ id: 'page-1', elements: [] }],
      sharedElements: design.sharedElements ?? [],
      sharedLayerTree: design.sharedLayerTree,
      data: extraData,
    });
    if (design.pageSettings?.width && design.pageSettings?.height) {
      updatePageSettings({
        width:       design.pageSettings.width,
        height:      design.pageSettings.height,
        orientation: design.pageSettings.orientation ?? 'portrait',
      });
    }
    if (pageIndex > 0) useEditorStore.setState({ currentPageIndex: pageIndex });
    navigate('/pdf/create');
  };

  return { loadTemplate, loadBlank, loadFromFile, openImportedDesign };
}
