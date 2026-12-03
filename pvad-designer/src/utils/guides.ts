import type { PageGuide } from '@/types';
export function validatePageGuides(value: unknown): asserts value is PageGuide[] {
  if (!Array.isArray(value) || value.length > 1000) throw new Error('guides.invalid');
  const ids = new Set<string>();
  for (const guide of value) {
    if (!guide || typeof guide.id !== 'string' || !guide.id.trim() || guide.id.length > 200 || ids.has(guide.id)
      || !['x', 'y'].includes(guide.axis) || !Number.isFinite(guide.position) || guide.position < 0 || guide.position > 1e9
      || guide.locked != null && typeof guide.locked !== 'boolean') throw new Error('guides.invalid');
    ids.add(guide.id);
  }
}
