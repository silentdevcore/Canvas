import { useEffect, useRef, useState, type RefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { PageGuide } from '@/types';
interface Options {
  pageRef: RefObject<HTMLDivElement>; pageId: string; guides: PageGuide[];
  width: number; height: number; zoom: number; rtl: boolean; enabled: boolean;
  commit: (pageId: string, guides: PageGuide[]) => void;
}
export function useGuideDrag(options: Options) {
  const current = useRef(options); current.current = options;
  const [preview, setPreview] = useState<PageGuide | null>(null);
  const drag = useRef<{ pageId: string; guide: PageGuide; existing: boolean; pointerId: number } | null>(null);
  const cancel = () => { drag.current = null; setPreview(null); };
  useEffect(() => {
    const position = (event: PointerEvent) => {
      const state = current.current, bounds = state.pageRef.current?.getBoundingClientRect();
      if (!bounds || bounds.width <= 0 || bounds.height <= 0) return null;
      const x = (event.clientX-bounds.left)*state.width/bounds.width, y = (event.clientY-bounds.top)*state.height/bounds.height;
      return { x: state.rtl ? state.width-x : x, y, inside: x >= 0 && x <= state.width && y >= 0 && y <= state.height };
    };
    const move = (event: PointerEvent) => {
      const token = drag.current, state = current.current;
      if (!token || event.pointerId !== token.pointerId) return;
      if (!state.enabled || token.pageId !== state.pageId) { cancel(); return; }
      const point = position(event); if (!point) return;
      event.preventDefault(); setPreview({ ...token.guide, position: point[token.guide.axis] });
    };
    const up = (event: PointerEvent) => {
      const token = drag.current; if (!token || event.pointerId !== token.pointerId) return;
      const state = current.current, point = position(event); cancel();
      if (!state.enabled || token.pageId !== state.pageId || !point) return;
      const latest = state.guides.find(guide => guide.id === token.guide.id);
      if (token.existing && (!latest || latest.locked)) return;
      if (!point.inside) { if (token.existing) state.commit(state.pageId, state.guides.filter(guide => guide.id !== token.guide.id)); return; }
      if (!token.existing && state.guides.length >= 1000) return;
      const guide = { ...(latest ?? token.guide), position: point[token.guide.axis] };
      state.commit(state.pageId, token.existing ? state.guides.map(item => item.id === guide.id ? guide : item) : [...state.guides, guide]);
    };
    const key = (event: KeyboardEvent) => { if (drag.current && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); } };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel); window.addEventListener('keydown', key, true);
    return () => { drag.current = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('keydown', key, true); };
  }, []);
  useEffect(() => { cancel(); }, [options.pageId, options.enabled]);
  return { preview, cancel, start: (axis: PageGuide['axis'], event: ReactPointerEvent, existing?: PageGuide) => {
    if (!current.current.enabled || existing?.locked || event.button !== 0) return;
    if (!existing && current.current.guides.length >= 1000) return;
    event.preventDefault(); event.stopPropagation();
    const guide = existing ?? { id: crypto.randomUUID(), axis, position: 0 };
    drag.current = { pageId: current.current.pageId, guide, existing: !!existing, pointerId: event.pointerId }; setPreview(guide);
  } };
}
