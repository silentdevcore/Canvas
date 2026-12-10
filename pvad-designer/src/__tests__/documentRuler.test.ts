import { documentRulerTicks } from '@/utils/documentRuler';

it.each([['px', 1], ['pt', 1], ['mm', 2.8346], ['cm', 28.346], ['in', 72]])('aligns %s ticks to document coordinates at fractional zoom', (unit, factor) => {
  const ticks = documentRulerTicks(842, 0.63, unit as string, -42, 400);
  expect(ticks.length).toBeGreaterThan(3);
  for (const tick of ticks) {
    expect(tick.position).toBeGreaterThanOrEqual(0);
    expect(tick.position).toBeLessThanOrEqual(400);
    expect(tick.position).toBeCloseTo(-42 + tick.value * Number(factor) * 0.63, 6);
  }
  const major = ticks.filter(tick => tick.major);
  expect(major.length).toBeGreaterThan(1);
  expect(major[1].position - major[0].position).toBeGreaterThanOrEqual(60 - 1e-6);
});

it('keeps the origin at the page edge and never labels beyond the page', () => {
  const ticks = documentRulerTicks(100, 1, 'px', 24, 500);
  expect(ticks[0]).toEqual({ value: 0, position: 24, major: true });
  expect(ticks.at(-1)!.value).toBeLessThanOrEqual(100);
});

it('only creates visible ticks for very large, scrolled documents', () => {
  const ticks = documentRulerTicks(1e9, 2, 'mm', -2e6, 1200);
  expect(ticks.length).toBeGreaterThan(0);
  expect(ticks.length).toBeLessThan(110);
  expect(ticks.every(tick => tick.position >= 0 && tick.position <= 1200)).toBe(true);
});

it('handles hidden and invalid geometry without generating ticks', () => {
  expect(documentRulerTicks(595, 1, 'px', 0, 0)).toEqual([]);
  expect(documentRulerTicks(595, 0, 'px', 0, 400)).toEqual([]);
  expect(documentRulerTicks(NaN, 1, 'mm', 0, 400)).toEqual([]);
});
