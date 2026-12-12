import { UNIT_TO_PX } from './units';

export interface RulerTick { value: number; position: number; major: boolean }

/** Visible ticks only, using the editor's document units without rounding coordinates. */
export function documentRulerTicks(length: number, zoom: number, unit: string, origin: number, viewport: number): RulerTick[] {
  const factor = UNIT_TO_PX[unit] ?? 1;
  if (![length, zoom, origin, viewport].every(Number.isFinite) || length <= 0 || zoom <= 0 || viewport <= 0) return [];
  const minimum = 60 / (factor * zoom);
  const power = 10 ** Math.floor(Math.log10(minimum));
  const major = [1, 2, 5, 10].map(value => value * power).find(value => value >= minimum) ?? power * 10;
  const minor = major / 5;
  const spacing = minor * factor * zoom;
  const first = Math.max(0, Math.ceil(-origin / spacing));
  const last = Math.min(Math.floor(length / factor / minor + 1e-9), Math.floor((viewport - origin) / spacing));
  const ticks: RulerTick[] = [];
  for (let index = first; index <= last; index++) {
    ticks.push({ value: Number((index * minor).toPrecision(12)), position: origin + index * spacing, major: index % 5 === 0 });
  }
  return ticks;
}
