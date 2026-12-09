/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  useDesignerTemplateAutosave,
  type AutosaveResult,
} from '@/hooks/useDesignerTemplateAutosave';
import {
  createDesignerTemplate,
  type DesignerTemplateDocument,
  DesignerTemplateApiError,
  updateDesignerTemplateDraft,
} from '@/services/designerTemplateApi';
import { DEFAULT_PAGE_SETTINGS, useEditorStore, type Template } from '@/store';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
  .IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('@/services/designerTemplateApi', () => {
  const actual = jest.requireActual('@/services/designerTemplateApi');
  return {
    ...actual,
    createDesignerTemplate: jest.fn(),
    getDesignerTemplate: jest.fn(),
    updateDesignerTemplateDraft: jest.fn(),
  };
});

const createMock = createDesignerTemplate as jest.MockedFunction<typeof createDesignerTemplate>;
const updateMock = updateDesignerTemplateDraft as jest.MockedFunction<typeof updateDesignerTemplateDraft>;
const mountedRoots: Root[] = [];

function renderAutosave(automatic = true): { readonly current: AutosaveResult } {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push(root);
  let current!: AutosaveResult;
  function Harness() {
    current = useDesignerTemplateAutosave(true, automatic);
    return null;
  }
  act(() => root.render(<Harness />));
  return { get current() { return current; } };
}

function template(id: string, revision?: number): Template {
  return {
    id,
    name: `Template ${id}`,
    category: 'test',
    description: '',
    pages: [{ id: 'page-1', elements: [] }],
    sharedElements: [],
    data: {},
    ...(revision
      ? { persistence: { id: `server-${id}`, revision, status: 'Draft' } }
      : {}),
  };
}

function serverResult(source: Template, revision: number): DesignerTemplateDocument {
  return {
    id: source.persistence?.id ?? `server-${source.id}`,
    name: source.name,
    description: source.description ?? null,
    tags: [],
    status: 'Draft',
    revision,
    designDocument: {
      template: source as unknown as Record<string, unknown>,
      pageSettings: DEFAULT_PAGE_SETTINGS,
      jsonData: {},
      documentMode: 'pdf' as const,
      currentPageIndex: 0,
    },
    checksum: 'checksum',
    schemaVersion: '1.0',
    designerVersion: '1.0.0',
    publishedVersionId: null,
    updatedAt: new Date().toISOString(),
  };
}

function resetStore(source: Template): void {
  useEditorStore.setState({
    currentTemplate: source,
    currentPageIndex: 0,
    pageSettings: DEFAULT_PAGE_SETTINGS,
    jsonData: {},
    documentMode: 'pdf',
    undoStack: [],
    redoStack: [],
  });
}

