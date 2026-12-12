import { snapRectangle } from '@/utils/smartSnap';
const options = { zoom: 1, width: 500, height: 500, targets: [], guides: [], smart: true };
it('gives guides priority over closer object edges and keeps the radius in screen pixels', () => {
  const base = { ...options, guides: [{ id: 'g', axis: 'x' as const, position: 100 }], targets: [{ x: 97, y: 0, width: 20, height: 20 }] };
  expect(snapRectangle({ x: 96, y: 70, width: 30, height: 20 }, base).x).toBe(100);
  expect(snapRectangle({ x: 96, y: 70, width: 30, height: 20 }, { ...base, zoom: 2, targets: [] }).x).toBe(96);
  expect(snapRectangle({ x: 90, y: 70, width: 80, height: 20 }, { ...base, zoom: .5, targets: [] }).x).toBe(100);
});
it('aligns edges and centres to page, margin and object anchors', () => {
  expect(snapRectangle({ x: 218, y: 100, width: 60, height: 20 }, options).x).toBe(220);
  expect(snapRectangle({ x: 47, y: 100, width: 20, height: 20 }, { ...options, margins: { left: 48, right: 48, top: 48, bottom: 48 } }).x).toBe(48);
  expect(snapRectangle({ x: 157, y: 70, width: 20, height: 20 }, { ...options, targets: [{ x: 100, y: 20, width: 60, height: 30 }] }).x).toBe(160);
});
it('shows matching distances between adjacent neighbours', () => {
  const result = snapRectangle({ x: 71, y: 20, width: 20, height: 20 }, { ...options, targets: [{ x: 20, y: 20, width: 40, height: 20 }, { x: 100, y: 20, width: 40, height: 20 }] });
  expect(result.x).toBe(70); expect(result.indicators.find(item => item.axis === 'x')).toMatchObject({ kind: 'spacing', distance: 10 });
});
it('bypasses every snap target with Alt and retains the separate grid option', () => {
  const rect = { x: 98, y: 71, width: 20, height: 20 };
  expect(snapRectangle(rect, { ...options, grid: 24, disabled: true })).toEqual({ x: 98, y: 71, indicators: [] });
  expect(snapRectangle(rect, { ...options, grid: 24, smart: false }).x).toBe(96);
});
