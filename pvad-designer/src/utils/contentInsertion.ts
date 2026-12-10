import type { Page, PageSettings, SimpleElement } from '@/types';

const FORM_TYPES = new Set(['field', 'textarea', 'checkbox', 'radio', 'optionlist', 'dropdown', 'button', 'signature']);
const REFERENCE_KEYS = new Set(['templateId', 'bookmarkTarget', 'commentId', 'elementGroup', 'pageId', 'targetElementId']);

function uniqueId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function rewriteReferences(value: unknown, ids: ReadonlyMap<string, string>, key?: string): unknown {
  if (typeof value === 'string') return key && REFERENCE_KEYS.has(key) ? ids.get(value) ?? value : value;
  if (Array.isArray(value)) return value.map(item => rewriteReferences(item, ids, key));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, item]) => [childKey, rewriteReferences(item, ids, childKey)]));
  }
  return value;
}

function fieldNames(pages: readonly Page[]): Set<string> {
  return new Set(pages.flatMap(page => page.elements)
    .filter(element => FORM_TYPES.has(element.type) && element.fieldName)
    .map(element => element.fieldName!));
}

function resolveFieldName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  let suffix = 2;
  while (used.has(`${name}_${suffix}`)) suffix += 1;
  const result = `${name}_${suffix}`;
  used.add(result);
  return result;
}

function validateElements(source: readonly SimpleElement[]): void {
  const ids = source.map(element => element.id);
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) {
    throw new Error('The content contains missing or duplicate element IDs.');
  }
  if (source.some(element => element.type === 'image' && !element.assetId && !element.content)) {
    throw new Error('The content contains an image without an available asset.');
  }
}

function remapElements(source: readonly SimpleElement[], existingPages: readonly Page[], additionalIds: ReadonlyMap<string, string> = new Map()): SimpleElement[] {
  validateElements(source);
  const ids = new Map(additionalIds);
  source.forEach(element => ids.set(element.id, uniqueId(element.type)));
  source.map(element => element.elementGroup).filter((value): value is string => Boolean(value)).forEach(value => {
    if (!ids.has(value)) ids.set(value, uniqueId('group'));
  });
  const usedFields = fieldNames(existingPages);
  return source.map(element => {
    const rewritten = rewriteReferences(clone(element), ids) as SimpleElement;
    rewritten.id = ids.get(element.id)!;
    if (FORM_TYPES.has(rewritten.type) && rewritten.fieldName) {
      rewritten.fieldName = resolveFieldName(rewritten.fieldName, usedFields);
    }
    return rewritten;
  });
}

function scaleElement(element: SimpleElement, scale: number, x: number, y: number): SimpleElement {
  if (Math.abs(scale - 1) < 0.001) return { ...element, x, y };
  return {
    ...element,
    x,
    y,
    width: element.width * scale,
    height: element.height * scale,
    style: element.style ? {
      ...element.style,
      ...(typeof element.style.fontSize === 'number' ? { fontSize: element.style.fontSize * scale } : {}),
      ...(typeof element.style.borderWidth === 'number' ? { borderWidth: element.style.borderWidth * scale } : {}),
      ...(typeof element.style.padding === 'number' ? { padding: element.style.padding * scale } : {}),
    } : element.style,
  };
}

export interface Box { x: number; y: number; width: number; height: number }

