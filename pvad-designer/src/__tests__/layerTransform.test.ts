import { IDENTITY, layerCssTransform, multiply, transformedBounds, transformGroupElements, translate } from '@/utils/layerTransform';
import { applyLayerAction } from '@/utils/layerOperations';
import type { SimpleElement } from '@/types';
const elements: SimpleElement[] = [
  { id: 'a', type: 'text', x: 20, y: 30, width: 80, height: 20, content: 'Text', style: { fontSize: 12 } },
  { id: 'b', type: 'table', x: 120, y: 70, width: 80, height: 40, cellData: [['Cell']], cellStyles: [{ row: 0, col: 0, fontSize: 10 }] },
];
it('scales the complete content around the group centre without rewriting text or table metrics', () => {
  const before = transformedBounds(elements); const result = transformGroupElements(elements, 2, 0); const after = transformedBounds(result);
  expect(after.width).toBeCloseTo(before.width*2); expect(after.height).toBeCloseTo(before.height*2);
  expect(after.x+after.width/2).toBeCloseTo(before.x+before.width/2);
  expect(result[0].style?.fontSize).toBe(12); expect(result[1].cellStyles?.[0].fontSize).toBe(10);
  expect(elements[0].layoutTransform).toBeUndefined();
});
it('rotates around the common centre and composes nested transformations', () => {
  const before = transformedBounds(elements); const result = transformGroupElements(elements, 1, 90); const after = transformedBounds(result);
  expect(after.width).toBeCloseTo(before.height); expect(after.height).toBeCloseTo(before.width);
  const restored = transformGroupElements(result, 1, -90);
  restored[0].layoutTransform!.forEach((value, index) => expect(value).toBeCloseTo(IDENTITY[index]));
});
it('moves transformed groups in page axes and leaves local coordinates unchanged', () => {
  const transformed = transformGroupElements(elements, 1.5, 30);
  const tree = [{ kind: 'group' as const, id: 'g', name: 'G', children: elements.map(element => ({ kind: 'element' as const, elementId: element.id })) }];
  const moved = applyLayerAction(transformed, tree, { type: 'move', id: 'g', dx: 10, dy: -5 });
  const a = transformedBounds(transformed), b = transformedBounds(moved.elements);
  expect(b.x-a.x).toBeCloseTo(10); expect(b.y-a.y).toBeCloseTo(-5);
  expect(moved.elements[0].x).toBe(elements[0].x);
});
it('rejects invalid scales and interactive elements atomically', () => {
  expect(() => transformGroupElements(elements, 0, 0)).toThrow('invalidTransform');
  expect(() => transformGroupElements([{ ...elements[0], type: 'field' }], 2, 0)).toThrow('unsupportedTransform');
});
it('accounts for zoom in CSS translations and preserves affine multiplication order', () => {
  expect(multiply(translate(10, 20), [2, 0, 0, 2, 0, 0])).toEqual([2, 0, 0, 2, 10, 20]);
  expect(layerCssTransform({ ...elements[0], layoutTransform: translate(10, 20) }, 0.5)).toBe('matrix(1,0,0,1,5,10) rotate(0deg)');
});
