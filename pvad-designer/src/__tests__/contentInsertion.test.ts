import type { Page, PageSettings, SimpleElement } from '../types';
import { DEFAULT_PAGE_SETTINGS } from '../store';
import { BLOCK_GAP, autoPlacement, prepareBlockInsertion, preparePageKitInsertion } from '../utils/contentInsertion';

let sequence = 0;
Object.defineProperty(globalThis, 'crypto', {
  value: { randomUUID: () => `00000000-0000-4000-8000-${String(sequence++).padStart(12, '0')}` },
  configurable: true,
});

const element = (id: string, fieldName?: string): SimpleElement => ({
  id,
  type: fieldName ? 'field' : 'text',
  x: 0,
  y: 0,
  width: 100,
  height: 20,
  fieldName,
  binding: id,
});

describe('Content insertion', () => {
  it('remaps IDs, preserves references, and namespaces only conflicting fields', () => {
    const existing: Page[] = [{ id: 'page-existing', elements: [element('existing', 'customer')] }];
    const source = [element('source', 'customer')];
    source[0].repeat = { dataPath: 'items', templateId: 'source' };

    const [inserted] = prepareBlockInsertion(source, existing, DEFAULT_PAGE_SETTINGS, { x: 40, y: 60 });

    expect(inserted.id).not.toBe('source');
    expect(inserted.repeat?.templateId).toBe(inserted.id);
    expect(inserted.fieldName).toBe('customer_2');
    expect(inserted.x).toBe(40);
    expect(inserted.y).toBe(60);
  });

  it('fits page kits proportionally and centers them in the target page', () => {
    const source: Page[] = [{ id: 'source-page', elements: [{ ...element('title'), x: 100, y: 50, width: 200, height: 40 }] }];
    const target = { ...DEFAULT_PAGE_SETTINGS, width: 595, height: 842 } as PageSettings;

    const result = preparePageKitInsertion(source, [], { width: 1280, height: 720 }, target);

    expect(result.scaled).toBe(true);
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].id).not.toBe('source-page');
    expect(result.pages[0].elements[0].width).toBeCloseTo(92.96875);
    expect(result.pages[0].elements[0].y).toBeGreaterThan(250);
  });

  it('rejects empty blocks and page kits before mutation', () => {
    expect(() => prepareBlockInsertion([], [], DEFAULT_PAGE_SETTINGS)).toThrow('empty');
    expect(() => preparePageKitInsertion([{ id: 'empty', elements: [] }], [], { width: 595, height: 842 }, DEFAULT_PAGE_SETTINGS)).toThrow('no insertable');
  });
});

describe('Automatic block placement', () => {
  const settings = { ...DEFAULT_PAGE_SETTINGS, width: 595, height: 842, margins: { top: 40, right: 40, bottom: 40, left: 40 }, headerEnabled: false, footerEnabled: false } as PageSettings;
  const box = (id: string, x: number, y: number, width: number, height: number): SimpleElement => ({ id, type: 'text', x, y, width, height });

  it('starts at the top of the writable area on an empty page', () => {
    expect(autoPlacement({ width: 300, height: 50 }, [], settings)).toMatchObject({ fits: true, x: 40, y: 40, anchor: 'top' });
  });

  it('respects an enabled header that is taller than the top margin', () => {
    const withHeader = { ...settings, headerEnabled: true, headerHeight: 70 } as PageSettings;
    expect(autoPlacement({ width: 300, height: 50 }, [], withHeader)).toMatchObject({ y: 70 });
  });

  it('goes below the lowest element when nothing is selected', () => {
    const page = [box('a', 40, 40, 500, 30), box('b', 40, 80, 200, 60)];
    expect(autoPlacement({ width: 300, height: 50 }, page, settings)).toMatchObject({ fits: true, x: 40, y: 140 + BLOCK_GAP, anchor: 'belowLast', anchorId: 'b' });
  });

  it('uses the first gap below the selection that is tall enough, without moving content', () => {
    const page = [box('head', 40, 40, 500, 30), box('selected', 40, 80, 200, 40), box('table', 40, 150, 500, 100)];
    const small = autoPlacement({ width: 200, height: 10 }, page, settings, [page[1]]);
    expect(small).toMatchObject({ fits: true, x: 40, y: 120 + BLOCK_GAP, anchor: 'belowSelection', anchorId: 'selected' });
    const tall = autoPlacement({ width: 200, height: 60 }, page, settings, [page[1]]);
    expect(tall).toMatchObject({ fits: true, y: 250 + BLOCK_GAP });
  });

  it('reports a full page instead of overlapping', () => {
    const page = [box('full', 40, 40, 500, 740)];
    expect(autoPlacement({ width: 300, height: 50 }, page, settings)).toEqual({ fits: false, scale: 1, anchor: 'belowLast' });
  });

  it('scales blocks wider than the writable area proportionally', () => {
    const plan = autoPlacement({ width: 1030, height: 100 }, [], settings);
    expect(plan.scale).toBeCloseTo(0.5);
    expect(plan).toMatchObject({ fits: true, width: 515, height: 50 });
    const [inserted] = prepareBlockInsertion([{ ...box('wide', 0, 0, 1030, 100), style: { fontSize: 20 } }], [], settings, { x: 40, y: 40 }, plan.scale);
    expect(inserted).toMatchObject({ x: 40, y: 40, width: 515, height: 50 });
    expect(inserted.style?.fontSize).toBe(10);
  });

  it('lets a block slightly wider than the writable area reach into the margin unscaled', () => {
    expect(autoPlacement({ width: 525, height: 50 }, [], settings)).toMatchObject({ fits: true, scale: 1, x: 40 });
  });

  it('ignores hidden elements', () => {
    const page = [{ ...box('hidden', 40, 40, 500, 740), hidden: true }];
    expect(autoPlacement({ width: 300, height: 50 }, page, settings)).toMatchObject({ fits: true, y: 40, anchor: 'top' });
  });
});
