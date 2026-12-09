import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '@/store';
import { getTemplateElementsLocalized, getTemplatePagesLocalized } from '@/data/templateContent.i18n';
import type { TemplateDefinition } from '@/data/templates';
import type { Page, SimpleElement } from '@/types';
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

export function useTemplateLoader() {
  const auth = useOptionalDesignerAuth();
  const { setCurrentTemplate, updatePageSettings } = useEditorStore();
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const loadTemplate = (def: TemplateDefinition, mode: 'editor' | 'code' = 'editor') => {
    const pages = resolveTemplatePages(def, i18n.language);
    setCurrentTemplate({
      ...def,
      pages,
      sharedElements: [],
      data: {}
    });
    // For presentation/widescreen templates, apply pixel units and hide margin guides
    if (def.format === 'widescreen' && def.pageWidth && def.pageHeight) {
      updatePageSettings({
        width: def.pageWidth,
        height: def.pageHeight,
        orientation: 'landscape',
        unit: 'px',
        showMarginGuide: false,
      });
    } else if (def.pageWidth && def.pageHeight) {
      updatePageSettings({ width: def.pageWidth, height: def.pageHeight });
    }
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
      includeImageAnalysisDiagnostics?: boolean;
      includeImageAnalysisDebugOverlay?: boolean;
      includeImageAnalysisFallbackLayer?: boolean;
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
    const capability = formatId === 'image-analysis' ? 'image.analysis'
      : formatId === 'image-ocr' ? 'image.ocr' : formatCapability('import', ext);
    if (!hasAccountCapability(auth?.user, capability))
      throw new Error('This import format is not included in your account rights.');
    const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tiff', 'tif'];
    let design: any;
    let imageAnalysisMeta: any = null;
    let imageOcrMeta: any = null;
    let markdownImportMeta: any = null;
    if (formatId === 'image-analysis') {
      const result: any = await ExportService.importImageAnalysis(
        file,
        pageWidthPt,
        pageHeightPt,
        {
          includeDiagnostics: options.includeImageAnalysisDiagnostics,
          includeDebugOverlay: options.includeImageAnalysisDebugOverlay,
          includeFallbackImageLayer: options.includeImageAnalysisFallbackLayer,
        },
      );
      if (result?.design) {
        design = result.design;
        imageAnalysisMeta = {
          diagnostics: result.diagnostics,
          debugOverlay: result.debugOverlay,
        };
      } else {
        design = result;
      }
    }
    else if (formatId === 'image-ocr') {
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
    const pagesWithDebugOverlay = imageAnalysisMeta?.debugOverlay && design.pageSettings?.width && design.pageSettings?.height
      ? [
          ...pages,
          {
            id: 'image-analysis-debug-overlay',
            elements: [
              {
                id: `image-analysis-debug-overlay-${Date.now()}`,
                type: 'image',
                x: 0,
                y: 0,
                width: design.pageSettings.width,
                height: design.pageSettings.height,
                content: imageAnalysisMeta.debugOverlay,
                fitMode: 'fill',
                locked: true,
                style: { imageAnalysisType: 'debug-overlay' },
              },
            ],
          },
        ]
      : pages;
    const pagesWithOcrDebugOverlay = imageOcrMeta?.debugOverlay && design.pageSettings?.width && design.pageSettings?.height
      ? [
          ...pagesWithDebugOverlay,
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
      : pagesWithDebugOverlay;

    setCurrentTemplate({
      id: design.id ?? `import-${Date.now()}`,
      name: design.name ?? file.name.replace(/\.[^.]+$/, ''),
      category: 'imported',
      description: `Imported from ${ext.toUpperCase()}`,
      pages: pagesWithOcrDebugOverlay,
      sharedElements: design.sharedElements ?? [],
      sharedLayerTree: design.sharedLayerTree,
      data: {
        ...(imageAnalysisMeta ? { imageAnalysis: imageAnalysisMeta } : {}),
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
