/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useGuideDrag } from '@/hooks/useGuideDrag';
import type { PageGuide } from '@/types';
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLDivElement;
let result: ReturnType<typeof useGuideDrag>;
let guides: PageGuide[]; let pageId: string; let rtl: boolean;
const commit = jest.fn();
const pageRef = { current: null as HTMLDivElement | null };
function Probe() { result = useGuideDrag({ pageRef, pageId, guides, width: 200, height: 300, zoom: 2, rtl, enabled: true, commit }); return null; }
const render = () => act(() => root.render(<Probe />));
const event = (name: string, x: number, y: number) => { const value = new MouseEvent(name, { clientX: x, clientY: y, cancelable: true }); Object.defineProperty(value, 'pointerId', { value: 1 }); act(() => window.dispatchEvent(value)); };
const start = (existing?: PageGuide) => act(() => result.start('x', { button: 0, pointerId: 1, preventDefault: jest.fn(), stopPropagation: jest.fn() } as any, existing));
beforeEach(() => {
  guides = []; pageId = 'page'; rtl = false; commit.mockClear();
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => 'guide-id' } });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  pageRef.current = document.createElement('div'); pageRef.current.getBoundingClientRect = () => ({ left: 100, top: 50, width: 400, height: 600 } as DOMRect); render();
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
it('stores document points once per ruler gesture at fractional positions', () => {
  start(); event('pointermove', 301, 250); expect(result.preview?.position).toBe(100.5); expect(commit).not.toHaveBeenCalled();
  event('pointerup', 301, 250); expect(commit).toHaveBeenCalledTimes(1); expect(commit).toHaveBeenCalledWith('page', [{ id: 'guide-id', axis: 'x', position: 100.5 }]);
});
it('mirrors horizontal coordinates in RTL and cancels stale page gestures', () => {
  rtl = true; render(); start(); event('pointerup', 200, 250);
  expect(commit.mock.calls[0][1][0].position).toBe(150);
  commit.mockClear(); start(); pageId = 'another'; render(); event('pointerup', 200, 250); expect(commit).not.toHaveBeenCalled();
});
it('deletes an unlocked guide outside the page and protects locked guides', () => {
  guides = [{ id: 'existing', axis: 'x', position: 50 }]; render(); start(guides[0]); event('pointerup', 20, 100); expect(commit).toHaveBeenCalledWith('page', []);
  commit.mockClear(); guides = [{ ...guides[0], locked: true }]; render(); start(guides[0]); event('pointerup', 300, 200); expect(commit).not.toHaveBeenCalled();
});
it('cancels without document edits on Escape', () => {
  start(); act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))); event('pointerup', 300, 200); expect(commit).not.toHaveBeenCalled();
});
it('does not create an extra guide once the page limit is reached', () => {
  guides = Array.from({ length: 1000 }, (_, index) => ({ id: `guide-${index}`, axis: 'x', position: index/10 }));
  render(); start(); event('pointerup', 300, 200); expect(commit).not.toHaveBeenCalled(); expect(result.preview).toBeNull();
});
