/** @jest-environment jsdom */
import { serialize, deserialize } from 'node:v8';
import { useEditorStore, DEFAULT_PAGE_SETTINGS } from '@/store';
import { validateDocumentLayers } from '@/utils/layerTree';
globalThis.structuredClone = <T>(value: T): T => deserialize(serialize(value));
let id = 0;
beforeEach(() => {
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => `group-test-${++id}` } });
  useEditorStore.setState({ currentTemplate: { id: 'doc', name: 'Test', category: '', description: '', data: {}, sharedElements: [], pages: [
    { id: 'page', elements: ['a', 'b'].map(id => ({ id, type: 'text', x: 10, y: 20, width: 100, height: 30 })) },
  ] }, currentPageIndex: 0, undoStack: [], redoStack: [], pageSettings: { ...DEFAULT_PAGE_SETTINGS } });
});
it('records each group operation as one undo step and restores the hierarchy', () => {
  const group = useEditorStore.getState().applyLayerAction('page', { type: 'group', ids: ['a', 'b'], name: 'Offer' });
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  useEditorStore.getState().applyLayerAction('page', { type: 'move', id: group, dx: 20, dy: 10 });
  expect(useEditorStore.getState().undoStack).toHaveLength(2);
  expect(useEditorStore.getState().currentTemplate!.pages[0].elements[1].x).toBe(30);
  useEditorStore.getState().undo();
  expect(useEditorStore.getState().currentTemplate!.pages[0].elements[1].x).toBe(10);
  expect(useEditorStore.getState().currentTemplate!.pages[0].layerTree).toBeDefined();
  useEditorStore.getState().undo(); expect(useEditorStore.getState().currentTemplate!.pages[0].layerTree).toBeUndefined();
  useEditorStore.getState().redo(); validateDocumentLayers(useEditorStore.getState().currentTemplate!);
});
it('keeps groups valid when ordinary leaf tools add, delete or reorder elements', () => {
  useEditorStore.getState().applyLayerAction('page', { type: 'group', ids: ['a', 'b'], name: 'Offer' });
  useEditorStore.getState().addElement({ id: 'c', type: 'text', x: 0, y: 0, width: 10, height: 10 });
  useEditorStore.getState().reorderElement('a', 'front');
  useEditorStore.getState().deleteElement('b');
  validateDocumentLayers(useEditorStore.getState().currentTemplate!);
});
it('duplicates a page with new nested group references and supports undo', () => {
  useEditorStore.getState().applyLayerAction('page', { type: 'group', ids: ['a', 'b'], name: 'Offer' });
  useEditorStore.getState().duplicatePage(0);
  const template = useEditorStore.getState().currentTemplate!;
  validateDocumentLayers(template); expect(template.pages).toHaveLength(2);
  expect(template.pages[1].layerTree![0]).not.toEqual(template.pages[0].layerTree![0]);
  useEditorStore.getState().undo(); expect(useEditorStore.getState().currentTemplate!.pages).toHaveLength(1);
});
it('isolates copied language mirrors and internal accessibility references', () => {
  const state = useEditorStore.getState();
  const page = state.currentTemplate!.pages[0];
  useEditorStore.setState({ currentTemplate: { ...state.currentTemplate!, pages: [{ ...page, elements: [
    { ...page.elements[0], elementGroup: 'mirror', accessibility: { role: 'P', parentElementId: 'b' } },
    { ...page.elements[1], elementGroup: 'mirror' },
  ] }] } });
  useEditorStore.getState().duplicatePage(0);
  const copy = useEditorStore.getState().currentTemplate!.pages[1];
  expect(copy.elements[0].elementGroup).not.toBe('mirror');
  expect(copy.elements[0].elementGroup).toBe(copy.elements[1].elementGroup);
  expect(copy.elements[0].accessibility?.parentElementId).toBe(copy.elements[1].id);
});
it('stores one guide edit as one undo step and gives page copies independent guides', () => {
  useEditorStore.getState().setPageGuides('page', [{ id: 'guide', axis: 'x', position: 101.25, locked: true }]);
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  useEditorStore.getState().duplicatePage(0);
  const template = useEditorStore.getState().currentTemplate!;
  expect(template.pages[1].guides?.[0].position).toBe(101.25);
  expect(template.pages[1].guides?.[0].id).not.toBe('guide');
  validateDocumentLayers(template);
  useEditorStore.getState().undo(); useEditorStore.getState().undo();
  expect(useEditorStore.getState().currentTemplate!.pages[0].guides).toBeUndefined();
});

it.each([0, 1, 2])('inserts a page kit at boundary %i as one undoable operation', index => {
  const state = useEditorStore.getState();
  useEditorStore.setState({ currentTemplate: { ...state.currentTemplate!, pages: [...state.currentTemplate!.pages, { id: 'last', elements: [] }] } });
  useEditorStore.getState().insertPagesAfterCurrent([{ id: 'kit-a', elements: [] }, { id: 'kit-b', elements: [] }], index);
  const ids = useEditorStore.getState().currentTemplate!.pages.map(page => page.id);
  expect(ids.slice(index, index + 2)).toEqual(['kit-a', 'kit-b']);
  expect(useEditorStore.getState().currentPageIndex).toBe(index);
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  useEditorStore.getState().undo();
  expect(useEditorStore.getState().currentTemplate!.pages.map(page => page.id)).toEqual(['page', 'last']);
  useEditorStore.getState().redo();
  expect(useEditorStore.getState().currentTemplate!.pages.map(page => page.id)).toEqual(ids);
});
