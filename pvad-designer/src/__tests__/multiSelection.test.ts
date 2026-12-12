/** @jest-environment jsdom */
import { serialize, deserialize } from 'node:v8';
import { editSelection, commonPropertyValue, translateSelectionElement } from '@/utils/multiSelection';
import { useEditorStore, DEFAULT_PAGE_SETTINGS } from '@/store';
import type { SimpleElement } from '@/types';
globalThis.structuredClone = <T>(value: T): T => deserialize(serialize(value));
const text = (id: string, x = 10, fontSize = 14): SimpleElement => ({ id, type: 'text', x, y: 20, width: 20, height: 10, content: id, style: { fontSize, color: '#123456' } });
const page = { width: 200, height: 300 };
it('shows mixed values and only merges the chosen property into compatible unlocked elements', () => {
  const elements = [text('a'), text('b', 40, 18), { ...text('c'), locked: true }, { ...text('image'), type: 'image' as const }];
  expect(commonPropertyValue(elements.slice(0, 2), 'fontSize')).toBeNull();
  const changes = editSelection(elements, new Set(['c']), { type: 'property', property: 'fontSize', value: 24 }, page);
  expect([...changes.keys()]).toEqual(['a', 'b']);
  for (const [id, element] of changes) { expect(element.style).toEqual({ fontSize: 24, color: '#123456' }); expect(element.content).toBe(id); }
  expect(elements[0].style!.fontSize).toBe(14);
  expect(editSelection([...changes.values()], new Set(), { type: 'property', property: 'fontSize', value: 24 }, page).size).toBe(0);
});
it('validates numeric and enum input before producing changes', () => {
  for (const value of [NaN, Infinity, 0, 513]) expect(() => editSelection([text('a')], new Set(), { type: 'property', property: 'fontSize', value }, page)).toThrow('invalidValue');
  expect(() => editSelection([text('a')], new Set(), { type: 'property', property: 'fitMode', value: 'bad' }, page)).toThrow('invalidValue');
});
it('aligns transformed visual bounds to the page while retaining each local style', () => {
  const a = { ...text('a'), layoutTransform: [2, 0, 0, 2, 5, 0] as [number,number,number,number,number,number] };
  const changes = editSelection([a, text('b', 70)], new Set(), { type: 'align', axis: 'x', position: 'end', reference: 'page' }, page);
  expect(changes.get('a')!.layoutTransform).toEqual([2, 0, 0, 2, 140, 0]);
  expect(changes.get('b')!.x).toBe(180); expect(a.layoutTransform[4]).toBe(5);
});
it('uses locked elements as alignment anchors without changing them', () => {
  const changes = editSelection([text('a', 30), text('b', 80)], new Set(['a']), { type: 'align', axis: 'x', position: 'start', reference: 'selection' }, page);
  expect([...changes.keys()]).toEqual(['b']); expect(changes.get('b')!.x).toBe(30);
});
it('distributes with equal visual gaps, preserving the outside elements for selection reference', () => {
  const elements = [text('a', 10), text('b', 40), text('c', 110)];
  const changes = editSelection(elements, new Set(), { type: 'distribute', axis: 'x', reference: 'selection' }, page);
  expect([...changes.keys()]).toEqual(['b']); expect(changes.get('b')!.x).toBe(60);
  const full = editSelection(elements, new Set(), { type: 'distribute', axis: 'x', reference: 'page' }, page);
  expect(full.get('a')!.x).toBe(0); expect(full.get('b')!.x).toBe(90); expect(full.get('c')!.x).toBe(180);
  expect(() => editSelection(elements, new Set(['a']), { type: 'distribute', axis: 'x', reference: 'page' }, page)).toThrow('unlockToDistribute');
  expect(() => editSelection(elements.slice(0, 2), new Set(), { type: 'distribute', axis: 'x', reference: 'page' }, page)).toThrow('selectThree');
  expect(() => editSelection(elements.map(e => ({ ...e, width: 100 })), new Set(), { type: 'distribute', axis: 'x', reference: 'page' }, page)).toThrow('notEnoughSpace');
});
it('converts current-language page motion through an affine transform and preserves other languages', () => {
  const element = { ...text('a'), layoutTransform: [0, 2, -2, 0, 0, 0] as [number,number,number,number,number,number], langOverrides: { de: { x: 30, content: 'Deutsch' }, fr: { x: 50 } } };
  const result = translateSelectionElement(element, 20, 10, 'de-DE');
  expect(result.langOverrides!['de-DE']).toEqual({ x: 35, y: 10, content: 'Deutsch' });
  expect(result.langOverrides!.fr).toEqual({ x: 50 }); expect(result.x).toBe(10); expect(result.layoutTransform).toEqual(element.layoutTransform);
});
it('moves existing language overrides together for an all-language edit', () => {
  const element = { ...text('a'), langOverrides: { de: { x: 30, content: 'Deutsch' }, fr: { y: 50 } } };
  const result = translateSelectionElement(element, 20, 10);
  expect(result.x).toBe(30); expect(result.langOverrides).toEqual({ de: { x: 50, content: 'Deutsch' }, fr: { y: 60 } });
  expect(element.langOverrides.de.x).toBe(30);
});
beforeEach(() => useEditorStore.setState({ currentTemplate: { id: 'doc', name: 'Test', category: '', description: '', data: {}, sharedElements: [], pages: [{ id: 'page', elements: [text('a'), text('b', 40)] }] }, currentPageIndex: 0, undoStack: [], redoStack: [], pageSettings: { ...DEFAULT_PAGE_SETTINGS }, currentPreviewLanguage: 'en' }));
it('commits one transaction, preserves mirror content, skips inherited locks and supports undo/redo', () => {
  const state = useEditorStore.getState(), template = state.currentTemplate!;
  template.pages[0].elements.push({ ...text('c'), elementGroup: 'mirror' });
  template.pages[0].elements[0].elementGroup = 'mirror';
  template.pages[0].layerTree = [{ kind: 'group', id: 'g', name: 'Locked', locked: true, children: [{ kind: 'element', elementId: 'b' }] }, { kind: 'element', elementId: 'a' }, { kind: 'element', elementId: 'c' }];
  template.pages[0].elements = [template.pages[0].elements[1], template.pages[0].elements[0], template.pages[0].elements[2]];
  expect(state.editSelectedElements(['a', 'b'], { type: 'property', property: 'fontSize', value: 28 })).toBe(1);
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  let elements = useEditorStore.getState().currentTemplate!.pages[0].elements;
  expect(elements.map(e => e.style!.fontSize)).toEqual([14, 28, 14]); expect(elements.map(e => e.content)).toEqual(['b', 'a', 'c']);
  expect(state.editSelectedElements(['a', 'b'], { type: 'property', property: 'fontSize', value: 28 })).toBe(0);
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  state.undo(); expect(useEditorStore.getState().currentTemplate!.pages[0].elements[1].style!.fontSize).toBe(14);
  state.redo(); expect(useEditorStore.getState().currentTemplate!.pages[0].elements[1].style!.fontSize).toBe(28);
});
it('rejects stale selection and geometry across page/shared scopes without history', () => {
  const state = useEditorStore.getState(); state.currentTemplate!.sharedElements.push(text('shared'));
  expect(() => state.editSelectedElements(['missing'], { type: 'property', property: 'fontSize', value: 20 })).toThrow('stale');
  expect(() => state.editSelectedElements(['a', 'shared'], { type: 'align', axis: 'x', position: 'start', reference: 'page' })).toThrow('mixedScope');
  expect(useEditorStore.getState().undoStack).toHaveLength(0);
});
it('uses renderer defaults and avoids properties that a selected element cannot render', () => {
  expect(commonPropertyValue([text('a'), { ...text('b'), style: {} }], 'fontSize')).toBeNull();
  expect(commonPropertyValue([{ ...text('a'), style: {} }], 'fontSize')).toBe(12);
  const changes = editSelection([{ ...text('line'), type: 'line' }, { ...text('field'), type: 'field' }, text('a')], new Set(), { type: 'property', property: 'fontFamily', value: 'Courier' }, page);
  expect([...changes.keys()]).toEqual(['a']);
  const image = { ...text('image'), type: 'image' as const, preserveAspectRatio: true, fitMode: 'cover' as const };
  expect(commonPropertyValue([image], 'fitMode')).toBe('contain');
  expect(editSelection([image], new Set(), { type: 'property', property: 'fitMode', value: 'cover' }, page).get('image')!.preserveAspectRatio).toBe(false);
  expect(() => translateSelectionElement({ ...text('a'), layoutTransform: [0,0,0,0,0,0] }, 1, 2, 'en')).toThrow('invalidTransform');
});
it('aligns the current language using its effective bounds without moving the base layout', () => {
  const element = { ...text('a', 10), langOverrides: { de: { x: 50 }, fr: { x: 70 } } };
  const changed = editSelection([element, text('b', 100)], new Set(), { type: 'align', axis: 'x', position: 'start', reference: 'page', language: 'de' }, page);
  expect(changed.get('a')!.x).toBe(10); expect(changed.get('a')!.langOverrides!.de.x).toBe(0);
  expect(changed.get('a')!.langOverrides!.fr.x).toBe(70);
  expect(changed.get('b')!.x).toBe(100); expect(changed.get('b')!.langOverrides!.de.x).toBe(0);
});
it('permits compatible page/shared style editing in a single reversible transaction', () => {
  const state = useEditorStore.getState();state.currentTemplate!.sharedElements.push(text('shared', 40, 18));
  expect(state.editSelectedElements(['a', 'shared'], { type: 'property', property: 'fontSize', value: 30 })).toBe(2);
  expect(useEditorStore.getState().undoStack).toHaveLength(1);
  expect(useEditorStore.getState().currentTemplate!.sharedElements[0].style!.fontSize).toBe(30);
  state.undo();expect(useEditorStore.getState().currentTemplate!.sharedElements[0].style!.fontSize).toBe(18);
  expect(useEditorStore.getState().currentTemplate!.pages[0].elements[0].style!.fontSize).toBe(14);
});
