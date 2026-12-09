/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { usePageZoom } from '@/hooks/usePageZoom';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let viewport: HTMLDivElement;
let availableWidth: number;
let availableHeight: number;
let resize: () => void;
let result: ReturnType<typeof usePageZoom>;
let width = 595;
let height = 842;
let enabled = true;
const originalObserver = globalThis.ResizeObserver;
const originalMatchMedia = window.matchMedia;
const disconnect = jest.fn();
const viewportRef = { current: null as HTMLDivElement | null };
function Probe() {
  result = usePageZoom(viewportRef, width, height, enabled);
  return null;
}
const render = () => act(() => root.render(<Probe />));

beforeEach(() => {
  availableWidth = 700; availableHeight = 600;
  width = 595; height = 842; enabled = true;
  viewport = document.createElement('div');
  viewport.innerHTML = '<div style="padding:24px"></div>';
  Object.defineProperties(viewport, {
    clientWidth: { get: () => availableWidth },
    clientHeight: { get: () => availableHeight },
  });
  document.body.appendChild(viewport);
  viewportRef.current = viewport;
  globalThis.ResizeObserver = jest.fn(callback => {
    resize = () => callback([], {} as ResizeObserver);
    return { observe: jest.fn(), unobserve: jest.fn(), disconnect };
  }) as unknown as typeof ResizeObserver;
  window.matchMedia = jest.fn(() => ({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() })) as unknown as typeof window.matchMedia;
  root = createRoot(document.createElement('div'));
  disconnect.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  viewport.remove();
  globalThis.ResizeObserver = originalObserver;
  window.matchMedia = originalMatchMedia;
});

test('fits both dimensions, follows resize and re-enables fitting after manual zoom', () => {
  render();
  expect(result.zoomLevel * height).toBeLessThanOrEqual(availableHeight - 48);
  act(() => { availableWidth = 350; resize(); });
  expect(result.zoomLevel * width).toBeLessThanOrEqual(availableWidth - 48);
  act(() => result.setZoomLevel(1.5));
  expect(result.fitPage).toBe(false);
  act(() => { availableWidth = 1000; window.dispatchEvent(new Event('resize')); });
  expect(result.zoomLevel).toBe(1.5);
  act(() => result.fitToPage());
  expect(result.fitPage).toBe(true);
  expect(result.zoomLevel * height).toBeLessThanOrEqual(availableHeight - 48);
});

test('recalculates for landscape pages but preserves manual zoom on page changes', () => {
  render();
  const portraitZoom = result.zoomLevel;
  width = 842; height = 595; render();
  expect(result.zoomLevel).toBeGreaterThan(portraitZoom);
  act(() => result.setZoomLevel(previous => previous + 0.25));
  const manualZoom = result.zoomLevel;
  width = 2000; height = 3000; render();
  expect(result.zoomLevel).toBe(manualZoom);
});

test('leaves other editor surfaces at their existing zoom and cleans up observation', () => {
  enabled = false; render();
  expect(result.zoomLevel).toBe(1);
  expect(globalThis.ResizeObserver).not.toHaveBeenCalled();
  enabled = true; render();
  expect(globalThis.ResizeObserver).toHaveBeenCalledTimes(1);
  enabled = false; render();
  expect(disconnect).toHaveBeenCalledTimes(1);
});
