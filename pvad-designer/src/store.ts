import { editSelection, type SelectionAction } from '@/utils/multiSelection';
import { applyLayerAction as mutateLayers, reconcileLayerTree, layerFlags, type LayerAction } from '@/utils/layerOperations';
import { remapLayerTree, validateDocumentLayers } from '@/utils/layerTree';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SimpleElement, ElementType, LayerDirection, PageSettings, PageLayoutSettings, Page, Template as BaseTemplate, LocalizedProperty, TemplateEInvoiceState } from '@/types';
import { effectivePageSettings, materializePageLayout } from '@/utils/pageLayout';

export type { ElementType, SimpleElement };

export interface Template extends BaseTemplate {
  pages: Page[];
  sharedElements: SimpleElement[];  // header/footer elements visible on every page
  data: Record<string, any>;
}

export { PageSettings };

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  width: 595,
  height: 842,
  orientation: 'portrait',
  backgroundColor: '#ffffff',
  backgroundImage: '',
  backgroundImageFit: 'cover',
  margins: { top: 48, right: 48, bottom: 48, left: 48 },
  headerEnabled: false,
  headerHeight: 60,
  headerFirstPageDifferent: false,
  headerOddEvenDifferent: false,
  footerEnabled: false,
  footerHeight: 40,
  footerFirstPageDifferent: false,
  footerOddEvenDifferent: false,
  bleedSize: 0,
  gridVisible: true,
  snapToGrid: false,
  gridSize: 24,
  unit: 'px',
  showMarginGuide: true,
  showSafeArea: false,
  pagination: {
    autoBreaks: true,
    repeatTableHeader: true,
    keepWithNext: true,
    sectionStartBehavior: 'continue',
    orphanLines: 2,
    widowLines: 2,
  },
  metadata: { title: '', author: '', subject: '', keywords: '' },
  pageNumbering: {
    enabled: false,
    format: 'pageOfTotal',
    startNumber: 1,
    prefix: '',
    suffix: '',
    showOnFirstPage: true,
    placement: 'bottom-center',
  },
  globalWatermark: {
    enabled: false,
    mode: 'text',
    content: '',
    opacity: 0.18,
    rotation: -24,
    scale: 1,
    pageScope: 'all',
    pageRange: '',
    color: '#64748b',
    fontSize: 42,
  },
  cropMarks: false,
  exportDefaults: {
    quality: 'printer',
    embedFonts: true,
    compressImages: true,
    accessibilityTagged: false,
  },
  namedStyles: [],
  customProperties: [],
  trackChanges: false,
  activeLanguages: [],
  localizedProperties: [],
};

export function normalizePageSettings(settings: Partial<PageSettings> | null = {}): PageSettings {
  settings ??= {};
  return {
    ...DEFAULT_PAGE_SETTINGS,
    ...settings,
    margins:         { ...DEFAULT_PAGE_SETTINGS.margins,         ...(settings.margins         ?? {}) },
    metadata:        { ...DEFAULT_PAGE_SETTINGS.metadata,        ...(settings.metadata        ?? {}) },
    pageNumbering:   { ...DEFAULT_PAGE_SETTINGS.pageNumbering,   ...(settings.pageNumbering   ?? {}) },
    globalWatermark: { ...DEFAULT_PAGE_SETTINGS.globalWatermark, ...(settings.globalWatermark ?? {}) },
    exportDefaults:  { ...DEFAULT_PAGE_SETTINGS.exportDefaults,  ...(settings.exportDefaults  ?? {}) },
    pagination:      { ...DEFAULT_PAGE_SETTINGS.pagination,      ...(settings.pagination      ?? {}) },
  };
}