export function boundingBox(elements: readonly Pick<SimpleElement, 'x' | 'y' | 'width' | 'height'>[]): Box {
  if (elements.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const minX = Math.min(...elements.map(element => element.x));
  const minY = Math.min(...elements.map(element => element.y));
  const maxX = Math.max(...elements.map(element => element.x + element.width));
  const maxY = Math.max(...elements.map(element => element.y + element.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Places a block with its top-left corner at `target` (page centre when omitted) and
 * optionally scales it proportionally around that corner.
 */
export function prepareBlockInsertion(
  source: readonly SimpleElement[],
  existingPages: readonly Page[],
  pageSettings: PageSettings,
  target?: { x: number; y: number },
  scale = 1,
): SimpleElement[] {
  if (source.length === 0) throw new Error('The content block is empty.');
  const box = boundingBox(source);
  const x = target?.x ?? Math.max(0, (pageSettings.width - box.width * scale) / 2);
  const y = target?.y ?? Math.max(0, (pageSettings.height - box.height * scale) / 2);
  return remapElements(source, existingPages).map(element => scaleElement(
    element,
    scale,
    Math.max(0, x + (element.x - box.x) * scale),
    Math.max(0, y + (element.y - box.y) * scale),
  ));
}

/** Gap between an inserted block and the content above it, in page units. */
export const BLOCK_GAP = 12;

/** The writable area of a page: inside the margins and below/above an enabled header/footer. */
export function contentArea(settings: PageSettings): { left: number; top: number; right: number; bottom: number } {
  const margins = settings.margins ?? { top: 0, right: 0, bottom: 0, left: 0 };
  const top = Math.max(margins.top, settings.headerEnabled ? settings.headerHeight : 0);
  const bottom = settings.height - Math.max(margins.bottom, settings.footerEnabled ? settings.footerHeight : 0);
  return { left: margins.left, top, right: settings.width - margins.right, bottom };
}

export type PlacementAnchor = 'top' | 'belowLast' | 'belowSelection';

export type AutoPlacement =
  | { fits: true; x: number; y: number; width: number; height: number; scale: number; anchor: PlacementAnchor; anchorId?: string }
  | { fits: false; scale: number; anchor: PlacementAnchor };

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/**
 * Finds the next free spot for a block in reading order (never moving existing content):
 * the top of the writable area on an empty page, below the lowest element otherwise, or the
 * first gap below the selection that is tall enough. Blocks wider than the writable area are
 * scaled down proportionally.
 */
export function autoPlacement(
  size: { width: number; height: number },
  pageElements: readonly SimpleElement[],
  settings: PageSettings,
  selection: readonly SimpleElement[] = [],
): AutoPlacement {
  const area = contentArea(settings);
  const areaWidth = Math.max(1, area.right - area.left);
  // Up to 3 % wider than the writable area may reach into the margin instead of being scaled.
  const scale = size.width > areaWidth * 1.03 ? areaWidth / size.width : 1;
  const width = size.width * scale;
  const height = size.height * scale;
  const obstacles = pageElements.filter(element => !element.hidden);

  if (selection.length > 0) {
    const selected = boundingBox(selection);
    const x = Math.min(Math.max(selected.x, area.left), Math.max(area.left, area.right - width));
    const start = Math.max(area.top, selected.y + selected.height + BLOCK_GAP);
    const candidates = [start, ...obstacles.map(element => element.y + element.height + BLOCK_GAP).filter(value => value > start)]
      .sort((a, b) => a - b);
    for (const y of candidates) {
      const box = { x, y, width, height };
      if (y + height > area.bottom) break;
      const padded = { x: box.x, y: box.y - BLOCK_GAP / 2, width: box.width, height: box.height + BLOCK_GAP };
      if (!obstacles.some(element => overlaps(padded, element))) {
        return { fits: true, x, y, width, height, scale, anchor: 'belowSelection', anchorId: selection[selection.length - 1].id };
      }
    }
    return { fits: false, scale, anchor: 'belowSelection' };
  }

  if (obstacles.length === 0) {
    return height <= area.bottom - area.top
      ? { fits: true, x: area.left, y: area.top, width, height, scale, anchor: 'top' }
      : { fits: false, scale, anchor: 'top' };
  }

  const lowest = obstacles.reduce((current, element) => element.y + element.height > current.y + current.height ? element : current);
  const y = Math.max(area.top, lowest.y + lowest.height + BLOCK_GAP);
  return y + height <= area.bottom
    ? { fits: true, x: area.left, y, width, height, scale, anchor: 'belowLast', anchorId: lowest.id }
    : { fits: false, scale, anchor: 'belowLast' };
}

export interface PreparedPageKit {
  pages: Page[];
  scaled: boolean;
  scale: number;
}

export function preparePageKitInsertion(
  sourcePages: readonly Page[],
  existingPages: readonly Page[],
  sourceSize: { width: number; height: number },
  targetSettings: PageSettings,
): PreparedPageKit {
  if (sourcePages.length === 0 || sourcePages.some(page => page.elements.length === 0)) {
    throw new Error('The page kit contains no insertable content.');
  }
  const scale = Math.min(targetSettings.width / sourceSize.width, targetSettings.height / sourceSize.height);
  const offsetX = (targetSettings.width - sourceSize.width * scale) / 2;
  const offsetY = (targetSettings.height - sourceSize.height * scale) / 2;
  const allSourceElements = sourcePages.flatMap(page => page.elements);
  const pageIds = new Map(sourcePages.map(page => [page.id, uniqueId('page')]));
  const remapped = remapElements(allSourceElements, existingPages, pageIds);
  let cursor = 0;
  const pages = sourcePages.map(page => {
    const elements = remapped.slice(cursor, cursor + page.elements.length)
      .map(element => scaleElement(element, scale, offsetX + element.x * scale, offsetY + element.y * scale));
    cursor += page.elements.length;
    return { id: pageIds.get(page.id)!, elements };
  });
  return { pages, scaled: Math.abs(scale - 1) > 0.001, scale };
}
