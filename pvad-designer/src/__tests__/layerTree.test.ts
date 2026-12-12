import { flatLayerTree, layerPaintOrder, type LayerNode } from '@/utils/layerTree';
const leaf = (elementId: string): LayerNode => ({ kind: 'element', elementId });
const group = (id: string, children: LayerNode[]): LayerNode => ({ kind: 'group', id, name: id, children });
it('preserves legacy order', () => {
  expect(layerPaintOrder(flatLayerTree(['b', 'a']), ['a', 'b'])).toEqual(['b', 'a']);
});
it('preserves nested paint order', () => {
  expect(layerPaintOrder([group('g', [leaf('b'), group('n', [leaf('a')])])], ['a', 'b'])).toEqual(['b', 'a']);
});
it.each([
  [[leaf('foreign')], ['a']], [[leaf('a'), leaf('a')], ['a']],
  [[], ['a']], [[group('empty', [])], []], [[group('a', [leaf('a')])], ['a']],
  [[group('g', [leaf('a')]), group('g', [leaf('b')])], ['a', 'b']],
] as [LayerNode[], string[]][])('rejects invalid hierarchy %#', (tree, ids) => {
  expect(() => layerPaintOrder(tree, ids)).toThrow();
});
it('rejects cycles', () => {
  const node = group('g', []);
  if (node.kind === 'group') node.children.push(node);
  expect(() => layerPaintOrder([node], [])).toThrow('cyclic');
});
it('rejects duplicate legacy IDs', () => {
  expect(() => flatLayerTree(['a', 'a'])).toThrow('Duplicate');
});

import { remapLayerTree } from '@/utils/layerTree';
it('remaps nested groups and leaves together without mutating the source', () => {
  const original = [group('g', [leaf('a'), group('n', [leaf('b')])])];
  const snapshot = JSON.stringify(original);
  const copy = remapLayerTree(original, ['a', 'b'], new Map([
    ['g', 'copy-g'], ['n', 'copy-n'], ['a', 'copy-a'], ['b', 'copy-b'],
  ]));
  expect(copy).toEqual([group('copy-g', [leaf('copy-a'), group('copy-n', [leaf('copy-b')])])].map(node => {
    if (node.kind === 'group') {
      node.name = 'g';
      const nested = node.children[1];
      if (nested.kind === 'group') nested.name = 'n';
    }
    return node;
  }));
  expect(layerPaintOrder(copy, ['copy-a', 'copy-b'])).toEqual(['copy-a', 'copy-b']);
  expect(JSON.stringify(original)).toBe(snapshot);
});
it('rejects incomplete mappings instead of linking to the source document', () => {
  expect(() => remapLayerTree([group('g', [leaf('a')])], ['a'], new Map([['a', 'new-a']]))).toThrow('Missing replacement');
});
it('rejects collisions introduced by remapping', () => {
  expect(() => remapLayerTree([group('g', [leaf('a')])], ['a'], new Map([['g', 'same'], ['a', 'same']]))).toThrow('Invalid group');
});

import { validateDocumentLayers } from '@/utils/layerTree';
it('validates document scope and JSON roundtrip', () => {
  const document = { id: 'doc', pages: [{ id: 'p', elements: [{ id: 'a' }], layerTree: [group('g', [leaf('a')])] }] };
  expect(() => validateDocumentLayers(JSON.parse(JSON.stringify(document)))).not.toThrow();
});
it('rejects paint order disagreement at the document boundary', () => {
  expect(() => validateDocumentLayers({ pages: [{ id: 'p', elements: [{ id: 'a' }, { id: 'b' }], layerTree: [leaf('b'), leaf('a')] }] })).toThrow('paint order');
});
it('rejects group identity reuse across page scopes', () => {
  expect(() => validateDocumentLayers({ pages: [
    { id: 'p1', elements: [{ id: 'a' }], layerTree: [group('g', [leaf('a')])] },
    { id: 'p2', elements: [{ id: 'b' }], layerTree: [group('g', [leaf('b')])] },
  ] })).toThrow('identity');
});
