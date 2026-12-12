import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FiAlignCenter, FiAlignLeft, FiAlignRight, FiAnchor, FiArrowDown, FiArrowUp, FiBold, FiCheck, FiChevronDown,
  FiCloudOff, FiCopy, FiFileText, FiFilter, FiFolder, FiImage, FiItalic, FiMaximize2, FiMessageSquare,
  FiMinimize2, FiPlus, FiRotateCcw, FiRotateCw, FiSave, FiSearch, FiShield, FiSliders, FiTrash2, FiUpload, FiX,
} from 'react-icons/fi';
import { SpreadsheetGrid, colName, type GridContextTarget } from '../spreadsheet/SpreadsheetGrid';
import { useSpreadsheetStore } from '../spreadsheet/store';
import { SpreadsheetService, type ValidationResult } from '../services/SpreadsheetService';
import { toA1, toA1Range } from '../spreadsheet/types';
import { sheetToCsv, workbookToJson } from '../spreadsheet/io';
import { notify } from '@/notifications/toast';
import { uploadDesignerImage } from '@/services/designerAssetApi';
import { isProjectOperationCancelled, openSpreadsheetProject, saveSpreadsheetProject } from '@/services/designerProjectApi';
import { useProjectImportFlow } from '@/hooks/useProjectImportFlow';
import { useTemplateLoader } from '@/hooks/useTemplateLoader';
import ProjectImportNotice from '@/components/Project/ProjectImportNotice';
import LegacyWorkbookRecovery from '@/components/Project/LegacyWorkbookRecovery';
import NativeProjectConsumer from '@/native/NativeProjectConsumer';
import ExportMenu from '../spreadsheet/workspace/ExportMenu';
import { runAllowedExport, type ExportTarget } from '../spreadsheet/workspace/exportRights';
import { acceptAttribute, importRefusal, readSpreadsheetFile, spreadsheetImportFormats } from '../spreadsheet/importFormats';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import RulesPanel from '../spreadsheet/workspace/RulesPanel';
import SheetTabs from '../spreadsheet/workspace/SheetTabs';
import SheetDialog from '../spreadsheet/workspace/SheetDialog';
import { useDismiss } from '../spreadsheet/workspace/useDismiss';
import { useReplaceGuard } from '../spreadsheet/useReplaceGuard';
import '../styles/spreadsheet.css';
import '../styles/spreadsheet-area.css';

const NUMBER_FORMAT_DEFS: { key: string; value: string | undefined }[] = [
  { key: 'general', value: undefined },
  { key: 'number', value: '#,##0.00' },
  { key: 'currency', value: '"€"#,##0.00' },
  { key: 'percent', value: '0.00%' },
  { key: 'date', value: 'dd.MM.yyyy' },
];
const FONT_FAMILIES = ['Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Courier New', 'Verdana', 'Calibri'];
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];
type Tab = 'home' | 'insert' | 'data' | 'sheet';

const round = (n: number) => (Number.isInteger(n) ? n : Math.round(n * 10000) / 10000);

/** A labelled group in the ribbon. */
const Group: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="sx-group" role="group" aria-label={label}>
    <div className="sx-group-tools">{children}</div>
    <span className="sx-group-label" aria-hidden="true">{label}</span>
  </div>
);

/** Ribbon button: icon with an optional visible label; the label is always the accessible name. */
const Tool: React.FC<{ icon: React.ReactNode; label: string; text?: boolean; onClick: () => void; disabled?: boolean; pressed?: boolean }> = ({ icon, label, text = false, onClick, disabled, pressed }) => (
  <button type="button" className={`sx-tool${text ? ' has-text' : ''}`} onClick={onClick} disabled={disabled} aria-pressed={pressed} aria-label={text ? undefined : label} title={label}>
    {icon}{text && <span>{label}</span>}
  </button>
);