interface EditorState {
  templates: Template[];
  currentTemplate: Template | null;
  currentPageIndex: number;
  selectedElementId: string | null;
  jsonData: Record<string, any>;
  generatedCode: string;
  backgroundPdf: File | null;
  pageSettings: PageSettings;
  settingsModifiedSinceExport: boolean;
  helpModalOpen: boolean;
  setHelpModalOpen: (open: boolean) => void;
  documentMode: 'pdf' | 'word';
  setDocumentMode: (mode: 'pdf' | 'word') => void;
  // Current preview language (ephemeral — not persisted)
  currentPreviewLanguage: string;
  setCurrentPreviewLanguage: (lang: string) => void;
  /** Show sample values (and use them for preview and export) or the placeholders themselves. */
  dataView: 'values' | 'placeholders';
  setDataView: (view: 'values' | 'placeholders') => void;
  // Localized property helpers
  upsertLocalizedProperty: (prop: LocalizedProperty) => void;
  deleteLocalizedProperty: (key: string) => void;
  // Undo/redo (not persisted)
  undoStack: EditorHistoryEntry[];
  redoStack: EditorHistoryEntry[];
  editSelectedElements: (ids: string[], action: SelectionAction) => number;
  setPageGuides: (pageId: string, guides: import('@/types').PageGuide[]) => void;
  applyLayerAction: (scope: string | null, action: LayerAction) => string;
  snapshotHistory: (label?: string) => void;
  goToHistory: (index: number) => void;
  undo: () => void;
  redo: () => void;
  addTemplate: (template: Template) => void;
  /**
   * Opens another document. Page settings start from the defaults (plus the given values) so profiles,
   * protection and metadata of the previous document never carry over.
   */
  setCurrentTemplate: (template: Template | null, pageSettings?: Partial<PageSettings>) => void;
  openProject: (template: Template, pageSettings: PageSettings) => void;
  addElement: (element: SimpleElement) => void;
  insertElements: (elements: SimpleElement[]) => void;
  updateElement: (id: string, updates: Partial<SimpleElement>, recordHistory?: boolean) => void;
  deleteElement: (id: string) => void;
  reorderElement: (id: string, direction: LayerDirection) => void;
  setSelectedElementId: (id: string | null) => void;
  updateJsonData: (data: Record<string, any>) => void;
  setGeneratedCode: (code: string) => void;
  setBackgroundPdf: (file: File | null) => void;
  updatePageSettings: (updates: Partial<PageSettings>) => void;
  applyPageLayoutToAll: () => void;
  resetActivePageLayout: () => void;
  markExported: () => void;
  // Page operations
  addPage: () => void;
  /** Insert after the active page, or at an explicit zero-based boundary. One undo step. */
  insertPagesAfterCurrent: (pages: Page[], atIndex?: number) => void;
  deletePage: (index: number) => void;
  duplicatePage: (index: number) => void;
  setCurrentPage: (index: number) => void;
  movePageTo: (fromIndex: number, toIndex: number) => void;
  // Shared header/footer elements (appear on all pages)
  addSharedElement: (element: SimpleElement) => void;
  updateSharedElement: (id: string, updates: Partial<SimpleElement>, recordHistory?: boolean) => void;
  deleteSharedElement: (id: string) => void;
  bulkReplaceContent: (pages: Page[], sharedElements: SimpleElement[]) => void;
  /**
   * Commits an electronic-invoice change as one undoable Designer transaction.
   *
   * The invoice payload and the page elements it projects onto land in a single `set`, so
   * inserting a maintained template is one undo step rather than a burst the user has to
   * undo repeatedly, and autosave sees exactly one changed snapshot per edit.
   */
  commitEInvoice: (payload: {
    eInvoice?: TemplateEInvoiceState;
    pages?: Page[];
    sharedElements?: SimpleElement[];
    pageSettings?: Partial<PageSettings>;
    /** True when a template was inserted: go back to page one and clear the selection. */
    resetView?: boolean;
  }) => void;
}

const makePage = (elements: SimpleElement[] = [], layout?: PageLayoutSettings): Page => ({
  id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  elements,
  layout,
});

export interface EditorHistoryEntry {
  label?: string;
  template: Template;
  pageSettings: PageSettings;
}

