/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import LiveCodeEditor from '@/components/CodeEditor/LiveCodeEditor';
import { leftCodeDrafts } from '@/components/CodeEditor/leftCodeDrafts';
import type { ParsedDesign } from '@/components/CodeEditor/CodePreviewPane';
import { notify } from '@/notifications/toast';
import {
  applyCodeDraft,
  compareCodeDraft,
  validateCodeDraft,
  restoreCodeDraft,
  convertCodeDraft,
  executeCodeDraft,
  getCodeWorkspace,
  saveCodeDraft,
} from '@/services/codeWorkspaceApi';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
  .IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// Text typed into the editor whose debounced onChange has not fired yet.
let unflushedTyping: string | null = null;
// Like Monaco's alternative version id: each distinct editor state has an id, and undoing back to a
// state returns its id again.
const editorVersions = new Map<string, number>();
const versionOf = (text: string) => {
  if (!editorVersions.has(text)) editorVersions.set(text, editorVersions.size + 1);
  return editorVersions.get(text)!;
};
const INVALID_JSON = '{ "name": "Broken", "pages": [';

jest.mock('@/components/CodeEditor/JsonEditorPane', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  return {
    __esModule: true,
    default: forwardRef(({ value, onChange }: { value: string; onChange: (value: string) => void }, ref: unknown) => {
      useImperativeHandle(ref, () => ({
        format: () => undefined, focus: () => undefined, revealLine: () => undefined, replaceContent: () => false,
        getValue: () => unflushedTyping ?? value,
        getVersion: () => versionOf(unflushedTyping ?? value),
      }));
      return (
        <section>
          <output data-testid="draft">{value}</output>
          <button onClick={() => onChange(JSON.stringify(changedDesign))}>edit draft</button>
          <button onClick={() => onChange(JSON.stringify({ ...changedDesign, name: 'Newer edit' }))}>edit again</button>
          <button onClick={() => onChange(INVALID_JSON)}>type invalid json</button>
          <button onClick={() => { if (unflushedTyping !== null) onChange(unflushedTyping); }}>debounce fires</button>
        </section>
      );
    }),
  };
});

jest.mock('@/components/CodeEditor/CodePreviewPane', () => ({
  __esModule: true,
  default: ({ parsed, pdfBlobUrl }: { parsed: { name?: string } | null; pdfBlobUrl?: string | null }) => (
    <output data-testid="preview">{pdfBlobUrl ? 'pdf-ready' : parsed?.name ?? 'empty'}</output>
  ),
}));

jest.mock('@/notifications/toast', () => ({
  notify: { success: jest.fn(), info: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

jest.mock('@/services/ExportService', () => ({
  ExportService: { exportJsonToPDF: jest.fn() },
}));

jest.mock('@/services/codeWorkspaceApi', () => {
  const actual = jest.requireActual('@/services/codeWorkspaceApi');
  return {
    ...actual,
    getCodeWorkspace: jest.fn(),
    saveCodeDraft: jest.fn(),
    validateCodeDraft: jest.fn(),
    convertCodeDraft: jest.fn(),
    executeCodeDraft: jest.fn(),
    applyCodeDraft: jest.fn(),
    compareCodeDraft: jest.fn(),
    restoreCodeDraft: jest.fn(),
  };
});

const initialDesign: ParsedDesign = {
  id: 'design-1',
  name: 'Original',
  pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 10, y: 20, width: 100, height: 20 }] }],
};

const changedDesign: ParsedDesign = {
  ...initialDesign,
  name: 'Changed',
  pages: [{ ...initialDesign.pages[0], elements: [...initialDesign.pages[0].elements, { id: 'line', type: 'line', x: 10, y: 50, width: 100, height: 1 }] }],
};

const workspace = (revision = 1) => ({
  id: 'workspace-1',
  templateId: 'template-1',
  revision,
  baseTemplateRevision: 4,
  persisted: true,
  json: { source: JSON.stringify(initialDesign), checksum: 'json-checksum' },
  cSharpModel: { source: '', checksum: '' },
  cSharpPdf: { source: '', checksum: '' },
  cSharpBase64: { source: '', checksum: '' },
  canonicalDesign: initialDesign,
  sourceMap: [],
  canonicalChecksum: 'canonical-checksum',
  updatedAt: '2026-08-16T00:00:00Z',
});

const getMock = getCodeWorkspace as jest.MockedFunction<typeof getCodeWorkspace>;
const saveMock = saveCodeDraft as jest.MockedFunction<typeof saveCodeDraft>;
const convertMock = convertCodeDraft as jest.MockedFunction<typeof convertCodeDraft>;
const applyMock = applyCodeDraft as jest.MockedFunction<typeof applyCodeDraft>;
const compareMock = compareCodeDraft as jest.MockedFunction<typeof compareCodeDraft>;
const executeMock = executeCodeDraft as jest.MockedFunction<typeof executeCodeDraft>;
const restoreMock = restoreCodeDraft as jest.MockedFunction<typeof restoreCodeDraft>;
const roots: Root[] = [];

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

const flushRef: { current: (() => Promise<void>) | null } = { current: null };

async function renderWorkspace(onApply = jest.fn(), onBeforeCompare = jest.fn().mockResolvedValue(undefined)) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push(root);
  await act(async () => root.render(
    <LiveCodeEditor
      onBack={jest.fn()}
      templateId="template-1"
      templateRevision={4}
      initialDesign={initialDesign}
      onApply={onApply}
      onBeforeCompare={onBeforeCompare}
      flushRef={flushRef}
    />,
  ));
  await flush();
  return { container, onApply };
}

function button(container: HTMLElement, text: string): HTMLButtonElement {
  const result = [...container.querySelectorAll('button')]
    .find(candidate => candidate.textContent?.includes(text));
  if (!result) throw new Error(`Button '${text}' was not found.`);
  return result;
}

function more(container: HTMLElement): HTMLButtonElement {
  const result = container.querySelector<HTMLButtonElement>('button[aria-label="menu.more"]');
  if (!result) throw new Error('More menu was not found.');
  return result;
}

