import { type PointerEvent, RefObject, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { documentRulerTicks } from '@/utils/documentRuler';
import { toDisplay } from '@/utils/units';

interface Props {
  viewportRef: RefObject<HTMLDivElement>;
  pageRef: RefObject<HTMLDivElement>;
  width: number;
  height: number;
  zoom: number;
  unit: string;
  onGuideStart?: (axis: 'x' | 'y', event: PointerEvent) => void;
}

export function DocumentRulers({ viewportRef, pageRef, width, height, zoom, unit, onGuideStart }: Props) {
  const { t, i18n } = useTranslation('editor');
  const horizontal = useRef<SVGSVGElement>(null);
  const vertical = useRef<SVGSVGElement>(null);
  const [metrics, setMetrics] = useState({ width: 0, height: 0, x: 0, y: 0 });

  useEffect(() => {
    const viewport = viewportRef.current;
    const page = pageRef.current;
    const top = horizontal.current;
    const side = vertical.current;
    if (!viewport || !page || !top || !side) return;
    let frame = 0;
    const sync = () => {
      const topBounds = top.getBoundingClientRect();
      const sideBounds = side.getBoundingClientRect();
      const currentPage = pageRef.current;
      if (!currentPage) return;
      const pageBounds = currentPage.getBoundingClientRect();
      // Normalize parent entrance animations as well as the page's own zoom.
      const next = {
        width: top.clientWidth,
        height: side.clientHeight,
        x: topBounds.width ? (pageBounds.left - topBounds.left) * top.clientWidth / topBounds.width : 0,
        y: sideBounds.height ? (pageBounds.top - sideBounds.top) * side.clientHeight / sideBounds.height : 0,
      };
      setMetrics(previous => Object.keys(next).every(key => previous[key as keyof typeof next] === next[key as keyof typeof next]) ? previous : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    sync();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(page);
    observer?.observe(viewport);
    observer?.observe(top);
    observer?.observe(side);
    if (viewport.firstElementChild) observer?.observe(viewport.firstElementChild);
    // Framer Motion updates ancestor transforms through inline styles rather
    // than CSS animation events, so resample those coordinate changes too.
    const ancestors = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
    for (let ancestor: Element | null = viewport; ancestor; ancestor = ancestor.parentElement) {
      ancestors?.observe(ancestor, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    viewport.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Entrance animations can finish without changing an observed layout size.
    const animationFinished = (event: Event) => {
      if (event.target instanceof Element && event.target.contains(viewport)) schedule();
    };
    window.addEventListener('animationend', animationFinished, true);
    window.addEventListener('transitionend', animationFinished, true);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      ancestors?.disconnect();
      viewport.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('animationend', animationFinished, true);
      window.removeEventListener('transitionend', animationFinished, true);
    };
  }, [viewportRef, pageRef, width, height, zoom]);

  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 6 });
  const ticksX = documentRulerTicks(width, zoom, unit, metrics.x, metrics.width);
  const ticksY = documentRulerTicks(height, zoom, unit, metrics.y, metrics.height);
  return <>
    <div className="editor-ruler-unit" aria-hidden="true">{unit}</div>
    <svg ref={horizontal} onPointerDown={onGuideStart ? event => onGuideStart('y', event) : undefined} className="editor-ruler-horizontal" role="img"
      aria-label={t('canvasStage.horizontalRuler', { unit, extent: toDisplay(width, unit) })}>
      <g aria-hidden="true">{ticksX.map(tick => <g key={tick.value} data-ruler-value={tick.value}>
        <line x1={tick.position} x2={tick.position} y1={tick.major ? 14 : 18} y2={22} />
        {tick.major && <text x={tick.position + 3} y={11}>{number.format(tick.value)}</text>}
      </g>)}</g>
    </svg>
    <svg ref={vertical} onPointerDown={onGuideStart ? event => onGuideStart('x', event) : undefined} className="editor-ruler-vertical" role="img"
      aria-label={t('canvasStage.verticalRuler', { unit, extent: toDisplay(height, unit) })}>
      <g aria-hidden="true">{ticksY.map(tick => <g key={tick.value} data-ruler-value={tick.value}>
        <line x1={tick.major ? 14 : 18} x2={22} y1={tick.position} y2={tick.position} />
        {tick.major && <text transform={`translate(11 ${tick.position + 3}) rotate(-90)`} textAnchor="end">{number.format(tick.value)}</text>}
      </g>)}</g>
    </svg>
  </>;
}