const historyEntry = (template: Template, pageSettings: PageSettings, label = 'historyActions.editElement'): EditorHistoryEntry => ({
  label,
  template,
  pageSettings: normalizePageSettings(pageSettings),
});

const PHYSICAL_PAGE_KEYS = new Set<keyof PageSettings>([
  'width', 'height', 'orientation', 'backgroundColor', 'backgroundImage',
  'backgroundImageFit', 'margins', 'bleedSize',
]);

export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => ({
      templates: [],
      currentTemplate: null,
      currentPageIndex: 0,
      selectedElementId: null,
      jsonData: {},
      generatedCode: '',
      backgroundPdf: null,
      pageSettings: DEFAULT_PAGE_SETTINGS,
      settingsModifiedSinceExport: false,
      helpModalOpen: false,
      documentMode: 'pdf' as const,
      currentPreviewLanguage: navigator.language.split('-')[0],
      undoStack: [],
      redoStack: [],

      setHelpModalOpen: (open) => set({ helpModalOpen: open }),
      setDocumentMode: (mode) => set({ documentMode: mode }),
      setCurrentPreviewLanguage: (lang) => set({ currentPreviewLanguage: lang }),
      dataView: 'values',
      setDataView: (dataView) => set({ dataView }),

      upsertLocalizedProperty: (prop) => {
        const ps = get().pageSettings;
        const existing = ps.localizedProperties ?? [];
        const idx = existing.findIndex(p => p.key === prop.key);
        const updated = idx >= 0
          ? existing.map((p, i) => i === idx ? prop : p)
          : [...existing, prop];
        if (JSON.stringify(updated) === JSON.stringify(existing)) return;
        const state = get();
        set({ pageSettings: { ...ps, localizedProperties: updated }, redoStack: [],
          ...(state.currentTemplate ? { undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, ps, 'historyActions.pageSettings')] } : {}) });
      },

      deleteLocalizedProperty: (key) => {
        const ps = get().pageSettings;
        const remaining = (ps.localizedProperties ?? []).filter(p => p.key !== key);
        if (remaining.length === (ps.localizedProperties ?? []).length) return;
        const state = get();
        set({ pageSettings: { ...ps, localizedProperties: remaining }, redoStack: [],
          ...(state.currentTemplate ? { undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, ps, 'historyActions.pageSettings')] } : {}) });
      },

      editSelectedElements: (ids, action) => {
        const state = get(), template = state.currentTemplate; if (!template) return 0;
        const page = template.pages[state.currentPageIndex]; if (!page) return 0;
        const selectedIds = new Set(ids);
        const selected = [...page.elements, ...template.sharedElements].filter(element => selectedIds.has(element.id));
        if (selected.length !== selectedIds.size) throw new Error('multiSelection.stale');
        if (action.type !== 'property') {
          const shared = selected.filter(element => template.sharedElements.some(item => item.id === element.id));
          if (shared.length && shared.length !== selected.length) throw new Error('multiSelection.mixedScope');
        }
        const inherited = new Map([...layerFlags(page.layerTree), ...layerFlags(template.sharedLayerTree)]);
        const locked = new Set(selected.filter(element => element.locked || inherited.get(element.id)?.locked).map(element => element.id));
        const changes = editSelection(selected, locked, action, effectivePageSettings(state.pageSettings, page), state.currentPreviewLanguage);
        if (!changes.size) return 0;
        const next = { ...template, pages: template.pages.map(item => item.id === page.id ? { ...item, elements: item.elements.map(element => changes.get(element.id) ?? element) } : item),
          sharedElements: template.sharedElements.map(element => changes.get(element.id) ?? element) };
        validateDocumentLayers(next);
        set({ currentTemplate: next, undoStack: [...state.undoStack.slice(-49), historyEntry(template, state.pageSettings, action.type === 'property' ? 'historyActions.commonProperties' : `historyActions.${action.type}`)], redoStack: [] });
        return changes.size;
      },
      setPageGuides: (pageId, guides) => {
        const state = get(), template = state.currentTemplate;
        if (!template || !template.pages.some(page => page.id === pageId)) return;
        if (JSON.stringify(template.pages.find(page => page.id === pageId)?.guides ?? []) === JSON.stringify(guides)) return;
        const next = { ...template, pages: template.pages.map(page => page.id === pageId ? { ...page, guides: structuredClone(guides) } : page) };
        validateDocumentLayers(next);
        set({ currentTemplate: next, undoStack: [...state.undoStack.slice(-49), historyEntry(template, state.pageSettings, 'historyActions.guides')], redoStack: [] });
      },
      applyLayerAction: (scope, action) => {
        const state = get(); const template = state.currentTemplate;
        if (!template) throw new Error('layerGroups.notFound');
        const page = scope === null ? null : template.pages.find(page => page.id === scope);
        if (scope !== null && !page) throw new Error('layerGroups.notFound');
        const result = mutateLayers(page?.elements ?? template.sharedElements, page?.layerTree ?? (scope === null ? template.sharedLayerTree : undefined), action);
        const next = scope === null ? { ...template, sharedElements: result.elements, sharedLayerTree: result.tree }
          : { ...template, pages: template.pages.map(item => item.id === scope ? { ...item, elements: result.elements, layerTree: result.tree } : item) };
        validateDocumentLayers(next);
        set({ currentTemplate: next, undoStack: [...state.undoStack.slice(-49), historyEntry(template, state.pageSettings, `historyActions.group_${action.type}`)], redoStack: [] });
        return result.selected;
      },

      snapshotHistory: (label) => {
        const { currentTemplate, pageSettings, undoStack } = get();
        if (!currentTemplate) return;
        set({
          undoStack: [...undoStack.slice(-49), historyEntry(currentTemplate, pageSettings, label)],
          redoStack: [],
        });
      },

      goToHistory: (index) => {
        const state = get();
        if (!state.currentTemplate || !Number.isInteger(index) || index < 0 || index > state.undoStack.length + state.redoStack.length || index === state.undoStack.length) return;
        const undoStack = [...state.undoStack], redoStack = [...state.redoStack];
        let template = state.currentTemplate, pageSettings = state.pageSettings;
        while (undoStack.length > index) {
          const previous = undoStack.pop()!;
          redoStack.push(historyEntry(template, pageSettings, previous.label));
          template = previous.template; pageSettings = previous.pageSettings;
        }
        while (undoStack.length < index) {
          const next = redoStack.pop()!;
          undoStack.push(historyEntry(template, pageSettings, next.label));
          template = next.template; pageSettings = next.pageSettings;
        }
        // Server identity, revision and publication status are live transport
        // metadata, not document content that may be rolled back by history.
        template = { ...template, persistence: state.currentTemplate.persistence };
        set({ currentTemplate: template, pageSettings, undoStack, redoStack,
          currentPageIndex: Math.max(0, Math.min(state.currentPageIndex, template.pages.length - 1)), selectedElementId: null });
      },
      undo: () => get().goToHistory(get().undoStack.length - 1),
      redo: () => get().goToHistory(get().undoStack.length + 1),

      addTemplate: (template) => set((state) => ({ templates: [...state.templates, template] })),
      setCurrentTemplate: (template, pageSettings) => set({
        currentTemplate: template,
        currentPageIndex: 0,
        pageSettings: normalizePageSettings(pageSettings),
        undoStack: [],
        redoStack: [],
      }),
      openProject: (template, pageSettings) => set((state) => ({
        currentTemplate: template,
        currentPageIndex: 0,
        selectedElementId: null,
        pageSettings: normalizePageSettings(pageSettings),
        undoStack: state.currentTemplate && (!state.currentTemplate.persistence || state.currentTemplate.persistence.id === template.persistence?.id)
          ? [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.openProject')]
          : [],
        redoStack: [],
      })),

      addElement: (element) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const pages = state.currentTemplate.pages.map((page, i) =>
            i === state.currentPageIndex
              ? { ...page, elements: [...page.elements, element], layerTree: reconcileLayerTree(page.layerTree, [...page.elements, element]) }
              : page
          );
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.addElement')],
            redoStack: [],
          };
        }),

      insertElements: (elements) =>
        set((state) => {
          if (!state.currentTemplate || elements.length === 0) return state;
          const pages = state.currentTemplate.pages.map((page, index) =>
            index === state.currentPageIndex
              ? { ...page, elements: [...page.elements, ...elements], layerTree: reconcileLayerTree(page.layerTree, [...page.elements, ...elements]) }
              : page
          );
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            selectedElementId: elements[elements.length - 1]?.id ?? null,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.insertElements')],
            redoStack: [],
          };
        }),

      updateElement: (id, updates, recordHistory = true) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          if (layerFlags(state.currentTemplate.pages[state.currentPageIndex]?.layerTree).get(id)?.locked) return state;
          const element = state.currentTemplate.pages[state.currentPageIndex]?.elements.find(item => item.id === id);
          if (!element || Object.keys(updates).every(key => JSON.stringify(element[key as keyof SimpleElement]) === JSON.stringify(updates[key as keyof SimpleElement]))) return state;
          const pages = state.currentTemplate.pages.map((page, i) =>
            i === state.currentPageIndex
              ? { ...page, elements: page.elements.map((el) => el.id === id ? { ...el, ...updates } : el) }
              : page
          );
          return { currentTemplate: { ...state.currentTemplate, pages }, redoStack: [],
            ...(recordHistory ? { undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.editElement')] } : {}) };
        }),

      deleteElement: (id) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          if (layerFlags(state.currentTemplate.pages[state.currentPageIndex]?.layerTree).get(id)?.locked) return state;
          const pages = state.currentTemplate.pages.map((page, i) =>
            i === state.currentPageIndex
              ? { ...page, elements: page.elements.filter((el) => el.id !== id), layerTree: reconcileLayerTree(page.layerTree, page.elements.filter(el => el.id !== id)) }
              : page
          );
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.deleteElement')],
            redoStack: [],
          };
        }),

      reorderElement: (id, direction) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const pageIdx = state.currentPageIndex;
          const pages = state.currentTemplate.pages.map((page, i) => {
            if (i !== pageIdx) return page;
            if (page.layerTree) {
              const result = mutateLayers(page.elements, page.layerTree, { type: 'order', id, direction });
              return { ...page, elements: result.elements, layerTree: result.tree };
            }
            const els = [...page.elements];
            const index = els.findIndex((el) => el.id === id);
            if (index === -1) return page;
            const [element] = els.splice(index, 1);
            switch (direction) {
              case 'front':    els.push(element); break;
              case 'forward':  els.splice(Math.min(index + 1, els.length), 0, element); break;
              case 'backward': els.splice(Math.max(index - 1, 0), 0, element); break;
              case 'back':     els.unshift(element); break;
            }
            return { ...page, elements: els };
          });
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.order')],
            redoStack: [],
          };
        }),

      setSelectedElementId: (id) => set({ selectedElementId: id }),
      updateJsonData: (data) => set({ jsonData: data }),
      setGeneratedCode: (code) => set({ generatedCode: code }),
      setBackgroundPdf: (file) => set({ backgroundPdf: file }),

      updatePageSettings: (updates) =>
        set((state) => {
          const documentUpdates = Object.fromEntries(
            Object.entries(updates).filter(([key]) => !PHYSICAL_PAGE_KEYS.has(key as keyof PageSettings))
          ) as Partial<PageSettings>;
          const physicalUpdates = Object.fromEntries(
            Object.entries(updates).filter(([key]) => PHYSICAL_PAGE_KEYS.has(key as keyof PageSettings))
          ) as Partial<PageLayoutSettings>;
          const nextSettings = normalizePageSettings({ ...state.pageSettings, ...documentUpdates });
          if (!state.currentTemplate || Object.keys(physicalUpdates).length === 0) {
            if (JSON.stringify(nextSettings) === JSON.stringify(state.pageSettings)) return state;
            return { pageSettings: nextSettings, settingsModifiedSinceExport: true, redoStack: [],
              ...(state.currentTemplate ? { undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.pageSettings')] } : {}) };
          }
          const page = state.currentTemplate.pages[state.currentPageIndex];
          if (!page) return { pageSettings: nextSettings, settingsModifiedSinceExport: true };
          const effective = effectivePageSettings(state.pageSettings, page);
          const layout = materializePageLayout(normalizePageSettings({ ...effective, ...physicalUpdates }));
          const pages = state.currentTemplate.pages.map((value, index) => index === state.currentPageIndex
            ? { ...value, layout }
            : value);
          return {
            pageSettings: nextSettings,
            currentTemplate: { ...state.currentTemplate, pages },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.pageSettings')],
            redoStack: [],
            settingsModifiedSinceExport: true,
          };
        }),

      applyPageLayoutToAll: () =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const active = state.currentTemplate.pages[state.currentPageIndex];
          if (!active) return state;
          const effective = effectivePageSettings(state.pageSettings, active);
          const nextSettings = normalizePageSettings({ ...state.pageSettings, ...materializePageLayout(effective) });
          return {
            pageSettings: nextSettings,
            currentTemplate: {
              ...state.currentTemplate,
              pages: state.currentTemplate.pages.map(page => ({ ...page, layout: undefined })),
            },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.pageSettings')],
            redoStack: [],
            settingsModifiedSinceExport: true,
          };
        }),

      resetActivePageLayout: () =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const page = state.currentTemplate.pages[state.currentPageIndex];
          if (!page?.layout) return state;
          return {
            currentTemplate: {
              ...state.currentTemplate,
              pages: state.currentTemplate.pages.map((value, index) => index === state.currentPageIndex
                ? { ...value, layout: undefined }
                : value),
            },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.pageSettings')],
            redoStack: [],
            settingsModifiedSinceExport: true,
          };
        }),

      markExported: () => set({ settingsModifiedSinceExport: false }),

      addPage: () =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const active = state.currentTemplate.pages[state.currentPageIndex];
          const inherited = materializePageLayout(effectivePageSettings(state.pageSettings, active));
          const newPage = makePage([], inherited);
          const pages = [...state.currentTemplate.pages, newPage];
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            currentPageIndex: pages.length - 1,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.addPage')],
            redoStack: [],
          };
        }),

      insertPagesAfterCurrent: (insertedPages, atIndex) =>
        set((state) => {
          if (!state.currentTemplate || insertedPages.length === 0) return state;
          const insertionIndex = atIndex === undefined ? state.currentPageIndex + 1
            : Math.max(0, Math.min(state.currentTemplate.pages.length, Math.trunc(atIndex)));
          if (!Number.isFinite(insertionIndex)) return state;
          const pages = [
            ...state.currentTemplate.pages.slice(0, insertionIndex),
            ...insertedPages,
            ...state.currentTemplate.pages.slice(insertionIndex),
          ];
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            currentPageIndex: insertionIndex,
            selectedElementId: null,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.insertPages')],
            redoStack: [],
          };
        }),

      deletePage: (index) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          if (state.currentTemplate.pages.length <= 1) return state;
          const pages = state.currentTemplate.pages.filter((_, i) => i !== index);
          const newIndex = Math.min(state.currentPageIndex, pages.length - 1);
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            currentPageIndex: newIndex,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.deletePage')],
            redoStack: [],
          };
        }),

      duplicatePage: (index) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const source = state.currentTemplate.pages[index];
          if (!source) return state;
          const ts = Date.now();
          const replacements = new Map(source.elements.map(element => [element.id, crypto.randomUUID()]));
          const pending = [...(source.layerTree ?? [])];
          while (pending.length) { const node = pending.pop()!; if (node.kind === 'group') { replacements.set(node.id, crypto.randomUUID()); pending.push(...node.children); } }
          const mirrors = new Map<string, string>();
          const copiedElements = source.elements.map(element => {
            const copy = structuredClone(element); copy.id = replacements.get(element.id)!;
            if (copy.accessibility) { copy.accessibility.parentElementId = replacements.get(copy.accessibility.parentElementId ?? '') ?? copy.accessibility.parentElementId;
              copy.accessibility.tableHeaderIds = copy.accessibility.tableHeaderIds?.map(id => replacements.get(id) ?? id); }
            if (copy.repeat) copy.repeat.templateId = replacements.get(copy.repeat.templateId) ?? copy.repeat.templateId;
            if (copy.bookmarkTarget) copy.bookmarkTarget = replacements.get(copy.bookmarkTarget) ?? copy.bookmarkTarget;
            if (copy.elementGroup) { if (!mirrors.has(copy.elementGroup)) mirrors.set(copy.elementGroup, crypto.randomUUID()); copy.elementGroup = mirrors.get(copy.elementGroup); }
            return copy;
          });
          const newPage: Page = {
            id: `page-${ts}-${crypto.randomUUID()}`,
            elements: copiedElements,
            ...(source.guides ? { guides: source.guides.map(guide => ({ ...guide, id: crypto.randomUUID() })) } : {}),
            ...(source.layerTree ? { layerTree: remapLayerTree(source.layerTree, source.elements.map(el => el.id), replacements) } : {}),
            layout: materializePageLayout(effectivePageSettings(state.pageSettings, source)),
          };
          const pages = [
            ...state.currentTemplate.pages.slice(0, index + 1),
            newPage,
            ...state.currentTemplate.pages.slice(index + 1),
          ];
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            currentPageIndex: index + 1,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.duplicatePage')],
            redoStack: [],
          };
        }),

      setCurrentPage: (index) =>
        set((state) => ({
          currentPageIndex: Math.max(0, Math.min(index, (state.currentTemplate?.pages.length ?? 1) - 1)),
        })),

      movePageTo: (fromIndex, toIndex) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          const pages = [...state.currentTemplate.pages];
          const [page] = pages.splice(fromIndex, 1);
          pages.splice(toIndex, 0, page);
          return {
            currentTemplate: { ...state.currentTemplate, pages },
            currentPageIndex: toIndex,
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.movePage')],
            redoStack: [],
          };
        }),

      addSharedElement: (element) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          return {
            currentTemplate: {
              ...state.currentTemplate,
              sharedElements: [...(state.currentTemplate.sharedElements ?? []), element],
              sharedLayerTree: reconcileLayerTree(state.currentTemplate.sharedLayerTree, [...(state.currentTemplate.sharedElements ?? []), element]),
            },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.addElement')],
            redoStack: [],
          };
        }),

      updateSharedElement: (id, updates, recordHistory = true) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          if (layerFlags(state.currentTemplate.sharedLayerTree).get(id)?.locked) return state;
          const element = state.currentTemplate.sharedElements.find(item => item.id === id);
          if (!element || Object.keys(updates).every(key => JSON.stringify(element[key as keyof SimpleElement]) === JSON.stringify(updates[key as keyof SimpleElement]))) return state;
          return {
            ...(recordHistory ? { undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.editElement')] } : {}),
            redoStack: [],
            currentTemplate: {
              ...state.currentTemplate,
              sharedElements: (state.currentTemplate.sharedElements ?? []).map(el =>
                el.id === id ? { ...el, ...updates } : el
              ),
            },
          };
        }),

      deleteSharedElement: (id) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          if (layerFlags(state.currentTemplate.sharedLayerTree).get(id)?.locked) return state;
          return {
            currentTemplate: {
              ...state.currentTemplate,
              sharedElements: (state.currentTemplate.sharedElements ?? []).filter(el => el.id !== id),
              sharedLayerTree: reconcileLayerTree(state.currentTemplate.sharedLayerTree, (state.currentTemplate.sharedElements ?? []).filter(el => el.id !== id)),
            },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.deleteElement')],
            redoStack: [],
          };
        }),

      bulkReplaceContent: (pages, sharedElements) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          return {
            currentTemplate: { ...state.currentTemplate, pages: pages.map(page => ({ ...page, layerTree: reconcileLayerTree(page.layerTree, page.elements) })), sharedElements, sharedLayerTree: reconcileLayerTree(state.currentTemplate.sharedLayerTree, sharedElements) },
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.replaceContent')],
            redoStack: [],
          };
        }),

      commitEInvoice: ({ eInvoice, pages, sharedElements, pageSettings, resetView }) =>
        set((state) => {
          if (!state.currentTemplate) return state;
          return {
            currentTemplate: {
              ...state.currentTemplate,
              ...(pages ? { pages } : {}),
              ...(sharedElements ? { sharedElements } : {}),
              ...(eInvoice !== undefined ? { eInvoice } : {}),
            },
            pageSettings: pageSettings
              ? normalizePageSettings({ ...state.pageSettings, ...pageSettings })
              : state.pageSettings,
            ...(resetView ? { currentPageIndex: 0, selectedElementId: null } : {}),
            undoStack: [...state.undoStack.slice(-49), historyEntry(state.currentTemplate, state.pageSettings, 'historyActions.eInvoice')],
            redoStack: [],
          };
        }),
    }),
    {
      name: 'editor-storage',
      version: 7,
      partialize: (state) => {
        // Customer documents are server-owned and must not become persistent
        // offline copies in shared browser storage.
        return {
          documentMode: state.documentMode,
        };
      },
      migrate: (persisted: unknown, version: number) => {
        // v5→v6: LocalizedProperty shape: global+globalValue → scope+ownerLanguage
        const state = persisted as any;
        if (version < 7) {
          delete state.currentTemplate;
          delete state.templates;
          delete state.jsonData;
          delete state.generatedCode;
          delete state.pageSettings;
          delete state.backgroundPdf;
        }
        if (version < 6 && state?.pageSettings?.localizedProperties) {
          state.pageSettings.localizedProperties = (state.pageSettings.localizedProperties as any[]).map((p: any) => {
            if ('scope' in p) return p; // already migrated
            const { global: _g, globalValue: _gv, ...rest } = p;
            return { ...rest, scope: 'global' };
          });
        }
        // v3→v4: Template.elements → Template.pages
        if (version < 4 && state?.currentTemplate) {
          const t = state.currentTemplate;
          if (t.elements && !t.pages) {
            state.currentTemplate = {
              ...t,
              pages: [{ id: 'page-1', elements: t.elements }],
              sharedElements: [],
            };
            delete state.currentTemplate.elements;
          }
          if (state.templates) {
            state.templates = (state.templates as any[]).map((tmpl: any) => {
              if (tmpl.elements && !tmpl.pages) {
                const { elements, ...rest } = tmpl;
                return { ...rest, pages: [{ id: 'page-1', elements }], sharedElements: [] };
              }
              return tmpl;
            });
          }
        }
        // Ensure sharedElements exists on persisted templates
        if (state?.currentTemplate && !state.currentTemplate.sharedElements) {
          state.currentTemplate = { ...state.currentTemplate, sharedElements: [] };
        }
        return state;
      },
      merge: (persisted: unknown, current: EditorState): EditorState => {
        const p = (persisted ?? {}) as Partial<EditorState>;
        const ps = ((p.pageSettings ?? {}) as Partial<PageSettings>);
        return {
          ...current,
          ...p,
          currentPageIndex: (p as any).currentPageIndex ?? 0,
          pageSettings: normalizePageSettings(ps),
        };
      },
    }
  )
);