async function flushPromises(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('Designer template autosave', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    mountedRoots.splice(0).forEach(root => act(() => root.unmount()));
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    document.body.replaceChildren();
  });

  test('persists history jumps and redo using the latest server revision', async () => {
    const source = template('history', 7); resetStore(source);
    updateMock.mockResolvedValueOnce(serverResult(source, 8))
      .mockResolvedValueOnce(serverResult(source, 9)).mockResolvedValueOnce(serverResult(source, 10));
    const result = renderAutosave();
    act(() => useEditorStore.getState().addElement({ id: 'added', type: 'text', content: 'History', x: 10, y: 10, width: 100, height: 20 }));
    act(() => jest.advanceTimersByTime(2000)); await flushPromises();
    expect(result.current.state).toBe('saved');
    act(() => useEditorStore.getState().undo());
    expect(useEditorStore.getState().currentTemplate!.persistence!.revision).toBe(8);
    act(() => jest.advanceTimersByTime(2000)); await flushPromises();
    expect(updateMock.mock.calls[1][1]).toBe(8);
    expect((updateMock.mock.calls[1][2].template as unknown as Template).pages[0].elements).toHaveLength(0);
    expect(result.current.state).toBe('saved');
    act(() => useEditorStore.getState().redo());
    expect(useEditorStore.getState().currentTemplate!.persistence!.revision).toBe(9);
    act(() => jest.advanceTimersByTime(2000)); await flushPromises();
    expect(updateMock.mock.calls[2][1]).toBe(9);
    expect((updateMock.mock.calls[2][2].template as unknown as Template).pages[0].elements[0].id).toBe('added');
    expect(result.current.state).toBe('saved');
  });

  test('with automatic saving off, edits stay unsaved until save() and the page warns on leave', async () => {
    const source = template('manual', 4); resetStore(source);
    updateMock.mockResolvedValueOnce(serverResult(source, 5));
    const result = renderAutosave(false);
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'Manual edit' } }));
    act(() => jest.advanceTimersByTime(10_000)); await flushPromises();
    expect(updateMock).not.toHaveBeenCalled();
    expect(result.current.state).toBe('changed');
    const leave = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
    expect(result.current.savedAt).toBeNull();
    await act(async () => { await result.current.save(); });
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock.mock.calls[0][1]).toBe(4);
    expect(result.current.state).toBe('saved');
    expect(result.current.savedAt).toBeInstanceOf(Date);
  });

  test('save() is a no-op without pending changes', async () => {
    resetStore(template('clean', 2));
    const result = renderAutosave(false);
    await act(async () => { await result.current.save(); });
    expect(updateMock).not.toHaveBeenCalled();
    expect(result.current.state).toBe('saved');
  });

  test('treats each loaded persisted template as its own saved baseline', () => {
    resetStore(template('first', 3));
    renderAutosave();

    act(() => resetStore(template('second', 7)));
    act(() => jest.advanceTimersByTime(2500));

    expect(updateMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
  });

  test('restores Saved when edits return to the persisted baseline before debounce', () => {
    const source = template('reverted', 1);
    resetStore(source);
    const result = renderAutosave();
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'Temporary edit' } }));
    expect(result.current.state).toBe('changed');
    act(() => useEditorStore.setState({ currentTemplate: source }));
    expect(result.current.state).toBe('saved');
    expect(result.current.message).toBe('Saved');
    act(() => jest.advanceTimersByTime(2500));
    expect(updateMock).not.toHaveBeenCalled();
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  test('keeps a reverted draft dirty while an earlier save is in flight, then restores the server baseline', async () => {
    const source = template('reverted-in-flight', 1);
    resetStore(source);
    let resolveFirst!: (value: DesignerTemplateDocument) => void;
    updateMock.mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(serverResult(source, 3));
    const result = renderAutosave();
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'In flight' } }));
    act(() => jest.advanceTimersByTime(2000));
    act(() => useEditorStore.setState({ currentTemplate: source }));
    expect(result.current.state).not.toBe('saved');
    await act(async () => { resolveFirst(serverResult({ ...source, name: 'In flight' }, 2)); await Promise.resolve(); });
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();
    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(result.current.state).toBe('saved');
  });

  test('coalesces edits while one save request is in flight', async () => {
    const source = template('coalesced', 1);
    resetStore(source);
    let resolveFirst!: (value: ReturnType<typeof serverResult>) => void;
    updateMock
      .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(serverResult(source, 3));
    renderAutosave();

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'First edit' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    expect(updateMock).toHaveBeenCalledTimes(1);

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Second edit' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    expect(updateMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst(serverResult(source, 2));
      await Promise.resolve();
    });
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();

    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(updateMock.mock.calls[1][1]).toBe(2);
  });

  test('never applies an old in-flight save result to a newly opened template', async () => {
    const first = template('first-in-flight', 1);
    const second = template('second-in-flight', 8);
    resetStore(first);
    let resolveSave!: (value: DesignerTemplateDocument) => void;
    updateMock.mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve; }));
    renderAutosave();

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Changed first' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    expect(updateMock).toHaveBeenCalledTimes(1);

    act(() => resetStore(second));
    await act(async () => {
      resolveSave(serverResult(first, 2));
      await Promise.resolve();
    });

    expect(useEditorStore.getState().currentTemplate?.persistence).toEqual(second.persistence);
    expect(useEditorStore.getState().currentTemplate?.id).toBe(second.id);
  });

  test('stops automatic retries after authorization is lost', async () => {
    resetStore(template('forbidden', 1));
    const denied = new DesignerTemplateApiError('Designer access denied.');
    denied.status = 403;
    updateMock.mockRejectedValue(denied);
    const result = renderAutosave();

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Denied edit' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();
    expect(result.current.state).toBe('failed');

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, description: 'Still denied' },
    }));
    act(() => jest.advanceTimersByTime(2500));
    await flushPromises();

    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  test('retries a transient server failure with bounded backoff', async () => {
    const source = template('retry', 1);
    resetStore(source);
    const unavailable = new DesignerTemplateApiError('Temporarily unavailable.');
    unavailable.status = 503;
    updateMock
      .mockRejectedValueOnce(unavailable)
      .mockResolvedValueOnce(serverResult(source, 2));
    const result = renderAutosave();

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Retry edit' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();
    expect(result.current.state).toBe('retrying');

    act(() => jest.advanceTimersByTime(500));
    await flushPromises();

    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(result.current.state).toBe('saved');
  });

  test('keeps local conflict changes and can save them as a new template', async () => {
    const source = template('conflict', 4);
    resetStore(source);
    const conflict = new DesignerTemplateApiError('A newer server draft exists.');
    conflict.status = 409;
    conflict.currentRevision = 5;
    updateMock.mockRejectedValueOnce(conflict);
    const savedAsNew = { ...serverResult(source, 1), id: 'server-conflict-copy' };
    createMock.mockResolvedValueOnce(savedAsNew);
    const result = renderAutosave();

    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Local conflict work' },
    }));
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();

    expect(result.current.state).toBe('conflict');
    expect(useEditorStore.getState().currentTemplate?.name).toBe('Local conflict work');

    await act(async () => result.current.saveAsNew());

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(useEditorStore.getState().currentTemplate?.persistence?.id).toBe('server-conflict-copy');
  });

  test('prevents browser unload while local changes are unsaved', () => {
    resetStore(template('unload', 1));
    renderAutosave();
    act(() => useEditorStore.setState({
      currentTemplate: { ...useEditorStore.getState().currentTemplate!, name: 'Unsaved edit' },
    }));

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  test('flush waits for an in-flight save and saves newer visual edits before comparison', async () => {
    const source = template('flush', 1);
    resetStore(source);
    let resolveFirst!: (value: DesignerTemplateDocument) => void;
    updateMock.mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(serverResult(source, 3));
    const result = renderAutosave();
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'First' } }));
    act(() => jest.advanceTimersByTime(2000));
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'Second' } }));
    let finished = false;
    let flushing!: Promise<void>;
    act(() => { flushing = result.current.flush().then(() => { finished = true; }); });
    await flushPromises();
    expect(finished).toBe(false);
    await act(async () => { resolveFirst(serverResult(source, 2)); await flushing; });
    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(updateMock.mock.calls[1][1]).toBe(2);
    expect(finished).toBe(true);
  });

  test('acknowledges an atomic code apply without immediately autosaving it again', async () => {
    const source = template('applied', 4);
    resetStore(source);
    const result = renderAutosave();
    act(() => {
      useEditorStore.setState({ currentTemplate: { ...source, name: 'Applied', persistence: { ...source.persistence!, revision: 5 } } });
      result.current.acknowledgeSaved();
    });
    act(() => jest.advanceTimersByTime(2500));
    await flushPromises();
    expect(updateMock).not.toHaveBeenCalled();
    expect(result.current.state).toBe('saved');
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  test('flush refuses an unresolved visual conflict instead of advancing its revision', async () => {
    const source = template('flush-conflict', 4);
    resetStore(source);
    const conflict = new DesignerTemplateApiError('Concurrent edit.'); conflict.status = 409;
    updateMock.mockRejectedValue(conflict);
    const result = renderAutosave();
    act(() => useEditorStore.setState({ currentTemplate: { ...source, name: 'Keep my changes' } }));
    act(() => jest.advanceTimersByTime(2000));
    await flushPromises();
    await expect(result.current.flush()).rejects.toThrow('Resolve');
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(useEditorStore.getState().currentTemplate?.persistence?.revision).toBe(4);
    expect(useEditorStore.getState().currentTemplate?.name).toBe('Keep my changes');
    act(() => useEditorStore.setState({ currentTemplate: source }));
    expect(result.current.state).toBe('conflict');
    await expect(result.current.flush()).rejects.toThrow('Resolve');
  });
});