const SpreadsheetEditorPage: React.FC = () => {
  const { t } = useTranslation('spreadsheet');
  const { t: common } = useTranslation('common');
  const { openImportedDesign } = useTemplateLoader();
  const auth = useOptionalDesignerAuth();
  const sheets = useSpreadsheetStore((s) => s.sheets);
  const active = useSpreadsheetStore((s) => s.active);
  const name = useSpreadsheetStore((s) => s.name);
  const computed = useSpreadsheetStore((s) => s.computed);
  const selection = useSpreadsheetStore((s) => s.selection);
  const cellAt = useSpreadsheetStore((s) => s.cellAt);
  const setCellInput = useSpreadsheetStore((s) => s.setCellInput);
  const applyStyle = useSpreadsheetStore((s) => s.applyStyle);
  const applyNumberFormat = useSpreadsheetStore((s) => s.applyNumberFormat);
  const selectionStats = useSpreadsheetStore((s) => s.selectionStats);
  const range = useSpreadsheetStore((s) => s.range);
  const insertRow = useSpreadsheetStore((s) => s.insertRow);
  const deleteRow = useSpreadsheetStore((s) => s.deleteRow);
  const insertCol = useSpreadsheetStore((s) => s.insertCol);
  const deleteCol = useSpreadsheetStore((s) => s.deleteCol);
  const mergeSelection = useSpreadsheetStore((s) => s.mergeSelection);
  const unmergeSelection = useSpreadsheetStore((s) => s.unmergeSelection);
  const setFrozen = useSpreadsheetStore((s) => s.setFrozen);
  const loadWorkbook = useSpreadsheetStore((s) => s.loadWorkbook);
  const loadProject = useSpreadsheetStore((s) => s.loadProject);
  const newWorkbook = useSpreadsheetStore((s) => s.newWorkbook);
  const renameWorkbook = useSpreadsheetStore((s) => s.renameWorkbook);
  const applyServerWorkbook = useSpreadsheetStore((s) => s.applyServerWorkbook);
  const workbookBasis = useSpreadsheetStore((s) => s.workbookBasis);
  const toWire = useSpreadsheetStore((s) => s.toWire);
  const setCellMeta = useSpreadsheetStore((s) => s.setCellMeta);
  const patchSheet = useSpreadsheetStore((s) => s.patchSheet);
  const addImage = useSpreadsheetStore((s) => s.addImage);
  const removeImage = useSpreadsheetStore((s) => s.removeImage);
  const clearRange = useSpreadsheetStore((s) => s.clearRange);
  const undo = useSpreadsheetStore((s) => s.undo);
  const redo = useSpreadsheetStore((s) => s.redo);
  const canUndo = useSpreadsheetStore((s) => s.past.length > 0);
  const canRedo = useSpreadsheetStore((s) => s.future.length > 0);
  const replaceGuard = useReplaceGuard();

  const fileInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const projectInput = useRef<HTMLInputElement>(null);
  const exportLock = useRef(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [fileMenu, setFileMenu] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [context, setContext] = useState<GridContextTarget | null>(null);
  const [dialog, setDialog] = useState<'comment' | 'page' | 'find' | null>(null);
  const [find, setFind] = useState({ find: '', replace: '', matchCase: false });
  const [editing, setEditing] = useState<string | null>(null);
  const projectImport = useProjectImportFlow();
  useDismiss(fileMenuRef, fileMenu, useCallback(() => setFileMenu(false), []));
  useDismiss(checkRef, checkOpen, useCallback(() => setCheckOpen(false), []));
  useDismiss(contextRef, context !== null, useCallback(() => setContext(null), []));

  const { row, col } = selection;
  const cell = cellAt(row, col);
  const sheet = sheets[active];
  const pageSetup = sheet?.pageSetup ?? {};
  const selRange = range ? toA1Range(range.r0, range.c0, range.r1, range.c1) : toA1(row, col);
  const stats = selectionStats();
  const rangeLabel = range ? `${colName(Math.min(range.c0, range.c1))}${Math.min(range.r0, range.r1) + 1}:${colName(Math.max(range.c0, range.c1))}${Math.max(range.r0, range.r1) + 1}` : null;
  const formulaBarValue = cell?.type === 'formula' ? (cell.formula ?? '') : (cell?.value != null ? String(cell.value) : '');
  const barValue = editing ?? formulaBarValue;
  const imageHere = sheet?.images?.find(image => image.row === row && image.col === col);

  const commitBar = () => {
    if (editing != null) setCellInput(row, col, editing);
    setEditing(null);
  };

  const run = async (label: string, task: () => Promise<void>, failure: string) => {
    if (exportLock.current) return;
    exportLock.current = true;
    setBusy(label);
    try {
      await task();
    } catch (err) {
      notify.error(err instanceof Error && err.message ? err.message : failure);
    } finally {
      exportLock.current = false;
      setBusy(null);
    }
  };

  const onImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await run(t('editor.uploadingImage'), async () => {
      const asset = await uploadDesignerImage(file);
      addImage({
        id: crypto.randomUUID(), assetId: asset.id, fileName: asset.fileName ?? file.name, contentType: asset.contentType,
        contentUrl: asset.contentUrl, row, col, width: Math.min(asset.width ?? 160, 320), height: Math.min(asset.height ?? 90, 180),
        altText: asset.fileName ?? file.name,
      });
      notify.success(t('editor.imageStored'));
    }, t('editor.imageUploadFailed'));
  };

  // The same formats and checks as the import page (see importFormats).
  const importFormats = spreadsheetImportFormats(auth?.user);
  const importFile = async (file: File) => {
    await run(t('editor.importing'), async () => {
      loadWorkbook(await readSpreadsheetFile(file));
    }, t('editor.importFailed'));
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const refusal = importRefusal(file, importFormats);
    if (refusal) { notify.error(common(refusal)); return; }
    replaceGuard.guard(() => { void importFile(file); });
  };

  const exportAs = (target: ExportTarget) => run(t('editor.exporting'), async () => {
    // Checked again here: a disabled menu entry alone is no protection.
    const ran = await runAllowedExport(auth?.user, target, async () => {
      const wire = toWire();
      switch (target) {
        case 'xlsx': await SpreadsheetService.exportXlsx(wire); break;
        case 'xls': case 'tsv': await SpreadsheetService.exportServer(wire, target); break;
        case 'csv': SpreadsheetService.exportText(sheetToCsv(sheets[active], computed), name, 'csv'); break;
        case 'json': SpreadsheetService.exportText(workbookToJson(wire), name, 'json'); break;
        case 'pdf': case 'html': case 'png': await SpreadsheetService.render(wire, active, target); break;
        case 'toPdf': {
          const design = await SpreadsheetService.toDesign(wire, active).catch(() => { throw new Error(t('workspace.toPdfFailed')); });
          openImportedDesign(design, `${name}.xlsx`);
          break;
        }
      }
    });
    if (!ran) notify.error(t('workspace.exportMenu.locked'));
  }, target === 'toPdf' ? t('workspace.toPdfFailed') : t('workspace.renderFailed'));

  const saveProject = () => run(t('editor.savingProject'), async () => {
    await saveSpreadsheetProject(await SpreadsheetService.buildPortableWorkbook(toWire()));
    notify.success(t('editor.projectSaved'));
  }, t('editor.projectSaveFailed'));

  const openProjectFile = async (file: File) => {
    if (!file || exportLock.current) return;
    exportLock.current = true;
    setBusy(t('editor.openingProject'));
    let preparedAssets: Awaited<ReturnType<typeof SpreadsheetService.prepareEmbeddedImages>> | undefined;
    try {
      const current = toWire();
      const reservedIds = [current.id, ...current.sheets.flatMap(item => [item.id, ...(item.images ?? []).map(image => image.id)])];
      const signal = projectImport.begin();
      const result = await openSpreadsheetProject(file, reservedIds, { signal, onProgress: projectImport.report });
      if (result.compatibility?.requiresReview) {
        const accepted = await projectImport.review(result.compatibility);
        if (!accepted) return;
      }
      projectImport.stage('assets', 94);
      preparedAssets = await SpreadsheetService.prepareEmbeddedImages(result.document);
      projectImport.stage('applying', 99);
      loadProject(preparedAssets.workbook);
      preparedAssets.commit();
      projectImport.finish();
      notify.success(t('editor.projectOpened'));
    } catch (err) {
      await preparedAssets?.rollback();
      projectImport.fail(err, t('editor.projectOpenFailed'));
      if (!isProjectOperationCancelled(err)) notify.error(err instanceof Error ? err.message : t('editor.projectOpenFailed'));
    } finally {
      exportLock.current = false;
      setBusy(null);
    }
  };

  const validate = () => run(t('editor.validating'), async () => {
    const result = await SpreadsheetService.validate(toWire());
    setValidation(result);
    setCheckOpen(!result.valid);
  }, t('editor.validationFailed'));

  // Sorts the selected range by the active column; without a range, the used rows below the header row.
  const sort = (ascending: boolean) => {
    let target = range ? { r0: Math.min(range.r0, range.r1), r1: Math.max(range.r0, range.r1), c0: Math.min(range.c0, range.c1), c1: Math.max(range.c0, range.c1) } : null;
    if (!target) {
      const used = Object.values(sheet.cells).filter(item => item.type !== 'empty');
      if (used.length === 0) return;
      const maxRow = Math.max(...used.map(item => item.row));
      const maxCol = Math.max(...used.map(item => item.col));
      if (maxRow < 1) return;
      target = { r0: 1, r1: maxRow, c0: 0, c1: maxCol };
    }
    const a1 = toA1Range(target.r0, target.c0, target.r1, target.c1);
    const keyColumn = Math.min(Math.max(col - target.c0, 0), target.c1 - target.c0);
    void run(t('workspace.working'), async () => {
      // The result only applies to the state it was computed from (see applyServerWorkbook).
      const basis = workbookBasis();
      const sorted = await SpreadsheetService.sort(toWire(), active, a1, keyColumn, ascending);
      if (applyServerWorkbook(sorted, basis)) notify.success(t('workspace.sorted', { range: a1 }));
      else notify.warning(t('workspace.staleResult'));
    }, t('workspace.sortFailed'));
  };

  const replaceAll = () => run(t('workspace.working'), async () => {
    const basis = workbookBasis();
    const result = await SpreadsheetService.findReplace(toWire(), find.find, find.replace, find.matchCase);
    if (result.count > 0) {
      if (applyServerWorkbook(result.workbook, basis)) {
        notify.success(t('workspace.findReplace.done', { count: result.count }));
        setDialog(null);
      } else {
        notify.warning(t('workspace.staleResult'));
      }
    } else {
      notify.info(t('workspace.findReplace.none', { find: find.find }));
    }
  }, t('workspace.findReplace.failed'));

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'home', label: t('workspace.tabs.home') },
    { key: 'insert', label: t('workspace.tabs.insert') },
    { key: 'data', label: t('workspace.tabs.data') },
    { key: 'sheet', label: t('workspace.tabs.sheet') },
  ];

  const issues = validation?.issues ?? [];

  return (
    <div className="spreadsheet-root sx-root">
      <NativeProjectConsumer kind="spreadsheet" onFile={openProjectFile} />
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

      <header className="sx-head">
        {editingName !== null ? (
          <input
            className="sx-name-input"
            aria-label={t('workspace.nameLabel')}
            value={editingName}
            autoFocus
            onChange={event => setEditingName(event.target.value)}
            onBlur={() => { renameWorkbook(editingName); setEditingName(null); }}
            onKeyDown={event => {
              if (event.key === 'Enter') { renameWorkbook(editingName); setEditingName(null); }
              if (event.key === 'Escape') setEditingName(null);
            }}
          />
        ) : (
          <button type="button" className="sx-name" onClick={() => setEditingName(name)} aria-label={`${t('workspace.rename')}: ${name}`} title={t('workspace.rename')}>{name}</button>
        )}
        <span className="sx-status" title={t('workspace.storedLocallyHint')}><FiCloudOff aria-hidden="true" />{t('workspace.storedLocally')}</span>
        <span className="sx-head-space" />
        {busy && <span className="sx-busy" role="status">{busy}</span>}
        <Tool icon={<FiRotateCcw aria-hidden="true" />} label={t('editor.undo')} onClick={undo} disabled={!canUndo} />
        <Tool icon={<FiRotateCw aria-hidden="true" />} label={t('editor.redo')} onClick={redo} disabled={!canRedo} />
        <div className="sx-pop-anchor" ref={fileMenuRef}>
          <button type="button" className="sx-btn" aria-haspopup="menu" aria-expanded={fileMenu} onClick={() => setFileMenu(value => !value)}>
            <FiFolder aria-hidden="true" />{t('workspace.file')}<FiChevronDown aria-hidden="true" />
          </button>
          {fileMenu && (
            <div className="sx-pop sx-file-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { setFileMenu(false); replaceGuard.guard(() => newWorkbook()); }}><FiPlus aria-hidden="true" />{t('workspace.fileMenu.newWorkbook')}</button>
              <button type="button" role="menuitem" disabled={Boolean(busy)} onClick={() => { setFileMenu(false); projectInput.current?.click(); }}><FiFolder aria-hidden="true" />{t('workspace.fileMenu.openProject')}</button>
              <button type="button" role="menuitem" disabled={Boolean(busy)} onClick={() => { setFileMenu(false); void saveProject(); }}><FiSave aria-hidden="true" />{t('workspace.fileMenu.saveProject')}</button>
              <button type="button" role="menuitem" onClick={() => { setFileMenu(false); fileInput.current?.click(); }}><FiUpload aria-hidden="true" />{t('workspace.fileMenu.importFile')}</button>
              <hr />
              <div className="sx-file-drafts"><LegacyWorkbookRecovery /></div>
            </div>
          )}
        </div>
        <div className="sx-pop-anchor" ref={checkRef}>
          <button type="button" className="sx-btn" onClick={() => void validate()} disabled={Boolean(busy)} title={t('editor.validateTitle')}>
            <FiCheck aria-hidden="true" />{t('workspace.check')}
          </button>
        </div>
        <ExportMenu onExport={target => void exportAs(target)} busy={Boolean(busy)} />
        <input ref={fileInput} type="file" accept={acceptAttribute(importFormats)} hidden onChange={onImport} />
        <input ref={imageInput} type="file" accept="image/png,image/jpeg" hidden onChange={onImageUpload} />
        <input ref={projectInput} type="file" accept=".pvads" hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void openProjectFile(file); }} />
      </header>

      <div className="sx-tabs" role="tablist" aria-label={t('workspace.tabs.label')}>
        {tabs.map(item => (
          <button key={item.key} type="button" role="tab" id={`sx-tab-${item.key}`} aria-controls="sx-ribbon" aria-selected={tab === item.key}
            className={tab === item.key ? 'is-active' : ''} onClick={() => setTab(item.key)}>{item.label}</button>
        ))}
      </div>
      <div className="sx-ribbon" id="sx-ribbon" role="tabpanel" aria-labelledby={`sx-tab-${tab}`}>
        {tab === 'home' && (
          <>
            <Group label={t('workspace.groups.font')}>
              <select className="sx-select" aria-label={t('editor.font')} value={cell?.style?.fontFamily ?? ''} onChange={(e) => applyStyle({ fontFamily: e.target.value || undefined })}>
                <option value="">{t('editor.font')}</option>
                {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <select className="sx-select is-small" aria-label={t('editor.fontSize')} value={cell?.style?.fontSize ?? ''} onChange={(e) => applyStyle({ fontSize: e.target.value ? Number(e.target.value) : undefined })}>
                <option value="">{t('editor.size')}</option>
                {FONT_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <Tool icon={<FiBold aria-hidden="true" />} label={t('editor.bold')} pressed={Boolean(cell?.style?.bold)} onClick={() => applyStyle({ bold: !cell?.style?.bold })} />
              <Tool icon={<FiItalic aria-hidden="true" />} label={t('editor.italic')} pressed={Boolean(cell?.style?.italic)} onClick={() => applyStyle({ italic: !cell?.style?.italic })} />
              <label className="sx-color" title={t('editor.textColor')}><span aria-hidden="true">A</span>
                <input type="color" aria-label={t('editor.textColor')} value={cell?.style?.color ?? '#111827'} onChange={(e) => applyStyle({ color: e.target.value })} />
              </label>
              <label className="sx-color is-fill" title={t('editor.fillColor')}><span aria-hidden="true" />
                <input type="color" aria-label={t('editor.fillColor')} value={cell?.style?.backgroundColor ?? '#ffffff'} onChange={(e) => applyStyle({ backgroundColor: e.target.value })} />
              </label>
            </Group>
            <Group label={t('workspace.groups.alignment')}>
              <Tool icon={<FiAlignLeft aria-hidden="true" />} label={t('editor.alignLeft')} pressed={cell?.style?.textAlign === 'left'} onClick={() => applyStyle({ textAlign: 'left' })} />
              <Tool icon={<FiAlignCenter aria-hidden="true" />} label={t('editor.alignCenter')} pressed={cell?.style?.textAlign === 'center'} onClick={() => applyStyle({ textAlign: 'center' })} />
              <Tool icon={<FiAlignRight aria-hidden="true" />} label={t('editor.alignRight')} pressed={cell?.style?.textAlign === 'right'} onClick={() => applyStyle({ textAlign: 'right' })} />
              <Tool icon={<FiMaximize2 aria-hidden="true" />} label={t('workspace.actions.merge')} text onClick={mergeSelection} />
              <Tool icon={<FiMinimize2 aria-hidden="true" />} label={t('workspace.actions.unmerge')} onClick={unmergeSelection} />
            </Group>
            <Group label={t('workspace.groups.number')}>
              <select className="sx-select" aria-label={t('editor.numberFormat')} value={cell?.numberFormat ?? ''} onChange={(e) => applyNumberFormat(e.target.value || undefined)}>
                {NUMBER_FORMAT_DEFS.map((f) => <option key={f.key} value={f.value ?? ''}>{t(`editor.numberFormats.${f.key}`)}</option>)}
              </select>
            </Group>
          </>
        )}
        {tab === 'insert' && (
          <>
            <Group label={t('workspace.groups.rows')}>
              <Tool icon={<FiArrowUp aria-hidden="true" />} label={t('workspace.actions.insertRowAbove')} text onClick={() => insertRow(row)} />
              <Tool icon={<FiArrowDown aria-hidden="true" />} label={t('workspace.actions.insertRowBelow')} text onClick={() => insertRow(row + 1)} />
              <Tool icon={<FiTrash2 aria-hidden="true" />} label={t('workspace.actions.deleteRow')} text onClick={() => deleteRow(row)} />
            </Group>
            <Group label={t('workspace.groups.columns')}>
              <Tool icon={<FiPlus aria-hidden="true" />} label={t('workspace.actions.insertColLeft')} text onClick={() => insertCol(col)} />
              <Tool icon={<FiPlus aria-hidden="true" />} label={t('workspace.actions.insertColRight')} text onClick={() => insertCol(col + 1)} />
              <Tool icon={<FiTrash2 aria-hidden="true" />} label={t('workspace.actions.deleteCol')} text onClick={() => deleteCol(col)} />
            </Group>
            <Group label={t('workspace.groups.objects')}>
              <Tool icon={<FiImage aria-hidden="true" />} label={t('workspace.actions.image')} text onClick={() => imageInput.current?.click()} />
              {imageHere && <Tool icon={<FiX aria-hidden="true" />} label={t('workspace.actions.removeImage')} text onClick={() => removeImage(imageHere.id)} />}
              <Tool icon={<FiMessageSquare aria-hidden="true" />} label={t('workspace.actions.comment')} text onClick={() => setDialog('comment')} />
            </Group>
          </>
        )}
        {tab === 'data' && (
          <>
            <Group label={t('workspace.groups.sortFilter')}>
              <Tool icon={<FiArrowDown aria-hidden="true" />} label={t('workspace.actions.sortAsc')} text onClick={() => sort(true)} disabled={Boolean(busy)} />
              <Tool icon={<FiArrowUp aria-hidden="true" />} label={t('workspace.actions.sortDesc')} text onClick={() => sort(false)} disabled={Boolean(busy)} />
              <Tool icon={<FiFilter aria-hidden="true" />} label={`${t('workspace.actions.filter')}: ${selRange}`} text
                pressed={sheet?.autoFilterRange === selRange}
                onClick={() => patchSheet({ autoFilterRange: sheet?.autoFilterRange === selRange ? undefined : selRange })} />
            </Group>
            <Group label={t('workspace.groups.find')}>
              <Tool icon={<FiSearch aria-hidden="true" />} label={t('workspace.actions.findReplace')} text onClick={() => setDialog('find')} />
            </Group>
            <Group label={t('workspace.groups.rules')}>
              <Tool icon={<FiSliders aria-hidden="true" />} label={t('workspace.actions.rules')} text pressed={rulesOpen} onClick={() => setRulesOpen(value => !value)} />
            </Group>
          </>
        )}
        {tab === 'sheet' && (
          <>
            <Group label={t('workspace.groups.view')}>
              <Tool icon={<FiAnchor aria-hidden="true" />} label={t('workspace.actions.freeze')} text onClick={() => setFrozen(row, col)} />
              <Tool icon={<FiX aria-hidden="true" />} label={t('workspace.actions.unfreeze')} text onClick={() => setFrozen(0, 0)} />
            </Group>
            <Group label={t('workspace.groups.page')}>
              <Tool icon={<FiFileText aria-hidden="true" />} label={t('workspace.actions.pageSetup')} text onClick={() => setDialog('page')} />
              <Tool icon={<FiShield aria-hidden="true" />} label={t('workspace.actions.protect')} text pressed={sheet?.protection?.protected ?? false}
                onClick={() => patchSheet({ protection: sheet?.protection?.protected ? undefined : { protected: true } })} />
            </Group>
          </>
        )}
      </div>

      <div className="spreadsheet-formula-bar">
        <span className="ss-namebox">{colName(col)}{row + 1}</span>
        <input
          className="ss-formula-input"
          aria-label={t('editor.formulaPlaceholder')}
          value={barValue}
          placeholder={t('editor.formulaPlaceholder')}
          onChange={(e) => setEditing(e.target.value)}
          onBlur={commitBar}
          onKeyDown={(e) => { if (e.key === 'Enter') commitBar(); if (e.key === 'Escape') setEditing(null); }}
        />
      </div>

      <div className={`sx-body${rulesOpen ? ' has-side' : ''}`}>
        <div className="spreadsheet-grid-wrap">
          <SpreadsheetGrid onContextMenu={setContext} />
        </div>
        {rulesOpen && <RulesPanel range={selRange} onClose={() => setRulesOpen(false)} />}
      </div>

      <footer className="sx-foot">
        <SheetTabs />
        <span className="sx-head-space" />
        <span className="sx-stats">
          {rangeLabel && <span className="sx-stats-range">{rangeLabel}</span>}
          <span>{t('editor.sum')} <strong>{round(stats.sum)}</strong></span>
          <span>{t('editor.avg')} <strong>{stats.avg != null ? round(stats.avg) : '—'}</strong></span>
          <span>{t('editor.count')} <strong>{stats.count}</strong></span>
        </span>
        {validation && (
          <div className="sx-pop-anchor">
            <button type="button" className={`sx-check${validation.valid ? ' is-ok' : ' is-warn'}`} onClick={() => setCheckOpen(value => !value)} aria-expanded={checkOpen}>
              <FiCheck aria-hidden="true" />{validation.valid ? t('workspace.checkOk') : t('workspace.checkIssues', { count: issues.length })}
            </button>
            {checkOpen && issues.length > 0 && (
              <div className="sx-pop sx-check-pop" role="dialog" aria-label={t('workspace.checkIssues', { count: issues.length })}>
                <ul>
                  {issues.slice(0, 8).map((issue, index) => <li key={index} className={`is-${issue.severity}`}><code>{issue.path}</code> {issue.message}</li>)}
                </ul>
                {issues.length > 8 && <p className="sx-muted">{t('editor.andMoreIssues', { count: issues.length - 8 })}</p>}
              </div>
            )}
          </div>
        )}
      </footer>

      {context && (
        <div ref={contextRef} className="sx-pop sx-context" role="menu" style={{ left: Math.min(context.x, window.innerWidth - 240), top: Math.min(context.y, window.innerHeight - 340) }}>
          <button type="button" role="menuitem" onClick={() => { void navigator.clipboard?.writeText(String(computed(row, col) ?? '')); setContext(null); }}><FiCopy aria-hidden="true" />{t('workspace.actions.copy')}</button>
          <button type="button" role="menuitem" onClick={() => { clearRange(); setContext(null); }}><FiX aria-hidden="true" />{t('workspace.actions.clear')}</button>
          <hr />
          <button type="button" role="menuitem" onClick={() => { insertRow(context.row); setContext(null); }}><FiArrowUp aria-hidden="true" />{t('workspace.actions.insertRowAbove')}</button>
          <button type="button" role="menuitem" onClick={() => { insertRow(context.row + 1); setContext(null); }}><FiArrowDown aria-hidden="true" />{t('workspace.actions.insertRowBelow')}</button>
          <button type="button" role="menuitem" onClick={() => { insertCol(context.col); setContext(null); }}><FiPlus aria-hidden="true" />{t('workspace.actions.insertColLeft')}</button>
          <button type="button" role="menuitem" onClick={() => { insertCol(context.col + 1); setContext(null); }}><FiPlus aria-hidden="true" />{t('workspace.actions.insertColRight')}</button>
          {context.kind === 'cell'
            ? <button type="button" role="menuitem" className="is-danger" onClick={() => { deleteRow(context.row); setContext(null); }}><FiTrash2 aria-hidden="true" />{t('workspace.actions.deleteRow')}</button>
            : null}
          <button type="button" role="menuitem" className="is-danger" onClick={() => { deleteCol(context.col); setContext(null); }}><FiTrash2 aria-hidden="true" />{t('workspace.actions.deleteCol')}</button>
          <hr />
          <button type="button" role="menuitem" onClick={() => { setContext(null); setDialog('comment'); }}><FiMessageSquare aria-hidden="true" />{t('workspace.actions.comment')}</button>
          <button type="button" role="menuitem" onClick={() => { setFrozen(context.row, context.col); setContext(null); }}><FiAnchor aria-hidden="true" />{t('workspace.actions.freeze')}</button>
        </div>
      )}

      {dialog === 'comment' && (
        <SheetDialog title={`${t('workspace.dialogs.comment')} · ${colName(col)}${row + 1}`} onClose={() => setDialog(null)} onSubmit={() => setDialog(null)}
          actions={<button type="submit" className="sx-btn is-primary">{t('workspace.dialogs.save')}</button>}>
          <label className="sx-dialog-field">{t('editor.comment')}
            <textarea data-autofocus rows={3} value={cell?.comment ?? ''} onChange={(e) => setCellMeta(row, col, { comment: e.target.value, hyperlink: cell?.hyperlink })} />
          </label>
          <label className="sx-dialog-field">{t('editor.hyperlink')}
            <input type="url" placeholder={t('editor.hyperlinkPlaceholder')} value={cell?.hyperlink ?? ''} onChange={(e) => setCellMeta(row, col, { hyperlink: e.target.value, comment: cell?.comment })} />
          </label>
        </SheetDialog>
      )}

      {dialog === 'page' && (
        <SheetDialog title={t('workspace.actions.pageSetup')} onClose={() => setDialog(null)} onSubmit={() => setDialog(null)}
          actions={<button type="submit" className="sx-btn is-primary">{t('workspace.dialogs.save')}</button>}>
          <label className="sx-dialog-field">{t('editor.orientation')}
            <select data-autofocus value={pageSetup.orientation ?? 'portrait'} onChange={(e) => patchSheet({ pageSetup: { ...pageSetup, orientation: e.target.value } })}>
              <option value="portrait">{t('editor.portrait')}</option>
              <option value="landscape">{t('editor.landscape')}</option>
            </select>
          </label>
          <label className="sx-dialog-field">{t('editor.header')}
            <input value={pageSetup.header ?? ''} onChange={(e) => patchSheet({ pageSetup: { ...pageSetup, header: e.target.value } })} />
          </label>
          <label className="sx-dialog-field">{t('editor.footer')}
            <input value={pageSetup.footer ?? ''} onChange={(e) => patchSheet({ pageSetup: { ...pageSetup, footer: e.target.value } })} />
          </label>
        </SheetDialog>
      )}

      {dialog === 'find' && (
        <SheetDialog title={t('workspace.findReplace.title')} onClose={() => setDialog(null)} onSubmit={() => { if (find.find) void replaceAll(); }}
          actions={<>
            <button type="button" className="sx-btn" onClick={() => setDialog(null)}>{t('workspace.dialogs.cancel')}</button>
            <button type="submit" className="sx-btn is-primary" disabled={!find.find || Boolean(busy)}>{t('workspace.findReplace.run')}</button>
          </>}>
          <label className="sx-dialog-field">{t('workspace.findReplace.find')}
            <input data-autofocus value={find.find} onChange={e => setFind({ ...find, find: e.target.value })} />
          </label>
          <label className="sx-dialog-field">{t('workspace.findReplace.replace')}
            <input value={find.replace} onChange={e => setFind({ ...find, replace: e.target.value })} />
          </label>
          <label className="sx-dialog-check"><input type="checkbox" checked={find.matchCase} onChange={e => setFind({ ...find, matchCase: e.target.checked })} />{t('workspace.findReplace.matchCase')}</label>
        </SheetDialog>
      )}

      {replaceGuard.element}
    </div>
  );
};

export default SpreadsheetEditorPage;
