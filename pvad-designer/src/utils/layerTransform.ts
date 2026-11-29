import type { SimpleElement } from '@/types';
export type Affine = [number, number, number, number, number, number];
export const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];
export const multiply = (a: Affine, b: Affine): Affine => [
  a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
  a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5],
];
export const translate = (x: number, y: number): Affine => [1, 0, 0, 1, x, y];
export function validateTransform(value: unknown): asserts value is Affine {
  if (!Array.isArray(value) || value.length !== 6 || value.some(number => typeof number !== 'number' || !Number.isFinite(number) || Math.abs(number) > 1e9)
    || Math.abs(value[0]*value[3]-value[1]*value[2]) < 1e-12) throw new Error('layerGroups.invalidTransform');
}
export function transformedBounds(elements: SimpleElement[]) {
  if (!elements.length) throw new Error('layerGroups.notFound');
  const corners = elements.flatMap(element => {
    const angle = Number(element.style?.rotation ?? 0)*Math.PI/180;
    const cx = element.x+element.width/2, cy = element.y+element.height/2;
    const own: Affine = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0];
    const rotation = multiply(translate(cx, cy), multiply(own, translate(-cx, -cy)));
    const matrix = multiply(element.layoutTransform ?? IDENTITY, rotation);
    return [[element.x, element.y], [element.x+element.width, element.y], [element.x, element.y+element.height], [element.x+element.width, element.y+element.height]]
      .map(([x,y]) => ({ x: matrix[0]*x+matrix[2]*y+matrix[4], y: matrix[1]*x+matrix[3]*y+matrix[5] }));
  });
  const x = Math.min(...corners.map(point => point.x)), y = Math.min(...corners.map(point => point.y));
  return { x, y, width: Math.max(...corners.map(point => point.x))-x, height: Math.max(...corners.map(point => point.y))-y };
}
const supported = new Set(['text', 'richtext', 'date', 'image', 'line', 'rect', 'shape', 'circle', 'table', 'draw', 'arrow', 'qrcode', 'barcode']);
export function transformGroupElements(elements: SimpleElement[], scale: number, degrees: number): SimpleElement[] {
  if (!(scale > 0 && scale <= 100) || !Number.isFinite(degrees) || Math.abs(degrees) > 36000) throw new Error('layerGroups.invalidTransform');
  if (elements.some(element => !supported.has(element.type) || element.href || element.repeat || element.pageScope && element.pageScope !== 'current')) throw new Error('layerGroups.unsupportedTransform');
  const apply = (values: SimpleElement[]) => {
    const bounds = transformedBounds(values), cx = bounds.x+bounds.width/2, cy = bounds.y+bounds.height/2;
    const radians = degrees*Math.PI/180;
    const matrix = multiply(translate(cx, cy), multiply([scale*Math.cos(radians), scale*Math.sin(radians), -scale*Math.sin(radians), scale*Math.cos(radians), 0, 0], translate(-cx, -cy)));
    return values.map(element => { const layoutTransform = multiply(matrix, element.layoutTransform ?? IDENTITY); validateTransform(layoutTransform); return { ...element, layoutTransform }; });
  };
  // The same page-space affine applies to every language's layout; overrides remain local coordinates.
  return apply(elements);
}
/** CSS uses the element centre as origin; translations remain in document units. */
export function layerCssTransform(element: SimpleElement, zoom = 1, rotation = Number(element.style?.rotation ?? 0), rtlWidth?: number): string {
  const matrix = element.layoutTransform;
  if (!matrix) return `rotate(${rotation}deg)`;
  let cx = element.x+element.width/2; const cy = element.y+element.height/2;
  let [a,b,c,d,e,f] = matrix;
  if (rtlWidth !== undefined) { cx = rtlWidth-cx; [a,b,c,d,e,f] = [a,-b,-c,d,rtlWidth*(1-a)-e,b*rtlWidth+f]; }
  return `matrix(${a},${b},${c},${d},${(a*cx+c*cy+e-cx)*zoom},${(b*cx+d*cy+f-cy)*zoom}) rotate(${rotation}deg)`;
}
