import type { SimpleElement } from '@/types';
import { applyLayerAction, effectiveLayerElements, leafIds, reconcileLayerTree } from '@/utils/layerOperations';
import type { LayerNode } from '@/utils/layerTree';
const el = (id: string, x = 10): SimpleElement => ({ id, type: 'text', x, y: 20, width: 100, height: 30 });
const leaf = (elementId: string): LayerNode => ({ kind: 'element', elementId });
let counter = 0;
const allocate = () => `new-${++counter}`;
beforeEach(() => { counter = 0; });
it('groups and ungroups without changing geometry or leaf identities', () => {
  const elements = [el('a'), el('b')]; const snapshot = JSON.stringify(elements);
  const grouped = applyLayerAction(elements, undefined, { type: 'group', ids: ['a', 'b'], name: 'Offer' }, allocate);
  expect(grouped.tree).toEqual([{ kind: 'group', id: 'new-1', name: 'Offer', children: [leaf('a'), leaf('b')] }]);
  const ungrouped = applyLayerAction(grouped.elements, grouped.tree, { type: 'ungroup', id: 'new-1' }, allocate);
  expect(ungrouped.elements).toEqual(elements); expect(ungrouped.tree).toEqual([leaf('a'), leaf('b')]);
  expect(JSON.stringify(elements)).toBe(snapshot);
});
it('requires explicit consent before grouping nonadjacent layers', () => {
  const elements = ['a', 'b', 'c'].map(id => el(id));
  const action = { type: 'group' as const, ids: ['a', 'c'], name: 'Mixed' };
  expect(() => applyLayerAction(elements, undefined, action, allocate)).toThrow('orderConflict');
  const result = applyLayerAction(elements, undefined, { ...action, allowReorder: true }, allocate);
  expect(result.elements.map(element => element.id)).toEqual(['a', 'c', 'b']);
});
it('nests groups, rejects cycles and preserves flat paint order', () => {
  const grouped = applyLayerAction([el('a'), el('b'), el('c')], undefined, { type: 'group', ids: ['a', 'b'], name: 'Outer' }, allocate);
  const nested = applyLayerAction(grouped.elements, grouped.tree, { type: 'group', ids: ['a', 'b'], name: 'Inner' }, allocate);
  expect(() => applyLayerAction(nested.elements, nested.tree, { type: 'reparent', id: 'new-1', parent: 'new-2' }, allocate)).toThrow('cycle');
  const moved = applyLayerAction(nested.elements, nested.tree, { type: 'reparent', id: 'c', parent: 'new-2' }, allocate);
  expect(leafIds(moved.tree)).toEqual(moved.elements.map(element => element.id));
});
it('inherits visibility and locks without overwriting child preferences', () => {
  const elements = [el('a'), { ...el('b'), hidden: true }];
  const tree: LayerNode[] = [{ kind: 'group', id: 'g', name: 'Group', hidden: true, locked: true, children: [leaf('a'), leaf('b')] }];
  expect(effectiveLayerElements(elements, tree).every(element => element.hidden && element.locked)).toBe(true);
  expect(elements[0].hidden).toBeUndefined();
  const unlocked = applyLayerAction(elements, tree, { type: 'locked', id: 'g', value: false }, allocate);
  const shown = applyLayerAction(unlocked.elements, unlocked.tree, { type: 'hidden', id: 'g', value: false }, allocate);
  expect(effectiveLayerElements(shown.elements, shown.tree).map(element => !!element.hidden)).toEqual([false, true]);
});
it('moves every child and language position atomically or rejects a locked child', () => {
  const elements = [{ ...el('a'), langOverrides: { de: { x: 15, y: 25 } } }, el('b', 50)];
  const tree: LayerNode[] = [{ kind: 'group', id: 'g', name: 'Group', children: [leaf('a'), leaf('b')] }];
  const result = applyLayerAction(elements, tree, { type: 'move', id: 'g', dx: 7, dy: -2 }, allocate);
  expect(result.elements.map(element => [element.x, element.y])).toEqual([[17, 18], [57, 18]]);
  expect(result.elements[0].langOverrides?.de).toEqual({ x: 22, y: 23 });
  expect(() => applyLayerAction([elements[0], { ...elements[1], locked: true }], tree, { type: 'move', id: 'g', dx: 1, dy: 0 }, allocate)).toThrow('isLocked');
});
it('duplicates nested groups with independent IDs and preserves source data', () => {
  const tree: LayerNode[] = [{ kind: 'group', id: 'g', name: 'Group', hidden: true, children: [leaf('a'), { kind: 'group', id: 'nested', name: 'Nested', children: [leaf('b')] }] }];
  const result = applyLayerAction([el('a'), el('b')], tree, { type: 'duplicate', id: 'g' }, allocate);
  expect(result.elements).toHaveLength(4); expect(new Set(result.elements.map(element => element.id)).size).toBe(4);
  expect(result.tree[1]).toMatchObject({ kind: 'group', hidden: true });
  expect(result.selected).not.toBe('g'); expect(leafIds(result.tree[1].kind === 'group' ? result.tree[1].children : [])).not.toContain('a');
  expect(result.elements[0].x).toBe(10); expect(result.elements[2].x).toBe(26);
});
it('prunes empty groups after leaf deletion and retains single-child groups', () => {
  const tree: LayerNode[] = [{ kind: 'group', id: 'g', name: 'G', children: [leaf('a'), leaf('b')] }];
  expect(reconcileLayerTree(tree, [el('b')])).toEqual([{ kind: 'group', id: 'g', name: 'G', children: [leaf('b')] }]);
  expect(reconcileLayerTree(tree, [])).toEqual([]);
});
it('reorders siblings and rejects missing or foreign targets', () => {
  const elements = [el('a'), el('b')];
  expect(applyLayerAction(elements, undefined, { type: 'order', id: 'a', direction: 'front' }, allocate).elements.map(element => element.id)).toEqual(['b', 'a']);
  expect(() => applyLayerAction(elements, undefined, { type: 'reparent', id: 'a', parent: 'foreign' }, allocate)).toThrow('notFound');
});
it('pastes an independent group subtree into another scope without retaining source IDs', () => {
  const node: LayerNode = { kind: 'group', id: 'source', name: 'Copy', children: [leaf('a'), leaf('b')] };
  const result = applyLayerAction([el('destination')], undefined, { type: 'paste', node, elements: [el('a'), el('b')] }, allocate);
  expect(result.elements).toHaveLength(3);
  expect(result.elements.map(element => element.id)).not.toContain('a');
  expect(result.tree[1]).toMatchObject({ kind: 'group', name: 'Copy' });
});
