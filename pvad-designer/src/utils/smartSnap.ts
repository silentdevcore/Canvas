import type { PageGuide } from '@/types';
export interface SnapRect { x: number; y: number; width: number; height: number }
export interface SnapIndicator {
  axis: 'x' | 'y'; position: number; kind: 'guide' | 'page' | 'object' | 'spacing' | 'grid';
  distance?: number; segments?: { from: number; to: number; cross: number }[];
}
interface Options {
  zoom: number; width: number; height: number; targets: SnapRect[]; guides: PageGuide[];
  margins?: { left: number; right: number; top: number; bottom: number };
  smart: boolean; grid?: number; disabled?: boolean;
}
/** All geometry is in document points; the attraction radius stays six screen pixels. */
export function snapRectangle(rect: SnapRect, options: Options): { x: number; y: number; indicators: SnapIndicator[] } {
  if (options.disabled) return { x: rect.x, y: rect.y, indicators: [] };
  const tolerance = 6/Math.max(0.01, options.zoom);
  const indicators: SnapIndicator[] = [];
  const solve = (axis: 'x' | 'y') => {
    const start = rect[axis], size = axis === 'x' ? rect.width : rect.height;
    const extent = axis === 'x' ? options.width : options.height;
    const anchors = [start, start+size/2, start+size];
    const candidates: { delta: number; priority: number; indicator: SnapIndicator }[] = [];
    const add = (position: number, priority: number, kind: SnapIndicator['kind']) => {
      for (const anchor of anchors) if (Math.abs(position-anchor) <= tolerance) candidates.push({ delta: position-anchor, priority, indicator: { axis, position, kind } });
    };
    if (options.smart) {
      for (const guide of options.guides) if (guide.axis === axis) add(guide.position, 0, 'guide');
      for (const position of [0, extent/2, extent]) add(position, 1, 'page');
      if (options.margins) for (const position of axis === 'x' ? [options.margins.left, extent-options.margins.right] : [options.margins.top, extent-options.margins.bottom]) add(position, 1, 'page');
      for (const target of options.targets) {
        const value = target[axis], length = axis === 'x' ? target.width : target.height;
        for (const position of [value, value+length/2, value+length]) add(position, 2, 'object');
      }
      const crossAxis = axis === 'x' ? 'y' : 'x';
      const crossSize = axis === 'x' ? 'height' : 'width';
      const row = options.targets.filter(target => target[crossAxis] < rect[crossAxis]+rect[crossSize] && target[crossAxis]+target[crossSize] > rect[crossAxis])
        .map(target => ({ start: target[axis], end: target[axis]+(axis === 'x' ? target.width : target.height) })).sort((a,b) => a.start-b.start);
      const cross = rect[crossAxis]+rect[crossSize]/2;
      const gapCandidate = (position: number, gap: number, segments: SnapIndicator['segments']) => {
        if (gap >= 0 && Math.abs(position-start) <= tolerance) candidates.push({ delta: position-start, priority: 3, indicator: { axis, position, kind: 'spacing', distance: gap, segments } });
      };
      for (let index = 0; index+1 < row.length; index++) {
        const left = row[index], right = row[index+1]; const gap = right.start-left.end;
        if (gap < 0) continue;
        const middle = (left.end+right.start-size)/2, innerGap = (gap-size)/2;
        gapCandidate(middle, innerGap, [{ from: left.end, to: middle, cross }, { from: middle+size, to: right.start, cross }]);
        gapCandidate(right.end+gap, gap, [{ from: left.end, to: right.start, cross }, { from: right.end, to: right.end+gap, cross }]);
        gapCandidate(left.start-gap-size, gap, [{ from: left.start-gap, to: left.start, cross }, { from: left.end, to: right.start, cross }]);
      }
    }
    candidates.sort((a,b) => a.priority-b.priority || Math.abs(a.delta)-Math.abs(b.delta));
    if (candidates.length) { indicators.push(candidates[0].indicator); return start+candidates[0].delta; }
    if (options.grid && Number.isFinite(options.grid) && options.grid > 0) {
      const position = Math.round(start/options.grid)*options.grid;
      indicators.push({ axis, position, kind: 'grid' }); return position;
    }
    return start;
  };
  const x = solve('x'), y = solve('y');
  for (const indicator of indicators) for (const segment of indicator.segments ?? []) segment.cross += indicator.axis === 'x' ? y-rect.y : x-rect.x;
  return { x, y, indicators };
}