describe('Code workspace', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    leftCodeDrafts.endSession();
    unflushedTyping = null;
    editorVersions.clear();
    getMock.mockResolvedValue(workspace());
    saveMock.mockResolvedValue(workspace(2));
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true, value: function (this: HTMLDialogElement) { this.open = true; },
    });
  });

  afterEach(() => {
    roots.splice(0).forEach(root => act(() => root.unmount()));
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    document.body.replaceChildren();
  });

  test('autosaves only after the two-second editing pause', async () => {
    const { container } = await renderWorkspace();

    act(() => button(container, 'edit draft').click());
    act(() => jest.advanceTimersByTime(1999));
    expect(saveMock).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    await flush();

    expect(saveMock).toHaveBeenCalledWith(
      'template-1',
      1,
      'json',
      JSON.stringify(changedDesign),
    );
    expect(container.textContent).toContain('status.saved');
  });

  test('reviews a conversion before applying it and can restore the JSON draft', async () => {
    const converted = {
      sourceLanguage: 'json' as const,
      targetLanguage: 'csharpModel' as const,
      fidelity: 'exact' as const,
      documentFidelity: 'exact' as const,
      sourcePreservation: 'regenerated' as const,
      generatedSource: 'return DesignExportDtoFromGeneratedCode();',
      canonicalDesign: changedDesign,
      diagnostics: [],
      sourceMap: [],
      sourceChecksum: 'source',
      resultChecksum: 'result',
      canonicalChecksum: 'canonical',
    };
    convertMock.mockResolvedValue(converted);
    compareMock.mockResolvedValue({ templateRevision: 6, workspaceRevision: 1, baseTemplateRevision: 4,
      templateDesign: initialDesign, conversion: converted });
    applyMock.mockResolvedValue({
      templateRevision: 5,
      workspaceRevision: 2,
      conversion: converted,
    });
    const { container, onApply } = await renderWorkspace();

    act(() => button(container, 'actions.convertTo').click());
    await act(async () => button(container, 'actions.convertInto').click());
    await flush();
    expect(convertMock).toHaveBeenCalledWith('template-1', 'json', 'csharpModel', expect.any(String));
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain('workspace.added');
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain('1');

    act(() => button(container, 'actions.accept').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('DesignExportDtoFromGeneratedCode');

    await act(async () => button(container, 'actions.apply').click());
    await flush();
    expect(applyMock).not.toHaveBeenCalled();
    expect(container.querySelector('dialog')?.textContent).toContain('applyReview.staleBase');
    await act(async () => button(container, 'applyReview.confirm').click());
    expect(applyMock).toHaveBeenCalledWith(
      'template-1',
      1,
      6,
      'csharpModel',
      converted.generatedSource,
      'canonical',
    );
    expect(onApply).toHaveBeenCalledWith(changedDesign, 5);

    // After applying, the design is the converted one; a later reset returns to exactly that.
    restoreMock.mockResolvedValue({ ...workspace(3), json: { source: JSON.stringify(changedDesign), checksum: 'c' }, canonicalDesign: changedDesign });
    act(() => button(container, 'lang.json').click());
    act(() => button(container, 'edit again').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Newer edit');
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    // Resetting asks first; nothing changes until it is confirmed.
    expect(container.querySelector('dialog')?.textContent).toContain('restoreReview.json');
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(restoreMock).toHaveBeenCalledWith('template-1', 2, 'json');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Changed');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).not.toContain('Newer edit');
  });

  test('shows independent JSON, model, PDF, and FromBase64String tabs', async () => {
    const { container } = await renderWorkspace();

    expect(container.textContent).toContain('lang.json');
    expect(container.textContent).toContain('lang.csharpDto');
    expect(container.textContent).toContain('lang.csharpCode');
    expect(container.textContent).toContain('lang.csharpBase64');
  });

  test('projects workspace failure text without changing errors or editor source', async () => {
    const failure = new Error('PVADCODE042: The code execution worker returned no result.');
    getMock.mockRejectedValueOnce(failure);
    const { container } = await renderWorkspace();
    expect(container.querySelector('[role="alert"]')?.textContent)
      .toBe('PVADCODE042: The code execution worker returned no result.');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign, null, 2));
    expect(failure.message).toBe('PVADCODE042: The code execution worker returned no result.');
  });

  const comparison = () => ({
    templateRevision: 8, workspaceRevision: 1, baseTemplateRevision: 4,
    templateDesign: changedDesign,
    conversion: {
      sourceLanguage: 'json' as const, targetLanguage: 'json' as const,
      fidelity: 'exact' as const, documentFidelity: 'exact' as const, sourcePreservation: 'preserved' as const,
      generatedSource: JSON.stringify(initialDesign), canonicalDesign: initialDesign,
      diagnostics: [], sourceMap: [], sourceChecksum: 'source', resultChecksum: 'result', canonicalChecksum: 'reviewed',
    },
  });

  test('cancelling a stale-base comparison preserves all drafts and performs no mutation', async () => {
    compareMock.mockResolvedValue(comparison());
    getMock.mockResolvedValue({ ...workspace(), cSharpModel: { source: '// my draft', checksum: 'model' } });
    const { container, onApply } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    await act(async () => button(container, 'actions.apply').click());
    expect(container.querySelector('dialog')?.textContent).toContain('applyReview.currentDesigner');
    act(() => button(container, 'actions.cancel').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(changedDesign));
    act(() => button(container, 'lang.csharpDto').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe('// my draft');
    expect(applyMock).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
    expect(saveMock).not.toHaveBeenCalled();
  });

  test('preserves drafts and demands a new comparison after a competing server edit', async () => {
    compareMock.mockResolvedValue(comparison());
    applyMock.mockRejectedValue(Object.assign(new Error('Compare again.'), { status: 409 }));
    const { container, onApply } = await renderWorkspace();
    await act(async () => button(container, 'actions.apply').click());
    await act(async () => button(container, 'applyReview.confirm').click());
    expect(container.querySelector('dialog')).toBeNull();
    expect(container.textContent).toContain('status.conflict');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign));
    expect(onApply).not.toHaveBeenCalled();
    await act(async () => button(container, 'actions.apply').click());
    expect(compareMock).toHaveBeenCalledTimes(2);
  });

  test('waits for visual autosave before comparison and stops if it fails', async () => {
    const flush = jest.fn().mockRejectedValue(new Error('Unsaved visual conflict.'));
    const { container } = await renderWorkspace(jest.fn(), flush);
    await act(async () => button(container, 'actions.apply').click());
    expect(flush).toHaveBeenCalledTimes(1);
    expect(compareMock).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('applyReview.saveRequired');
  });

  test('shows generated-code preview only for the exact source that produced it', async () => {
    getMock.mockResolvedValue({
      ...workspace(),
      cSharpModel: { source: 'return ExistingModel();', checksum: 'model-checksum' },
    });
    executeMock.mockResolvedValue({
      success: true,
      canonicalDesign: changedDesign,
      diagnostics: [],
      sourceMap: [],
      fidelity: 'exact',
    });
    const { container } = await renderWorkspace();

    act(() => button(container, 'lang.csharpDto').click());
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('empty');

    await act(async () => button(container, 'actions.run').click());
    await flush();
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Changed');

    act(() => button(container, 'edit draft').click());
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('empty');
  });

  test('keeps a generated PDF across tab switches and invalidates it after editing its source', async () => {
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: jest.fn(() => 'blob:pvad-code') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: jest.fn() });
    getMock.mockResolvedValue({
      ...workspace(),
      cSharpPdf: { source: 'return ExistingPdf();', checksum: 'pdf-checksum' },
    });
    executeMock.mockResolvedValue({
      success: true,
      canonicalDesign: changedDesign,
      pdfBytes: btoa('%PDF-1.7'),
      diagnostics: [],
      sourceMap: [],
      fidelity: 'exact',
    });
    const { container } = await renderWorkspace();

    act(() => button(container, 'lang.csharpCode').click());
    await act(async () => button(container, 'actions.run').click());
    await flush();
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('pdf-ready');

    let downloadName = '';
    const download = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadName = this.download;
    });
    try {
      act(() => more(container).click());
      await act(async () => button(container, 'exportPdf').click());
      expect(download).toHaveBeenCalledTimes(1);
      expect(downloadName).toBe('pvad-code.pdf');
    } finally {
      download.mockRestore();
    }

    act(() => button(container, 'lang.json').click());
    act(() => button(container, 'lang.csharpCode').click());
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('pdf-ready');

    act(() => button(container, 'edit draft').click());
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('empty');
  });

  test('shows a conflict when another workspace revision wins', async () => {
    const conflict = Object.assign(new Error('Workspace revision is stale.'), { status: 409 });
    saveMock.mockRejectedValue(conflict);
    const { container } = await renderWorkspace();

    act(() => button(container, 'edit draft').click());
    act(() => jest.advanceTimersByTime(2000));
    await flush();

    expect(container.textContent).toContain('status.conflict');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Workspace revision is stale.');
  });

  test('does not mark a newer edit saved when an older request completes', async () => {
    let finish!: (value: ReturnType<typeof workspace>) => void;
    saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    act(() => jest.advanceTimersByTime(2000));
    act(() => button(container, 'edit again').click());
    await act(async () => finish(workspace(2)));
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Newer edit');
    expect(container.textContent).toContain('status.modified');
    act(() => jest.advanceTimersByTime(2000));
    await flush();
    expect(saveMock.mock.calls[1]).toEqual(['template-1', 2, 'json', JSON.stringify({ ...changedDesign, name: 'Newer edit' })]);
  });

  test('lists problems with their line and counts them', async () => {
    (validateCodeDraft as jest.Mock).mockResolvedValue({ diagnostics: [
      { code: 'PVADCODE012', severity: 'error', message: 'Unknown method Size.', line: 6 },
      { code: 'PVADCODE020', severity: 'warning', message: 'Font is not embedded.', line: 5 },
    ] });
    const { container } = await renderWorkspace();
    expect(container.textContent).toContain('problems.none');
    await act(async () => button(container, 'actions.validate').click());
    await flush();
    const problems = container.querySelectorAll('.lce-problem');
    expect(problems).toHaveLength(2);
    expect(problems[0].textContent).toContain('Unknown method Size.');
    expect(problems[0].textContent).toContain('PVADCODE012');
    expect(container.textContent).toContain('problems.errors');
    expect(container.textContent).toContain('problems.warnings');
    expect(container.textContent).toContain('status.invalid');
  });

  test('inserts an example only after confirmation', async () => {
    const { container } = await renderWorkspace();
    act(() => more(container).click());
    act(() => button(container, 'menu.insertExample').click());
    expect(container.querySelector('dialog')?.textContent).toContain('examples.replaces');
    act(() => button(container, 'actions.cancel').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign));

    act(() => more(container).click());
    act(() => button(container, 'menu.insertExample').click());
    act(() => button(container, 'examples.insert').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('"pages"');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).not.toBe(JSON.stringify(initialDesign));
    expect(container.textContent).toContain('status.modified');
  });

  test('without a saved template it explains why and offers to save instead of failing later', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push(root);
    const save = jest.fn().mockResolvedValue(undefined);
    await act(async () => root.render(
      <LiveCodeEditor onBack={jest.fn()} initialDesign={initialDesign} onApply={jest.fn()} onSaveTemplate={save} />,
    ));
    expect(container.textContent).toContain('workspace.saveFirstTitle');
    expect(button(container, 'actions.validate').disabled).toBe(true);
    expect(button(container, 'actions.run').disabled).toBe(true);
    await act(async () => button(container, 'workspace.saveTemplate').click());
    expect(save).toHaveBeenCalledTimes(1);
  });

  test('shows the changes against the design in their own tab', async () => {
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    act(() => button(container, 'previewTabs.changes').click());
    const changes = container.querySelector('[data-testid="code-changes"]');
    expect(changes?.textContent).toContain('page-1/line');
  });

  test('reset returns the JSON design to the canonical design, not to the edited live preview (N-U-01)', async () => {
    restoreMock.mockResolvedValue({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } });
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Changed');

    // Cancelling keeps the draft.
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    act(() => button(container, 'actions.cancel').click());
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Changed');
    expect(restoreMock).not.toHaveBeenCalled();

    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(restoreMock).toHaveBeenCalledWith('template-1', 1, 'json');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign));
    expect(container.querySelector('[data-testid="draft"]')?.textContent).not.toContain('"line"');
    // "Up to date" only reflects what the server stored; nothing is left to autosave.
    act(() => { jest.advanceTimersByTime(2500); });
    await flush();
    expect(saveMock).not.toHaveBeenCalled();
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
  });

  test('reset replaces syntactically invalid JSON with the canonical design; cancel keeps it', async () => {
    restoreMock.mockResolvedValue({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } });
    const { container } = await renderWorkspace();
    act(() => button(container, 'type invalid json').click());
    const draft = () => container.querySelector('[data-testid="draft"]')?.textContent;
    const problems = () => container.querySelector('section.lce-problems')?.textContent ?? '';
    expect(draft()).toBe(INVALID_JSON);
    expect(problems()).toContain('errors.syntaxError');
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('empty');

    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    act(() => button(container, 'actions.cancel').click());
    expect(restoreMock).not.toHaveBeenCalled();
    expect(draft()).toBe(INVALID_JSON);
    expect(problems()).toContain('errors.syntaxError');

    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(restoreMock).toHaveBeenCalledWith('template-1', 1, 'json');
    expect(draft()).toBe(JSON.stringify(initialDesign));
    expect(problems()).not.toContain('errors.syntaxError');
    expect(problems()).toContain('problems.none');
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Original');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
  });

  test('reset also works after a C# run', async () => {
    restoreMock
      .mockResolvedValueOnce({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } })
      .mockResolvedValueOnce({ ...workspace(3), cSharpPdf: { source: '', checksum: '' } });
    executeMock.mockResolvedValue({ success: true, canonicalDesign: changedDesign, diagnostics: [], sourceMap: [], fidelity: 'exact' });
    getMock.mockResolvedValue({ ...workspace(), cSharpPdf: { source: 'return Pdf();', checksum: 'p' } });
    const { container } = await renderWorkspace();
    await act(async () => { button(container, 'edit draft').click(); });
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign));

    act(() => button(container, 'lang.csharpCode').click());
    await act(async () => button(container, 'actions.run').click());
    await flush();
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    expect(container.querySelector('dialog')?.textContent).toContain('restoreReview.csharp');
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(restoreMock).toHaveBeenLastCalledWith('template-1', 2, 'csharpPdf');
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe('');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.outdated');
  });

  test('code typed while a reset is pending survives the late answer and is saved on the new revision', async () => {
    let answer!: (value: ReturnType<typeof workspace>) => void;
    restoreMock.mockImplementationOnce(() => new Promise(resolve => { answer = resolve as typeof answer; }));
    saveMock.mockResolvedValue(workspace(3));
    const { container } = await renderWorkspace();
    const draft = () => container.querySelector('[data-testid="draft"]')?.textContent;
    const newer = JSON.stringify({ ...changedDesign, name: 'Newer edit' });
    act(() => button(container, 'edit draft').click());
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    act(() => button(container, 'edit again').click());
    expect(draft()).toBe(newer);

    await act(async () => answer({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } }));
    await flush();
    expect(draft()).toBe(newer);
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Newer edit');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.modified');

    act(() => jest.advanceTimersByTime(2000));
    await flush();
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledWith('template-1', 2, 'json', newer);
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
  });

  test('keystrokes still waiting in the editor debounce are not overwritten by a late reset', async () => {
    let answer!: (value: ReturnType<typeof workspace>) => void;
    restoreMock.mockImplementationOnce(() => new Promise(resolve => { answer = resolve as typeof answer; }));
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    unflushedTyping = '{ "name": "Still typing"';

    await act(async () => answer({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } }));
    await flush();
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe('{ "name": "Still typing"');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.modified');
    expect(container.querySelector('section.lce-problems')?.textContent).toContain('errors.syntaxError');
  });

  test('typing not yet reported before the confirmation is discarded by the reset, also when its debounce fires late', async () => {
    let answer!: (value: ReturnType<typeof workspace>) => void;
    restoreMock.mockImplementationOnce(() => new Promise(resolve => { answer = resolve as typeof answer; }));
    const { container } = await renderWorkspace();
    const draft = () => container.querySelector('[data-testid="draft"]')?.textContent;
    const discarded = JSON.stringify(changedDesign);
    // Typed before the confirmation; the editor has not reported it yet.
    unflushedTyping = discarded;
    expect(draft()).toBe(JSON.stringify(initialDesign));
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    // The pending debounce reports that earlier text while the request runs; nothing is typed afterwards.
    act(() => button(container, 'debounce fires').click());
    expect(draft()).toBe(discarded);

    await act(async () => answer({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } }));
    unflushedTyping = null; // the editor was rebuilt with the canonical source
    await flush();
    expect(draft()).toBe(JSON.stringify(initialDesign));
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Original');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');

    act(() => jest.advanceTimersByTime(5000));
    await flush();
    expect(saveMock).not.toHaveBeenCalled();
  });

  test('typing not yet reported before the confirmation is discarded when no debounce fires', async () => {
    restoreMock.mockResolvedValue({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } });
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    unflushedTyping = JSON.stringify({ ...changedDesign, name: 'Typed before confirm' });
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    unflushedTyping = null;
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(initialDesign));
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
    act(() => jest.advanceTimersByTime(5000));
    await flush();
    expect(saveMock).not.toHaveBeenCalled();
  });

  test('undo back to the confirmed text during a reset does not bring back the undone intermediate edit', async () => {
    let answer!: (value: ReturnType<typeof workspace>) => void;
    restoreMock.mockImplementationOnce(() => new Promise(resolve => { answer = resolve as typeof answer; }));
    const { container } = await renderWorkspace();
    const draft = () => container.querySelector('[data-testid="draft"]')?.textContent;
    const preview = () => container.querySelector('[data-testid="preview"]')?.textContent;
    act(() => button(container, 'edit draft').click());
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    // While the request runs: a newer edit is reported, then undone in the editor (not reported yet).
    act(() => button(container, 'edit again').click());
    expect(draft()).toContain('Newer edit');
    unflushedTyping = JSON.stringify(changedDesign);

    await act(async () => answer({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } }));
    unflushedTyping = null; // the editor was rebuilt with the canonical source
    await flush();
    expect(draft()).toBe(JSON.stringify(initialDesign));
    expect(preview()).toBe('Original');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
    act(() => jest.advanceTimersByTime(5000));
    await flush();
    expect(saveMock).not.toHaveBeenCalled();
  });

  test('an edit after the confirmation that is still unreported wins over an older reported intermediate', async () => {
    let answer!: (value: ReturnType<typeof workspace>) => void;
    restoreMock.mockImplementationOnce(() => new Promise(resolve => { answer = resolve as typeof answer; }));
    saveMock.mockResolvedValue(workspace(3));
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    act(() => button(container, 'edit again').click());
    const latest = JSON.stringify({ ...changedDesign, name: 'Latest' });
    unflushedTyping = latest;

    await act(async () => answer({ ...workspace(2), json: { source: JSON.stringify(initialDesign), checksum: 'j' } }));
    await flush();
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(latest);
    expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Latest');
    expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.modified');
    // The pending debounce later reports the same latest text; it cannot bring back the intermediate.
    act(() => button(container, 'debounce fires').click());
    act(() => jest.advanceTimersByTime(2000));
    await flush();
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledWith('template-1', 2, 'json', latest);
  });

  test('a failed reset keeps the draft and reports the conflict', async () => {
    restoreMock.mockRejectedValue(Object.assign(new Error('The workspace changed. Reload it before restoring.'), { status: 409 }));
    const { container } = await renderWorkspace();
    act(() => button(container, 'edit draft').click());
    act(() => more(container).click());
    act(() => button(container, 'actions.restore').click());
    await act(async () => button(container, 'restoreReview.confirm').click());
    await flush();
    expect(container.querySelector('[data-testid="draft"]')?.textContent).toContain('Changed');
    expect(container.textContent).toContain('status.conflict');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Reload it before restoring');
  });

  describe('leaving the workspace stores unsaved code first', () => {
    const tab = (container: HTMLElement) => container.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
    const leave = async () => {
      let outcome: 'done' | Error | undefined;
      flushRef.current!().then(() => { outcome = 'done'; }, error => { outcome = error; });
      for (let i = 0; i < 20 && outcome === undefined; i += 1) {
        await act(async () => { jest.advanceTimersByTime(60); await Promise.resolve(); await Promise.resolve(); });
      }
      return outcome;
    };

    test('a reported change whose autosave is still pending is saved once, before leaving', async () => {
      saveMock.mockResolvedValue(workspace(2));
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      expect(await leave()).toBe('done');
      expect(saveMock).toHaveBeenCalledTimes(1);
      expect(saveMock).toHaveBeenCalledWith('template-1', 1, 'json', JSON.stringify(changedDesign));
      expect(tab(container)).toContain('status.saved');
      act(() => jest.advanceTimersByTime(5000));
      await flush();
      expect(saveMock).toHaveBeenCalledTimes(1);
    });

    test('keystrokes still waiting in the editor debounce are saved too', async () => {
      saveMock.mockResolvedValue(workspace(2));
      await renderWorkspace();
      unflushedTyping = '{ "name": "Typed just now" }';
      expect(await leave()).toBe('done');
      expect(saveMock).toHaveBeenCalledWith('template-1', 1, 'json', '{ "name": "Typed just now" }');
    });

    test('nothing unsaved means no request', async () => {
      await renderWorkspace();
      expect(await leave()).toBe('done');
      expect(saveMock).not.toHaveBeenCalled();
    });

    test('a failed save rejects, keeps the draft, reports it, and a retry succeeds', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('The workspace changed.'), { status: 409 }));
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      const outcome = await leave();
      expect(outcome).toBeInstanceOf(Error);
      expect((outcome as Error).message).toBe('leave.saveFailed');
      expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(changedDesign));
      expect(tab(container)).toContain('status.conflict');
      expect(container.querySelector('[role="alert"]')?.textContent).toContain('The workspace changed.');

      saveMock.mockResolvedValueOnce(workspace(2));
      expect(await leave()).toBe('done');
      expect(saveMock).toHaveBeenLastCalledWith('template-1', 1, 'json', JSON.stringify(changedDesign));
    });

    test('input arriving during the save is saved as well, on the new revision', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve as typeof finish; }))
        .mockResolvedValueOnce(workspace(3));
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      let outcome: 'done' | Error | undefined;
      flushRef.current!().then(() => { outcome = 'done'; }, error => { outcome = error; });
      await flush();
      expect(saveMock).toHaveBeenCalledTimes(1);
      unflushedTyping = '{ "name": "During save" }';
      await act(async () => finish(workspace(2)));
      await flush(); await flush();
      expect(outcome).toBe('done');
      expect(saveMock).toHaveBeenCalledTimes(2);
      expect(saveMock.mock.calls[1]).toEqual(['template-1', 2, 'json', '{ "name": "During save" }']);
    });

    test('a running autosave is awaited; no concurrent save with a stale revision', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve as typeof finish; }))
        .mockResolvedValueOnce(workspace(3));
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      act(() => jest.advanceTimersByTime(2000)); // autosave starts
      expect(saveMock).toHaveBeenCalledTimes(1);
      act(() => button(container, 'edit again').click());
      let outcome: 'done' | Error | undefined;
      flushRef.current!().then(() => { outcome = 'done'; }, error => { outcome = error; });
      await act(async () => { jest.advanceTimersByTime(200); await Promise.resolve(); });
      expect(saveMock).toHaveBeenCalledTimes(1); // waits for the autosave
      await act(async () => finish(workspace(2)));
      for (let i = 0; i < 10 && outcome === undefined; i += 1) {
        await act(async () => { jest.advanceTimersByTime(60); await Promise.resolve(); await Promise.resolve(); });
      }
      expect(outcome).toBe('done');
      expect(saveMock).toHaveBeenCalledTimes(2);
      expect(saveMock.mock.calls[1]).toEqual(['template-1', 2, 'json', JSON.stringify({ ...changedDesign, name: 'Newer edit' })]);
    });
  });

  describe('without a saved template', () => {
    const renderUnsaved = async () => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);
      roots.push(root);
      const element = (templateId?: string) => <LiveCodeEditor onBack={jest.fn()} templateId={templateId} templateRevision={4}
        initialDesign={initialDesign} onApply={jest.fn()} onSaveTemplate={jest.fn().mockResolvedValue(undefined)} flushRef={flushRef} />;
      await act(async () => root.render(element()));
      await flush();
      return { container, save: async (id: string) => { await act(async () => root.render(element(id))); await flush(); } };
    };
    const outcome = async () => {
      try { await act(async () => { await flushRef.current!(); }); return 'done'; } catch (error) { return error as Error; }
    };

    test('unchanged code may be left', async () => {
      await renderUnsaved();
      expect(await outcome()).toBe('done');
      expect(saveMock).not.toHaveBeenCalled();
    });

    test('edited code is never reported as saved: leaving is refused and the draft stays', async () => {
      const { container } = await renderUnsaved();
      act(() => button(container, 'edit draft').click());
      const result = await outcome();
      expect(result).toBeInstanceOf(Error);
      expect((result as Error).message).toBe('leave.saveTemplateFirst');
      expect(saveMock).not.toHaveBeenCalled();
      expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(changedDesign));
    });

    test('keystrokes not yet reported by the editor also refuse leaving', async () => {
      await renderUnsaved();
      unflushedTyping = '{ "name": "Typed before saving" }';
      const result = await outcome();
      expect((result as Error).message).toBe('leave.saveTemplateFirst');
    });

    test('after "Save template" the same draft stays, is stored on the new workspace and may then be left', async () => {
      getMock.mockResolvedValue(workspace(5));
      saveMock.mockResolvedValue(workspace(6));
      const { container, save } = await renderUnsaved();
      act(() => button(container, 'edit draft').click());
      await save('template-1');
      expect(getMock).toHaveBeenCalledWith('template-1', expect.anything());
      expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe(JSON.stringify(changedDesign));
      expect(container.querySelector('[data-testid="preview"]')?.textContent).toBe('Changed');
      expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.modified');
      expect(await outcome()).toBe('done');
      expect(saveMock).toHaveBeenCalledWith('template-1', 5, 'json', JSON.stringify(changedDesign));
    });

    test('an unchanged draft takes the server workspace when the template is saved', async () => {
      getMock.mockResolvedValue({ ...workspace(5), json: { source: '{"server":true}', checksum: 's' } });
      const { container, save } = await renderUnsaved();
      await save('template-1');
      expect(container.querySelector('[data-testid="draft"]')?.textContent).toBe('{"server":true}');
      expect(container.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('status.saved');
    });
  });

  describe('leaving by other ways (sidebar, browser Back, closing the tab)', () => {
    const unmount = async () => { act(() => roots.pop()!.unmount()); await flush(); await flush(); };
    const warnMock = notify.warning as jest.Mock;
    const errorMock = notify.error as jest.Mock;
    const beforeUnload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    // One-time answers left unused by a test must not leak into the next one.
    beforeEach(() => { saveMock.mockReset(); saveMock.mockResolvedValue(workspace(2)); });

    test('a reported edit still waiting for autosave is stored when the workspace is left', async () => {
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      await unmount();
      expect(saveMock).toHaveBeenCalledTimes(1);
      expect(saveMock).toHaveBeenCalledWith('template-1', 1, 'json', JSON.stringify(changedDesign));
      expect(errorMock).not.toHaveBeenCalled();
    });

    test('keystrokes not yet reported by the editor are stored too', async () => {
      await renderWorkspace();
      unflushedTyping = '{ "name": "Typed just before leaving" }';
      await unmount();
      expect(saveMock).toHaveBeenCalledWith('template-1', 1, 'json', '{ "name": "Typed just before leaving" }');
    });

    test('a running autosave finishes first and the newer text is stored on its revision', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }) as never);
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      act(() => jest.advanceTimersByTime(2000));
      await flush();
      expect(saveMock).toHaveBeenCalledTimes(1);
      unflushedTyping = '{ "name": "Typed during the save" }';
      await unmount();
      expect(saveMock).toHaveBeenCalledTimes(1);
      await act(async () => { finish(workspace(2)); });
      await flush();
      await act(async () => { jest.advanceTimersByTime(60); });
      await flush();
      expect(saveMock).toHaveBeenCalledTimes(2);
      expect(saveMock).toHaveBeenLastCalledWith('template-1', 2, 'json', '{ "name": "Typed during the save" }');
    });

    test('a failed background save is reported instead of being lost silently', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Server busy'), { status: 503 }));
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      await unmount();
      expect(errorMock).toHaveBeenCalledWith('leave.backgroundSaveFailed');
    });

    test('unchanged or already stored code leaves without another save or message', async () => {
      const { container } = await renderWorkspace();
      act(() => button(container, 'edit draft').click());
      await act(async () => { await flushRef.current!(); });
      expect(saveMock).toHaveBeenCalledTimes(1);
      await unmount();
      expect(saveMock).toHaveBeenCalledTimes(1);
      expect(warnMock).not.toHaveBeenCalled();
      expect(errorMock).not.toHaveBeenCalled();
    });

    test('without a saved template nothing is sent and the code is kept for this tab', async () => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);
      roots.push(root);
      await act(async () => root.render(<LiveCodeEditor onBack={jest.fn()} templateRevision={4} initialDesign={initialDesign}
        onApply={jest.fn()} onSaveTemplate={jest.fn().mockResolvedValue(undefined)} flushRef={flushRef} />));
      await flush();
      act(() => button(container, 'edit draft').click());
      await unmount();
      expect((notify.info as jest.Mock)).toHaveBeenCalledWith('leave.keptUnsaved');
      expect(saveMock).not.toHaveBeenCalled();
    });

    test('closing the tab asks first only while code is unsaved', async () => {
      const { container } = await renderWorkspace();
      expect(beforeUnload()).toBe(false);
      act(() => button(container, 'edit draft').click());
      expect(beforeUnload()).toBe(true);
      act(() => jest.advanceTimersByTime(2000));
      await flush();
      expect(beforeUnload()).toBe(false);
      unflushedTyping = '{ "name": "Not reported yet" }';
      expect(beforeUnload()).toBe(true);
    });
  });

  describe('code left unsaved stays recoverable (R-10) and a new visit waits for its save (R-11)', () => {
    const draftText = () => document.body.querySelector('[data-testid="draft"]')?.textContent;
    const mount = async (templateId: string | null = 'template-1', scope = 'user-1:org-1') => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);
      roots.push(root);
      await act(async () => root.render(<LiveCodeEditor onBack={jest.fn()} templateId={templateId ?? undefined} templateRevision={4}
        initialDesign={initialDesign} onApply={jest.fn()} onSaveTemplate={jest.fn().mockResolvedValue(undefined)}
        flushRef={flushRef} draftScope={scope} />));
      await flush();
      return { container, root };
    };
    const leave = async () => { act(() => roots.pop()!.unmount()); await flush(); await flush(); };
    const settle = async () => { for (let i = 0; i < 4; i += 1) { await act(async () => { jest.advanceTimersByTime(60); }); await flush(); } };
    const notice = () => document.body.querySelector('.lce-restore');
    const statusOf = (label: string) => [...document.body.querySelectorAll('[role="tab"]')].find(tab => tab.textContent?.includes(label))?.textContent ?? '';
    beforeEach(() => { saveMock.mockReset(); saveMock.mockResolvedValue(workspace(2)); });

    test('a failed background save comes back when the template is opened again and is stored then', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Server busy'), { status: 503 }));
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      expect(notify.error).toHaveBeenCalledWith('leave.backgroundSaveFailed');

      await mount();
      await settle();
      expect(draftText()).toBe(JSON.stringify(changedDesign));
      expect(document.body.querySelector('[data-testid="preview"]')?.textContent).toBe('Changed');
      // Nobody stored another version since: it is stored again on the same revision, without asking.
      expect(saveMock).toHaveBeenLastCalledWith('template-1', 1, 'json', JSON.stringify(changedDesign));
      expect(statusOf('lang.json')).toContain('status.saved');
      expect(notice()).toBeNull();
    });

    test('keystrokes the editor had not reported yet are part of the recovered draft', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Offline'), { status: 0 }));
      await mount();
      unflushedTyping = '{ "name": "Typed just before leaving" }';
      await leave();
      unflushedTyping = null;
      saveMock.mockImplementation(() => new Promise(() => {}) as never); // keep the retry pending to look at it
      await mount();
      await settle();
      expect(draftText()).toBe('{ "name": "Typed just before leaving" }');
      expect(notice()?.textContent).toContain('restore.retry');
    });

    test('409: the other stored version is never overwritten unasked; "Keep my code" stores mine', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Changed elsewhere'), { status: 409 }));
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      expect(notify.error).toHaveBeenCalledWith('leave.backgroundConflict');
      getMock.mockResolvedValue({ ...workspace(7), json: { source: '{"name":"Theirs"}', checksum: 't' } });
      saveMock.mockClear();

      const { container } = await mount();
      await settle();
      expect(draftText()).toBe(JSON.stringify(changedDesign));
      expect(statusOf('lang.json')).toContain('status.conflict');
      expect(notice()?.textContent).toContain('restore.conflict');
      act(() => jest.advanceTimersByTime(5000));
      await flush();
      expect(saveMock).not.toHaveBeenCalled();
      // Leaving by the arrow does not decide for the person either.
      let refused: unknown = null;
      await act(async () => { try { await flushRef.current!(); } catch (error) { refused = error; } });
      expect((refused as Error).message).toBe('restore.decideFirst');
      expect(saveMock).not.toHaveBeenCalled();

      act(() => button(container, 'restore.keepMine').click());
      await settle();
      expect(saveMock).toHaveBeenCalledWith('template-1', 7, 'json', JSON.stringify(changedDesign));
    });

    test('409: "Use the saved version" shows the other version and sends nothing', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Changed elsewhere'), { status: 409 }));
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      getMock.mockResolvedValue({ ...workspace(7), json: { source: '{"name":"Theirs"}', checksum: 't' } });
      saveMock.mockClear();
      const { container } = await mount();
      await settle();
      act(() => button(container, 'restore.useSaved').click());
      await flush();
      expect(draftText()).toBe('{"name":"Theirs"}');
      expect(statusOf('lang.json')).toContain('status.saved');
      expect(notice()).toBeNull();
      act(() => jest.advanceTimersByTime(5000));
      await flush();
      expect(saveMock).not.toHaveBeenCalled();
    });

    test('a failure followed by another person\'s save also asks instead of storing over it', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Server busy'), { status: 503 }));
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      getMock.mockResolvedValue({ ...workspace(3), json: { source: '{"name":"Someone else"}', checksum: 's' } });
      saveMock.mockClear();
      await mount();
      await settle();
      expect(notice()?.textContent).toContain('restore.conflict');
      expect(saveMock).not.toHaveBeenCalled();
    });

    test('without a template the code comes back in the next new code document and can be discarded', async () => {
      const first = await mount(null);
      act(() => button(first.container, 'edit draft').click());
      await leave();
      expect(saveMock).not.toHaveBeenCalled();

      const { container } = await mount(null);
      expect(draftText()).toBe(JSON.stringify(changedDesign));
      expect(notice()?.textContent).toContain('restore.unsaved');
      act(() => button(container, 'restore.discard').click());
      await flush();
      expect(draftText()).toBe(JSON.stringify(initialDesign, null, 2));
      expect(notice()).toBeNull();
    });

    test('opening again while the background save runs waits for it and starts from the stored code', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }) as never);
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      getMock.mockClear();
      getMock.mockResolvedValue({ ...workspace(2), json: { source: JSON.stringify(changedDesign), checksum: 'c' } });

      const { container } = await mount();
      expect(getMock).not.toHaveBeenCalled(); // no stale server state is loaded meanwhile
      expect(container.textContent).toContain('restore.waiting');
      expect(draftText()).toBe(JSON.stringify(changedDesign));
      await act(async () => { finish(workspace(2)); });
      await settle();
      expect(getMock).toHaveBeenCalledTimes(1);
      expect(draftText()).toBe(JSON.stringify(changedDesign));
      expect(statusOf('lang.json')).toContain('status.saved');
      expect(notice()).toBeNull();

      // The next autosave builds on the new revision.
      saveMock.mockResolvedValue(workspace(3));
      act(() => button(container, 'edit again').click());
      act(() => jest.advanceTimersByTime(2000));
      await flush();
      expect(saveMock).toHaveBeenLastCalledWith('template-1', 2, 'json', JSON.stringify({ ...changedDesign, name: 'Newer edit' }));
    });

    test('typing in the new visit while the old save runs is kept', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }) as never);
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      getMock.mockResolvedValue({ ...workspace(2), json: { source: JSON.stringify(changedDesign), checksum: 'c' } });
      const { container } = await mount();
      act(() => button(container, 'edit again').click());
      await act(async () => { finish(workspace(2)); });
      await settle();
      expect(draftText()).toBe(JSON.stringify({ ...changedDesign, name: 'Newer edit' }));
      expect(statusOf('lang.json')).toContain('status.');
      expect(statusOf('lang.json')).not.toContain('status.conflict');
    });

    // Fake API answers for the real signOutDesigner (jsdom has no Response).
    const answer = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
    const signOut = async (fetchImpl: jest.Mock) => {
      const { signOutDesigner } = jest.requireActual('@/auth/designerAuth');
      const previous = globalThis.fetch;
      globalThis.fetch = fetchImpl as never;
      try { await signOutDesigner(); return 'signed out'; } catch { return 'failed'; } finally { globalThis.fetch = previous; }
    };
    const unloadAsks = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const keepFailed = async (templateId: string | null = 'template-1') => {
      if (templateId) saveMock.mockRejectedValueOnce(Object.assign(new Error('Offline'), { status: 0 }));
      const first = await mount(templateId);
      act(() => button(first.container, 'edit draft').click());
      await leave();
    };

    test('R-12: after leaving the editor, a kept draft still makes closing the tab ask', async () => {
      await keepFailed();
      expect(leftCodeDrafts.get('user-1:org-1|template-1')?.texts.json).toBe(JSON.stringify(changedDesign));
      expect(unloadAsks()).toBe(true);
    });

    test('R-12: the same for kept code without a template and for an unresolved conflict', async () => {
      await keepFailed(null);
      expect(unloadAsks()).toBe(true);
      leftCodeDrafts.endSession();
      expect(unloadAsks()).toBe(false);
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Changed elsewhere'), { status: 409 }));
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      expect(leftCodeDrafts.get('user-1:org-1|template-1')?.conflict).toBe(true);
      expect(unloadAsks()).toBe(true);
    });

    test('R-12: a background save still running is protected until it has succeeded', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }) as never);
      const first = await mount();
      act(() => button(first.container, 'edit draft').click());
      await leave();
      expect(unloadAsks()).toBe(true);
      await act(async () => { finish(workspace(2)); });
      await settle();
      expect(leftCodeDrafts.hasUnsaved()).toBe(false);
      expect(unloadAsks()).toBe(false);
    });

    test('R-12: stored or deliberately discarded code no longer holds the tab; other kept templates still do', async () => {
      await keepFailed('template-1');
      await keepFailed('template-2');
      // template-1 comes back and is stored: only template-2 is left and still protected.
      saveMock.mockResolvedValue(workspace(2));
      await mount('template-1');
      await settle();
      await leave();
      expect(leftCodeDrafts.get('user-1:org-1|template-1')).toBeUndefined();
      expect(unloadAsks()).toBe(true);
      // template-2 comes back, its saved version is chosen deliberately, and the workspace is left: nothing remains.
      getMock.mockResolvedValue({ ...workspace(9), json: { source: '{"name":"Theirs"}', checksum: 't' } });
      const { container } = await mount('template-2');
      await settle();
      act(() => button(container, 'restore.useSaved').click());
      await flush();
      await leave();
      expect(leftCodeDrafts.hasUnsaved()).toBe(false);
      expect(unloadAsks()).toBe(false);
    });

    test('R-13: a failed sign-out (offline) keeps the code recoverable and protected', async () => {
      await keepFailed();
      expect(await signOut(jest.fn().mockRejectedValue(new Error('offline')))).toBe('failed');
      expect(leftCodeDrafts.get('user-1:org-1|template-1')?.texts.json).toBe(JSON.stringify(changedDesign));
      expect(unloadAsks()).toBe(true);
      await mount();
      await settle();
      expect(draftText()).toBe(JSON.stringify(changedDesign));
    });

    test('R-13: an HTTP error of the logout request keeps the code too', async () => {
      await keepFailed();
      const fetchImpl = jest.fn()
        .mockResolvedValueOnce(answer(200, { token: 'csrf' }))
        .mockResolvedValueOnce(answer(503, { title: 'Service unavailable' }));
      expect(await signOut(fetchImpl)).toBe('failed');
      expect(fetchImpl).toHaveBeenCalledTimes(2);
      expect(leftCodeDrafts.get('user-1:org-1|template-1')?.texts.json).toBe(JSON.stringify(changedDesign));
    });

    test('R-13: a confirmed sign-out drops all kept code', async () => {
      await keepFailed();
      await keepFailed(null);
      const fetchImpl = jest.fn()
        .mockResolvedValueOnce(answer(200, { token: 'csrf' }))
        .mockResolvedValueOnce(answer(204, null));
      expect(await signOut(fetchImpl)).toBe('signed out');
      expect(leftCodeDrafts.hasUnsaved()).toBe(false);
      expect(unloadAsks()).toBe(false);
      await mount();
      await settle();
      expect(draftText()).toBe(JSON.stringify(initialDesign));
      expect(notice()).toBeNull();
    });

    test('R-13: after a confirmed sign-out, an open editor and a running save put nothing back', async () => {
      let finish!: (value: ReturnType<typeof workspace>) => void;
      saveMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }) as never);
      const first = await mount('template-1');
      act(() => button(first.container, 'edit draft').click());
      await leave(); // background save of template-1 is running
      const open = await mount('template-2');
      await settle();
      act(() => button(open.container, 'edit draft').click()); // template-2 still open with unsaved code
      const fetchImpl = jest.fn()
        .mockResolvedValueOnce(answer(200, { token: 'csrf' }))
        .mockResolvedValueOnce(answer(204, null));
      expect(await signOut(fetchImpl)).toBe('signed out');
      saveMock.mockClear();
      saveMock.mockImplementation(() => new Promise(() => {}) as never); // any save would stay pending and visible
      await leave(); // the old session's editor closes after the sign-out
      expect(leftCodeDrafts.get('user-1:org-1|template-2')).toBeUndefined();
      expect(saveMock).not.toHaveBeenCalled();
      await act(async () => { finish(workspace(2)); });
      await settle();
      expect(leftCodeDrafts.hasUnsaved()).toBe(false);
      expect(saveMock).not.toHaveBeenCalled(); // nothing more is sent for the ended session
      // Signing in again (same or another user) receives none of it.
      await mount('template-2');
      await settle();
      expect(notice()).toBeNull();
    });

    test('other templates, users and organizations never receive the kept code', async () => {
      saveMock.mockRejectedValueOnce(Object.assign(new Error('Server busy'), { status: 503 }));
      const first = await mount('template-1', 'user-1:org-1');
      act(() => button(first.container, 'edit draft').click());
      await leave();
      for (const [templateId, scope] of [['template-2', 'user-1:org-1'], ['template-1', 'user-1:org-2'], ['template-1', 'user-2:org-1']] as const) {
        await mount(templateId, scope);
        await settle();
        expect(draftText()).toBe(JSON.stringify(initialDesign));
        expect(notice()).toBeNull();
        await leave();
      }
      await mount('template-1', 'user-1:org-1');
      await settle();
      expect(draftText()).toBe(JSON.stringify(changedDesign));
    });
  });
});
