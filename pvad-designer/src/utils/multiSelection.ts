import type { PageSettings, SimpleElement } from '@/types';
import { IDENTITY, multiply, transformedBounds, translate, validateTransform } from './layerTransform';
import { effectiveDocumentElement } from '@/components/Rendering/documentContent';
export type CommonProperty = 'fontFamily' | 'fontSize' | 'color' | 'fontWeight' | 'fontStyle' | 'textAlign' | 'backgroundColor' | 'borderColor' | 'borderWidth' | 'fitMode';
export type SelectionAction =
  | { type: 'property'; property: CommonProperty; value: string | number }
  | { type: 'align'; axis: 'x' | 'y'; position: 'start' | 'center' | 'end'; reference: 'selection' | 'page'; language?: string }
  | { type: 'distribute'; axis: 'x' | 'y'; reference: 'selection' | 'page'; language?: string };
const textTypes = new Set(['text', 'date', 'number', 'link', 'pagenumber']);
const shapes = new Set(['rect', 'shape', 'circle']);
export function supportsProperty(element: SimpleElement, property: CommonProperty): boolean {
  if (property === 'fitMode') return element.type === 'image';
  if (property === 'backgroundColor') return shapes.has(element.type);
  if (property === 'borderColor' || property === 'borderWidth') return shapes.has(element.type) || element.type === 'table';
  if (element.type === 'field' || element.type === 'textarea') return property === 'fontSize' || property === 'color';
  if (property === 'textAlign') return element.type === 'text' || element.type === 'date';
  return textTypes.has(element.type);
}
export function propertyValue(element: SimpleElement, property: CommonProperty): string | number {
  if (property === 'fitMode') return element.preserveAspectRatio ? 'contain' : element.fitMode ?? 'contain';
  const defaults: Record<Exclude<CommonProperty, 'fitMode'>, string | number> = {
    fontFamily: 'Arial', fontSize: element.type === 'field' || element.type === 'textarea' ? 11 : 12, color: element.type === 'link' ? '#2563eb' : element.type === 'field' || element.type === 'textarea' ? '#374151' : '#101828', fontWeight: 'normal', fontStyle: 'normal', textAlign: 'left', backgroundColor: element.type === 'circle' ? '#f3f4f6' : element.style?.fill ?? 'transparent',
    borderColor: element.type === 'circle' ? '#d1d5db' : element.type === 'table' && element.cellData?.length ? '#e5e7eb' : '#000000',
    borderWidth: element.type === 'circle' ? 1 : element.type === 'table' ? element.cellData?.length ? 0.75 : 1 : 0,
  };
  return element.style?.[property] ?? defaults[property];
}
export function commonPropertyValue(elements: SimpleElement[], property: CommonProperty): string | number | null {
  if (!elements.length) return null;
  const first = propertyValue(elements[0], property);
  return elements.every(element => propertyValue(element, property) === first) ? first : null;
}
function validateProperty(property: CommonProperty, value: string | number) {
  if (property === 'fontSize' || property === 'borderWidth') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < (property === 'fontSize' ? 1 : 0) || value > (property === 'fontSize' ? 512 : 100)) throw new Error('multiSelection.invalidValue');
  } else if (typeof value !== 'string' || !value.trim() || value.length > 200) throw new Error('multiSelection.invalidValue');
  else if (['color','backgroundColor','borderColor'].includes(property) && !(property === 'backgroundColor' && value === 'transparent') && !/^#[\da-f]{6}$/i.test(value)) throw new Error('multiSelection.invalidValue');
  else {
    const choices: Partial<Record<CommonProperty, string[]>> = { fontWeight: ['normal','bold'], fontStyle: ['normal','italic'], textAlign: ['left','center','right','justify'], fitMode: ['contain','cover','fill','none'] };
    if (choices[property] && !choices[property]!.includes(value)) throw new Error('multiSelection.invalidValue');
  }
}
export function translateSelectionElement(element: SimpleElement, dx: number, dy: number, language?: string): SimpleElement {
  const copy = structuredClone(element);
  if (language) {
    const matrix = element.layoutTransform ?? IDENTITY; validateTransform(matrix); const determinant = matrix[0]*matrix[3]-matrix[1]*matrix[2];
    const localX = (matrix[3]*dx-matrix[2]*dy)/determinant, localY = (-matrix[1]*dx+matrix[0]*dy)/determinant;
    const current = copy.langOverrides?.[language] ?? copy.langOverrides?.[language.split('-')[0]] ?? {};
    copy.langOverrides = { ...copy.langOverrides, [language]: { ...current, x: (current.x ?? element.x)+localX, y: (current.y ?? element.y)+localY } };
  } else if (copy.layoutTransform) copy.layoutTransform = multiply(translate(dx, dy), copy.layoutTransform);
  else {
    copy.x += dx; copy.y += dy;
    for (const override of Object.values(copy.langOverrides ?? {})) { if (override.x !== undefined) override.x += dx; if (override.y !== undefined) override.y += dy; }
  }
  return copy;
}
/** Produces independent per-element patches; a caller commits the complete result once. */
export function editSelection(elements: SimpleElement[], locked: ReadonlySet<string>, action: SelectionAction, page: Pick<PageSettings, 'width' | 'height'>, previewLanguage?: string): Map<string, SimpleElement> {
  const result = new Map<string, SimpleElement>();
  if (action.type === 'property') {
    validateProperty(action.property, action.value);
    for (const element of elements) {
      if (locked.has(element.id) || !supportsProperty(element, action.property) || propertyValue(element, action.property) === action.value) continue;
      result.set(element.id, action.property === 'fitMode' ? { ...element, preserveAspectRatio: false, fitMode: action.value as SimpleElement['fitMode'] }
        : { ...element, style: { ...element.style, [action.property]: action.value } });
    }
    return result;
  }
  if (action.type === 'distribute' && locked.size) throw new Error('multiSelection.unlockToDistribute');
  if (action.type === 'distribute' && elements.length < 3) throw new Error('multiSelection.selectThree');
  const effective = elements.map(element => ({ element, bounds: transformedBounds([effectiveDocumentElement(element, action.language ?? previewLanguage ?? '')]) }));
  const axis = action.axis, size = axis === 'x' ? 'width' : 'height';
  const start = action.reference === 'page' ? 0 : Math.min(...effective.map(item => item.bounds[axis]));
  const end = action.reference === 'page' ? page[size] : Math.max(...effective.map(item => item.bounds[axis]+item.bounds[size]));
  if (action.type === 'align') {
    const target = action.position === 'start' ? start : action.position === 'center' ? (start+end)/2 : end;
    for (const { element, bounds } of effective) {
      if (locked.has(element.id)) continue;
      const current = bounds[axis]+(action.position === 'start' ? 0 : action.position === 'center' ? bounds[size]/2 : bounds[size]);
      const delta = target-current;
      if (Math.abs(delta) > 1e-8) result.set(element.id, translateSelectionElement(element, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0, action.language));
    }
  } else {
    const sorted = [...effective].sort((a,b) => a.bounds[axis]-b.bounds[axis]);
    const gap = (end-start-sorted.reduce((sum,item) => sum+item.bounds[size], 0))/(sorted.length-1);
    if (gap < 0) throw new Error('multiSelection.notEnoughSpace');
    let position = start;
    for (const { element, bounds } of sorted) {
      const delta = position-bounds[axis];
      if (Math.abs(delta) > 1e-8) result.set(element.id, translateSelectionElement(element, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0, action.language));
      position += bounds[size]+gap;
    }
  }
  return result;
}
