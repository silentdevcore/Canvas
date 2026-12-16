import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import SimplePvadSurface from '@/components/Editor/SimplePvadSurface';
import LivePreview from '@/components/Preview/LivePreview';
import LiveCodeEditor from '@/components/CodeEditor/LiveCodeEditor';
import { normalizePageSettings, useEditorStore } from '@/store';
import {
  archiveDesignerTemplate,
  createDesignerTemplateVersion,
  getDesignerTemplate,
  publishDesignerTemplate,
} from '@/services/designerTemplateApi';
import { useDesignerTemplateAutosave } from '@/hooks/useDesignerTemplateAutosave';
import { useAutosavePreference } from '@/hooks/useAutosavePreference';
import { useLeaveGuard } from '@/components/Editor/LeaveGuard';
import { useProjectImportFlow } from '@/hooks/useProjectImportFlow';
import ProjectImportNotice from '@/components/Project/ProjectImportNotice';
import type { Template } from '@/store';
import type { ParsedDesign } from '@/components/CodeEditor/CodePreviewPane';
import ExportService, { DesignerAccessibilityPreflightError } from '@/services/ExportService';
import { WorkspaceActions } from '@/components/Editor/WorkspaceActions';
import { AutosaveStatus } from '@/components/Editor/AutosaveStatus';
import { CodeView } from '@/components/Editor/CodeView';
import ExportModal from '@/components/Editor/ExportModal';
import { formatCapability } from '@/auth/designerPermissions';
import { EditableDocumentTitle } from '@/components/Editor/EditableDocumentTitle';
import { FiArrowLeft } from 'react-icons/fi';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission, hasAccountCapability } from '@/auth/designerPermissions';
import { isProjectOperationCancelled, openPdfProject, preparePdfProjectAssets, savePdfProject, type PdfProjectDocument, type PreparedProjectAssets } from '@/services/designerProjectApi';
import { getCodeWorkspace, type CodeWorkspace } from '@/services/codeWorkspaceApi';
import { notify } from '@/notifications/toast';
import { useTranslation } from 'react-i18next';
import { consumeDocumentHandoff, documentHandoffKeys, readDocumentHandoff } from '@/auth/documentHandoff';
import type { PageSettings } from '@/types';
import { migrateDataBinding } from '@/utils/dataBinding';
import NativeProjectConsumer from '@/native/NativeProjectConsumer';

type SubView = 'editor' | 'preview' | 'code';

/** Matches the design view's "Desktop required" notice (editor.css, .editor-mobile-overlay). */
const DESIGN_UNAVAILABLE_QUERY = '(max-width: 768px)';
function useDesignUnavailable(): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia(DESIGN_UNAVAILABLE_QUERY).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(DESIGN_UNAVAILABLE_QUERY);
    const update = () => setMatch(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  return match;
}

const CreatePage: React.FC = () => {
  const { t } = useTranslation('editor');
  const { user } = useDesignerAuth();
  const canDesign = hasDesignerPermission(user, designerPermissions.pdfCreate);
  const canCode = hasDesignerPermission(user, designerPermissions.pdfEdit) && hasDesignerPermission(user, designerPermissions.codeRead);
  const canExportPdf = hasDesignerPermission(user, designerPermissions.pdfExport) && hasAccountCapability(user, 'export.pdf');
  const [exportingPdf, setExportingPdf] = useState(false);
  const canExportWord = hasDesignerPermission(user, designerPermissions.pdfExport) && hasAccountCapability(user, formatCapability('export', 'word'));
  const [moreFormatsOpen, setMoreFormatsOpen] = useState(false);
  const [switchingView, setSwitchingView] = useState(false);
  const designUnavailable = useDesignUnavailable();
  // Leaving "PDF with Code" for the gallery unmounts it, so its drafts are stored first.
  const codeFlush = useRef<(() => Promise<void>) | null>(null);
  const leavingCode = useRef(false);
  const [leavingCodeState, setLeavingCodeState] = useState(false);
  const exportLock = useRef(false);
  const viewLock = useRef(false);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeMode = searchParams.get('mode') === 'code' ? 'code' : 'editor';
  const initialMode = routeMode;
  const persistedTemplateId = searchParams.get('templateId');
  const [subView, setSubView] = useState<SubView>(initialMode);
  const codeWorkspace = routeMode === 'code';
  const [codeOpened, setCodeOpened] = useState(initialMode === 'code');
  useEffect(() => { if (subView === 'code' && codeWorkspace) setCodeOpened(true); }, [subView, codeWorkspace]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectRequest, setSelectRequest] = useState<{ id: string; nonce: number } | null>(null);
  // True only after "Code" was chosen inside Create PDF; route changes never show the read-only view.
  const [codeViewChosen, setCodeViewChosen] = useState(false);
  const [loadingPersistedTemplate, setLoadingPersistedTemplate] = useState(Boolean(persistedTemplateId));
  const [loadError, setLoadError] = useState('');
  const localInitializationStarted = useRef(false);
  const projectInput = useRef<HTMLInputElement>(null);
  const [projectActionPending, setProjectActionPending] = useState(false);
  const projectImport = useProjectImportFlow();

  // /pdf/create and /pdf/edit (an alias that redirects to /pdf/create?mode=code)
  // are the same matched route, so switching between them via the sidebar only
  // changes the `mode` query param — React Router does not remount this
  // component for that, so `subView` would otherwise stay frozen at whatever
  // it was on first mount. Re-sync it whenever the URL's mode actually changes.
  useEffect(() => {
    setSubView(routeMode);
    setCodeViewChosen(false);
  }, [routeMode]);

  const {
    currentTemplate,
    currentPageIndex,
    setCurrentTemplate,
    updatePageSettings,
    addElement,
    updateElement,
    deleteElement,
    reorderElement,
    pageSettings,
    markExported,
    addPage,
    deletePage,
    duplicatePage,
    setCurrentPage,
    addSharedElement,
    updateSharedElement,
    deleteSharedElement,
    movePageTo,
  } = useEditorStore();
  const [autosaveAutomatic, setAutosaveAutomatic] = useAutosavePreference(user?.id, user?.activeOrganizationId);
  const autosave = useDesignerTemplateAutosave(!loadingPersistedTemplate && !loadError, autosaveAutomatic);
  const saveProblem = autosave.state === 'conflict' || autosave.state === 'failed' || autosave.state === 'offline';
  // Leaving the document (gallery, links, browser Back) or replacing it never drops unsaved changes silently.
  const leaveGuard = useLeaveGuard({
    hasUnsavedChanges: autosave.hasUnsavedChanges,
    saveBeforeLeaving: autosave.saveBeforeLeaving,
    saveSilently: autosaveAutomatic && !saveProblem,
    problem: saveProblem ? autosave.message : undefined,
    leavesDocument: (current, next) => current.pathname !== next.pathname
      || new URLSearchParams(current.search).get('templateId') !== new URLSearchParams(next.search).get('templateId'),
    onDiscard: () => setCurrentTemplate(null),
  });

  useEffect(() => {
    if (!persistedTemplateId) {
      setLoadingPersistedTemplate(false);
      return;
    }
    const controller = new AbortController();
    setLoadingPersistedTemplate(true);
    setLoadError('');
    void getDesignerTemplate(persistedTemplateId, controller.signal)
      .then(serverDocument => {
        const design = serverDocument.designDocument;
        const template = design.template as unknown as Template;
        useEditorStore.setState({
          currentTemplate: {
            ...template,
            name: serverDocument.name,
            description: serverDocument.description ?? template.description ?? '',
            persistence: {
              id: serverDocument.id,
              revision: serverDocument.revision,
              status: serverDocument.status,
            },
          },
          currentPageIndex: design.currentPageIndex ?? 0,
          pageSettings: normalizePageSettings(design.pageSettings),
          jsonData: design.jsonData ?? {},
          documentMode: design.documentMode ?? 'pdf',
          undoStack: [],
          redoStack: [],
        });
        setLoadingPersistedTemplate(false);
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : 'The saved template could not be loaded.');
        setLoadingPersistedTemplate(false);
      });
    return () => controller.abort();
  }, [persistedTemplateId]);

  useEffect(() => {
    if (!loadingPersistedTemplate && !persistedTemplateId && !currentTemplate) {
      if (localInitializationStarted.current) return;
      localInitializationStarted.current = true;
      const handoff = readDocumentHandoff<{ template: Template; pageSettings?: PageSettings }>(documentHandoffKeys.migration);
      if (handoff) {
        try {
          if (handoff?.template?.pages) {
            setCurrentTemplate(handoff.template);
            if (handoff.pageSettings) {
              updatePageSettings(normalizePageSettings(handoff.pageSettings));
            }
            consumeDocumentHandoff(documentHandoffKeys.migration);
            return;
          }
        } catch {
          consumeDocumentHandoff(documentHandoffKeys.migration);
        }
      }
      // Any direct link to /pdf/create (nav bar, sidebar, browser history, a
      // deep link) should just open a blank document rather than bouncing
      // back to "/" — matches the Home page's "Blank document" behavior.
      setCurrentTemplate({
        id: `blank-${Date.now()}`,
        name: 'Untitled document',
        category: 'blank',
        description: '',
        pages: [{ id: 'page-1', elements: [] }],
        sharedElements: [],
        data: {},
      });
    }
  }, [currentTemplate, loadingPersistedTemplate, persistedTemplateId, setCurrentTemplate, updatePageSettings]);

  // Every opened document follows the current data-binding rules once ({{doc.NAME}}, placeholders instead of
  // text bindings that never reached the output). The result is saved like any other edit, without undo step.
  const migratedDocuments = useRef(new Set<string>());
  const migrationKey = currentTemplate ? `${currentTemplate.persistence?.id ?? ''}:${currentTemplate.id}` : '';
  useEffect(() => {
    if (!migrationKey || migratedDocuments.current.has(migrationKey)) return;
    migratedDocuments.current.add(migrationKey);
    const state = useEditorStore.getState();
    const template = state.currentTemplate;
    if (!template) return;
    const result = migrateDataBinding(template.pages ?? [], template.sharedElements ?? [], state.pageSettings);
    if (result.changed) useEditorStore.setState({ currentTemplate: { ...template, pages: result.pages, sharedElements: result.sharedElements } });
  }, [migrationKey]);

  if (loadingPersistedTemplate) {
    return <main className="designer-document-state" aria-busy="true">Loading saved template...</main>;
  }
  if (loadError) {
    return (
      <main className="designer-document-state">
        <h1>Template unavailable</h1>
        <p>{loadError}</p>
        <button type="button" onClick={() => navigate('/pdf/template')}>Back to templates</button>
      </main>
    );
  }
  if (!currentTemplate) return null;

  const pages = currentTemplate.pages ?? [];
  const elements = pages[currentPageIndex]?.elements ?? [];
  const sharedElements = currentTemplate.sharedElements ?? [];

  const handleBack = async () => {
    if (!await leaveGuard.confirmLeave()) return;
    leaveGuard.allowNextNavigation();
    setCurrentTemplate(null);
    navigate('/template');
  };

  const requirePersistence = () => {
    const persistence = useEditorStore.getState().currentTemplate?.persistence;
    if (!persistence) throw new Error('Wait until the template has been saved.');
    return persistence;
  };

  const applyPersistence = (revision: number, status: string) => {
    const active = useEditorStore.getState().currentTemplate;
    if (!active?.persistence) return;
    useEditorStore.setState({
      currentTemplate: {
        ...active,
        persistence: { ...active.persistence, revision, status },
      },
    });
  };

  const handleCreateVersion = async () => {
    const persistence = requirePersistence();
    const result = await createDesignerTemplateVersion(persistence.id, persistence.revision);
    return result.created
      ? `Version ${result.version.versionNumber} created`
      : `Version ${result.version.versionNumber} already matches the current draft`;
  };

  const handlePublish = async () => {
    const persistence = requirePersistence();
    const result = await publishDesignerTemplate(persistence.id, persistence.revision);
    applyPersistence(result.revision, result.status);
    return 'Template published';
  };

  const handleArchive = async () => {
    const persistence = requirePersistence();
    const result = await archiveDesignerTemplate(persistence.id, persistence.revision);
    applyPersistence(result.revision, result.status);
    leaveGuard.allowNextNavigation();
    setCurrentTemplate(null);
    navigate('/pdf/template');
    return 'Template archived';
  };

  const handleSaveProject = async () => {
    if (projectActionPending) return;
    setProjectActionPending(true);
    try {
      const active = useEditorStore.getState();
      if (!active.currentTemplate) return;
      const document = await ExportService.buildProjectPayload(
        active.currentTemplate,
        active.currentTemplate.pages ?? [],
        active.currentTemplate.sharedElements ?? [],
        active.pageSettings,
      ) as PdfProjectDocument;
      let codeWorkspace = active.currentTemplate.projectCodeWorkspace;
      if (active.currentTemplate.persistence?.id) {
        try {
          const persisted = await getCodeWorkspace(active.currentTemplate.persistence.id);
          codeWorkspace = projectWorkspaceFromApi(persisted);
        } catch (error) {
          const status = (error as Error & { status?: number }).status;
          if (status !== 403 && status !== 404) throw error;
        }
      }
      await savePdfProject(document, codeWorkspace);
      notify.success(t('topbar.projectSaved'));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t('topbar.projectSaveFailed'));
    } finally {
      setProjectActionPending(false);
    }
  };

  const handleOpenProject = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) await handleOpenProjectFile(file);
  };

  const handleOpenProjectFile = async (file: File, preservePersistence = true) => {
    if (!file || projectActionPending) return;
    // Opening a project replaces the document in the editor.
    if (!await leaveGuard.confirmLeave()) return;
    setProjectActionPending(true);
    let preparedAssets: PreparedProjectAssets<PdfProjectDocument> | undefined;
    try {
      const target = useEditorStore.getState().currentTemplate;
      const targetSettings = useEditorStore.getState().pageSettings;
      const reservedIds = target
        ? [target.id, ...target.pages.flatMap(page => [page.id, ...page.elements.map(element => element.id)]),
          ...(target.sharedElements ?? []).map(element => element.id),
          ...(targetSettings.namedStyles ?? []).map(style => style.id)]
        : [];
      const signal = projectImport.begin();
      const result = await openPdfProject(file, reservedIds, { signal, onProgress: projectImport.report });
      if (!result.document.pages?.length) throw new Error(t('topbar.projectHasNoPages'));
      if (result.compatibility?.requiresReview) {
        const accepted = await projectImport.review(result.compatibility);
        if (!accepted) return;
      }
      projectImport.stage('assets', 94);
      preparedAssets = await preparePdfProjectAssets(result.document);
      const document = preparedAssets.document;
      projectImport.stage('applying', 99);
      useEditorStore.getState().openProject(
        {
          id: document.id,
          name: document.name,
          category: document.category ?? 'project',
          description: document.description ?? '',
          pages: document.pages,
          sharedElements: document.sharedElements ?? [],
          sharedLayerTree: document.sharedLayerTree,
          data: {},
          projectExtensionData: document.extensionData,
          projectCodeWorkspace: result.codeWorkspace,
          ...(preservePersistence && target?.persistence ? { persistence: target.persistence } : {}),
        },
        normalizePageSettings(document.pageSettings),
      );
      preparedAssets.commit();
      projectImport.finish();
      notify.success(t('topbar.projectOpened'));
    } catch (error) {
      await preparedAssets?.rollback();
      projectImport.fail(error, t('topbar.projectOpenFailed'));
      if (!isProjectOperationCancelled(error))
        notify.error(error instanceof Error ? error.message : t('topbar.projectOpenFailed'));
    } finally {
      setProjectActionPending(false);
    }
  };

  const codeDesign: ParsedDesign = {
    id: currentTemplate.id,
    name: currentTemplate.name,
    category: currentTemplate.category,
    description: currentTemplate.description,
    pages,
    sharedElements,
    sharedLayerTree: currentTemplate.sharedLayerTree,
    pageSettings,
  };

  const handleCodeApply = (design: ParsedDesign, revision: number) => {
    const active = useEditorStore.getState().currentTemplate;
    if (!active) return;
    useEditorStore.setState({
      currentTemplate: {
        ...active,
        id: design.id ?? active.id,
        name: design.name ?? active.name,
        category: design.category ?? active.category,
        description: design.description ?? active.description,
        pages: design.pages,
        sharedElements: design.sharedElements ?? [],
        sharedLayerTree: design.sharedLayerTree,
        persistence: active.persistence ? { ...active.persistence, revision } : undefined,
      },
      currentPageIndex: Math.min(useEditorStore.getState().currentPageIndex, Math.max(0, design.pages.length - 1)),
      pageSettings: normalizePageSettings(design.pageSettings),
      undoStack: [],
      redoStack: [],
    });
    autosave.acknowledgeSaved();
  };

  const changeView = async (view: SubView) => {
    if (viewLock.current || view === subView || (view === 'code' && !canCode) || (view === 'editor' && !canDesign)) return;
    viewLock.current = true;
    setSwitchingView(true);
    try {
      // Inside the code workspace the view switch keeps working as before.
      if (view === 'code' && codeWorkspace) await autosave.flush();
      setCodeViewChosen(view === 'code' && !codeWorkspace);
      setSubView(view);
      if (view === 'editor') setSearchParams(previous => {
        const next = new URLSearchParams(previous);
        next.delete('mode');
        return next;
      }, { replace: true });
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t('topbar.viewChangeFailed'));
    } finally {
      viewLock.current = false;
      setSwitchingView(false);
    }
  };
  // Opening the editable code workspace is an explicit step from the read-only code view.
  const openCodeWorkspace = async () => {
    try {
      await autosave.flush();
      setSearchParams(previous => { const next = new URLSearchParams(previous); next.set('mode', 'code'); return next; }, { replace: false });
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t('topbar.viewChangeFailed'));
    }
  };
  const exportPdf = async () => {
    if (!canExportPdf || exportLock.current) return;
    const active = useEditorStore.getState();
    if (!active.currentTemplate || active.documentMode !== 'pdf') return;
    exportLock.current = true;
    setExportingPdf(true);
    try {
      const settings = normalizePageSettings(active.pageSettings);
      const targetLanguage = settings.targetLanguage || active.currentPreviewLanguage || settings.systemLanguage || navigator.language;
      await ExportService.exportToPDF(active.currentTemplate, active.currentTemplate.pages,
        active.currentTemplate.sharedElements ?? [], { ...settings, targetLanguage });
      // Do not acknowledge edits made while this export was being generated.
      const latest = useEditorStore.getState();
      if (latest.currentTemplate === active.currentTemplate && latest.pageSettings === active.pageSettings &&
          latest.documentMode === active.documentMode && latest.currentPreviewLanguage === active.currentPreviewLanguage) markExported();
    } catch (error) {
      notify.error(error instanceof DesignerAccessibilityPreflightError ? t('accessibility.exportBlocked')
        : error instanceof Error ? error.message : t('topbar.pdfExportFailed'));
    } finally {
      exportLock.current = false;
      setExportingPdf(false);
    }
  };
  // Word downloads the .docx directly; the arrow opens every format the account may export.
  const exportWord = async () => {
    if (!canExportWord || exportLock.current) return;
    const active = useEditorStore.getState();
    if (!active.currentTemplate) return;
    exportLock.current = true;
    setExportingPdf(true);
    try {
      const settings = normalizePageSettings(active.pageSettings);
      const targetLanguage = settings.targetLanguage || active.currentPreviewLanguage || settings.systemLanguage || navigator.language;
      await ExportService.exportViaBackend('word', active.currentTemplate, active.currentTemplate.pages,
        active.currentTemplate.sharedElements ?? [], { ...settings, targetLanguage });
      markExported();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t('topbar.wordExportFailed'));
    } finally {
      exportLock.current = false;
      setExportingPdf(false);
    }
  };
  const outputMode = useEditorStore.getState().documentMode;
  const workspaceActions = <WorkspaceActions view={subView} onView={view => void changeView(view)}
    canDesign={canDesign} canCode={canCode} canExport={(outputMode === 'word' ? canExportWord : canExportPdf) && subView === 'editor'}
    mode={outputMode} onMoreFormats={canExportPdf || canExportWord ? () => setMoreFormatsOpen(true) : undefined}
    onExport={() => void (outputMode === 'word' ? exportWord() : exportPdf())} exporting={exportingPdf} switching={switchingView} />;

  const renameTemplate = (name: string) => {
    const active = useEditorStore.getState().currentTemplate;
    if (active) useEditorStore.setState({ currentTemplate: { ...active, name } });
  };
  // CreatePage subscribes to the whole store, so reading here stays current (no hook after early returns).
  const documentMode = useEditorStore.getState().documentMode;
  // The preview shares the design view's toolbar so switching views keeps the same frame.
  const previewToolbar = currentTemplate ? {
    toolbarStart: <>
      <button className="editor-icon-button" onClick={() => void handleBack()} aria-label={t('topbar.backToGallery')} title={t('topbar.backToGallery')}><FiArrowLeft /></button>
      <div>
        <EditableDocumentTitle name={currentTemplate.name} inputLabel={t('topbar.renameLabel')}
          actionLabel={t('topbar.renameAction', { name: currentTemplate.name })} hint={t('topbar.renameHint')}
          validationMessage={t('topbar.renameValidation')} onRename={renameTemplate} />
      </div>
    </>,
    toolbarActions: <>
      <AutosaveStatus state={autosave.state} message={autosave.message} automatic={autosaveAutomatic} savedAt={autosave.savedAt}
        onAutomaticChange={enabled => { setAutosaveAutomatic(enabled); if (enabled) void autosave.save(); }}
        onSave={() => void autosave.save()} showSwitch />
      <div className="editor-doc-mode-toggle" title={t('topbar.outputModeTitle')}>
        {(['pdf', 'word'] as const).map(mode => <button key={mode} type="button"
          className={`editor-doc-mode-btn${documentMode === mode ? ' editor-doc-mode-btn--active' : ''}`}
          onClick={() => useEditorStore.getState().setDocumentMode(mode)}>{t(`topbar.${mode}`)}</button>)}
      </div>
      {workspaceActions}
    </>,
  } : undefined;
  // "PDF with Code" has no view switch: its own preview sits beside the code. The back arrow returns to
  // the same document in the Design view (the gallery stays reachable from the sidebar). Where the design
  // view cannot be used (no right, or a phone with its "Desktop required" notice) it leads to the gallery.
  const backToDesign = canDesign && !designUnavailable;
  const leaveCodeToGallery = async () => {
    if (leavingCode.current) return;
    leavingCode.current = true; setLeavingCodeState(true);
    try {
      await codeFlush.current?.();
      await handleBack();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t('topbar.viewChangeFailed'));
    } finally {
      leavingCode.current = false; setLeavingCodeState(false);
    }
  };
  const codeHeaderStart = currentTemplate ? <>
    <button className="editor-icon-button" disabled={leavingCodeState} aria-busy={leavingCodeState || undefined}
      onClick={() => void (backToDesign ? changeView('editor') : leaveCodeToGallery())}
      aria-label={t(backToDesign ? 'topbar.backToDesign' : 'topbar.backToGallery')} title={t(backToDesign ? 'topbar.backToDesign' : 'topbar.backToGallery')}>
      <FiArrowLeft />
    </button>
    <div>
      <EditableDocumentTitle name={currentTemplate.name} inputLabel={t('topbar.renameLabel')}
        actionLabel={t('topbar.renameAction', { name: currentTemplate.name })} hint={t('topbar.renameHint')}
        validationMessage={t('topbar.renameValidation')} onRename={renameTemplate} />
    </div>
  </> : undefined;

  return (
    <>
    {leaveGuard.dialog}
    <NativeProjectConsumer kind="pdf" onFile={file => handleOpenProjectFile(file, false)} />
    {moreFormatsOpen && currentTemplate && <ExportModal template={currentTemplate} pages={pages} sharedElements={sharedElements}
      pageSettings={pageSettings} onClose={() => setMoreFormatsOpen(false)} />}
    <ProjectImportNotice
      state={projectImport.state}
      labels={{
        opening: t('projectImport.opening'), review: t('projectImport.review'), failed: t('projectImport.failed'),
        uploading: t('projectImport.uploading'), validating: t('projectImport.validating'), assets: t('projectImport.assets'),
        applying: t('projectImport.applying'), cancel: t('projectImport.cancel'), dismiss: t('projectImport.dismiss'),
        openAnyway: t('projectImport.openAnyway'), keepCurrent: t('projectImport.keepCurrent'), preserved: t('projectImport.preserved'),
        missingFeature: feature => t('projectImport.missingFeature', { feature }),
      }}
      onCancel={projectImport.cancel}
      onDismiss={projectImport.dismiss}
      onReviewDecision={projectImport.decideReview}
    />
    {subView === 'code' && !canCode && <section className="designer-document-state" role="alert">{t('common:permissions.requiredMessage')}</section>}
    <>
      {(
        <motion.div
          key="editor"
          className="editor-workspace-host"
          hidden={subView !== 'editor'}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
        >
          <SimplePvadSurface
            workspaceLayout
            active={subView === 'editor'}
            workspaceActions={workspaceActions}
            template={currentTemplate}
            elements={elements}
            pages={pages}
            currentPageIndex={currentPageIndex}
            sharedElements={sharedElements}
            onElementAdd={addElement}
            onElementUpdate={updateElement}
            onElementDelete={deleteElement}
            onElementReorder={reorderElement}
            onPreview={() => setSubView('preview')}
            onBack={() => void handleBack()}
            onPageAdd={addPage}
            onPageDelete={deletePage}
            onPageDuplicate={duplicatePage}
            onPageSelect={setCurrentPage}
            onSharedElementAdd={addSharedElement}
            onSharedElementUpdate={updateSharedElement}
            onSharedElementDelete={deleteSharedElement}
            onPageMove={movePageTo}
            autosaveState={autosave.state}
            autosaveMessage={autosave.message}
            autosaveAutomatic={autosaveAutomatic}
            onAutosaveAutomaticChange={enabled => {
              setAutosaveAutomatic(enabled);
              // Turning automatic saving back on saves what is pending right away.
              if (enabled) void autosave.save();
            }}
            autosaveSavedAt={autosave.savedAt}
            onSave={() => void autosave.save()}
            onCreateVersion={currentTemplate.persistence ? handleCreateVersion : undefined}
            onPublish={currentTemplate.persistence ? handlePublish : undefined}
            onArchive={currentTemplate.persistence ? handleArchive : undefined}
            onTemplateRename={renameTemplate}
            onSelectionChange={setSelectedElementId}
            selectRequest={selectRequest}
            onOpenProject={() => projectInput.current?.click()}
            onSaveProject={() => void handleSaveProject()}
            projectActionPending={projectActionPending}
          />
          <input
            ref={projectInput}
            type="file"
            accept=".pvadp,application/vnd.pvad.pvadp+zip"
            hidden
            onChange={handleOpenProject}
          />
          {autosave.state === 'conflict' && (
            <aside className="designer-save-conflict" role="alert">
              <strong>A newer server draft exists</strong>
              <p>Your local work was not overwritten.</p>
              <div>
                <button type="button" onClick={() => void autosave.reloadServer()}>Reload server version</button>
                <button type="button" onClick={() => void autosave.saveAsNew()}>Save as new template</button>
                <button type="button" onClick={autosave.downloadLocal}>Download local JSON</button>
              </div>
            </aside>
          )}
        </motion.div>
      )}

      {subView === 'preview' && (
        <motion.div
          key="preview"
          className="editor-preview-host"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <LivePreview
            template={currentTemplate}
            pages={pages}
            sharedElements={sharedElements}
            pageSettings={pageSettings}
            onBack={() => void changeView('editor')}
            onExport={() => {
              markExported();
            }}
            workspace={previewToolbar}
          />
        </motion.div>
      )}

      {subView === 'code' && codeViewChosen && !codeWorkspace && canCode && previewToolbar && (
        <motion.div key="code-view" className="editor-preview-host" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          <CodeView template={currentTemplate} pages={pages} sharedElements={sharedElements} pageSettings={pageSettings}
            workspace={previewToolbar} selectedElementId={selectedElementId} onEdit={() => void openCodeWorkspace()}
            onSelectElement={id => setSelectRequest(previous => ({ id, nonce: (previous?.nonce ?? 0) + 1 }))} />
        </motion.div>
      )}

      {canCode && (codeOpened || (subView === 'code' && codeWorkspace)) && (
        <motion.div
          key="code"
          className="editor-workspace-code-host"
          hidden={!(subView === 'code' && codeWorkspace)}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.25 }}
          style={{ height: 'calc(100dvh - var(--hub-header, 56px))' }}
        >
          <LiveCodeEditor
            onBack={() => void changeView('editor')}
            templateId={currentTemplate.persistence?.id}
            templateRevision={currentTemplate.persistence?.revision}
            initialDesign={codeDesign}
            onApply={handleCodeApply}
            onBeforeCompare={autosave.flush}
            headerStart={codeHeaderStart}
            onSaveTemplate={autosave.save}
            flushRef={codeFlush}
            draftScope={`${user?.id ?? 'anonymous'}:${user?.activeOrganizationId ?? 'personal'}`}
          />
        </motion.div>
      )}
    </>
    </>
  );
};

const projectWorkspaceFromApi = (workspace: CodeWorkspace) => ({
  schemaVersion: '1.0' as const,
  revision: workspace.revision,
  baseTemplateRevision: workspace.baseTemplateRevision,
  jsonDraft: workspace.json.source,
  cSharpModelDraft: workspace.cSharpModel.source,
  cSharpPdfDraft: workspace.cSharpPdf.source,
  cSharpBase64Draft: workspace.cSharpBase64.source,
  canonicalDesignJson: JSON.stringify(workspace.canonicalDesign),
  sourceMap: workspace.sourceMap,
});

export default CreatePage;
