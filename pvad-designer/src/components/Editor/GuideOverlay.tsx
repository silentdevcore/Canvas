import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PageGuide } from '@/types';
import type { SnapIndicator } from '@/utils/smartSnap';
import { UNIT_TO_PX, toDisplay } from '@/utils/units';
export function GuideOverlay({ guides, preview, indicators, width, height, zoom, rtl, unit, onStart, onChange }: {
  guides: PageGuide[]; preview: PageGuide | null; indicators: SnapIndicator[];
  width: number; height: number; zoom: number; rtl: boolean; unit: string;
  onStart: (axis: PageGuide['axis'], event: PointerEvent, guide: PageGuide) => void;
  onChange: (guides: PageGuide[]) => void;
}) {
  const { t } = useTranslation('editor');
  const shown = preview ? [...guides.filter(guide => guide.id !== preview.id), preview] : guides;
  return <div className="editor-guides-overlay" data-html2canvas-ignore="true">
    {shown.filter(guide => guide.position >= 0 && guide.position <= (guide.axis === 'x' ? width : height)).map(guide => <div key={guide.id}
      className={`editor-guide-line editor-guide-line--${guide.axis}`} role="button" tabIndex={guide.locked ? -1 : 0} aria-disabled={!!guide.locked}
      aria-label={t(guide.axis === 'x' ? 'guides.verticalAt' : 'guides.horizontalAt', { position: toDisplay(guide.position, unit), unit })}
      style={guide.axis === 'x' ? { left: rtl ? width-guide.position : guide.position, width: 8/zoom, marginLeft: -4/zoom, cursor: 'ew-resize', pointerEvents: guide.locked ? 'none' : 'auto' }
        : { top: guide.position, height: 8/zoom, marginTop: -4/zoom, cursor: 'ns-resize', pointerEvents: guide.locked ? 'none' : 'auto' }}
      onPointerDown={event => onStart(guide.axis, event, guide)} onKeyDown={event => {
        event.stopPropagation(); if (guide.locked) return;
        if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); onChange(guides.filter(item => item.id !== guide.id)); return; }
        const direction = guide.axis === 'x' ? event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0 : event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (!direction) return; event.preventDefault();
        const delta = direction*(event.shiftKey ? 10 : 1)*(UNIT_TO_PX[unit] ?? 1)*(guide.axis === 'x' && rtl ? -1 : 1);
        onChange(guides.map(item => item.id === guide.id ? { ...item, position: Math.max(0, Math.min(guide.axis === 'x' ? width : height, item.position+delta)) } : item));
      }}><span /></div>)}
    <svg className="editor-snap-overlay" width={width} height={height} aria-hidden="true">
      {indicators.map((indicator, index) => <g key={index} stroke="#d946a0" fill="#9d1768" strokeWidth={1/zoom}>
        {indicator.kind !== 'spacing' && (indicator.axis === 'x'
          ? <line x1={rtl ? width-indicator.position : indicator.position} x2={rtl ? width-indicator.position : indicator.position} y1={0} y2={height} />
          : <line x1={0} x2={width} y1={indicator.position} y2={indicator.position} />)}
        {indicator.segments?.map((segment, part) => {
          const horizontal = indicator.axis === 'x';
          const from = horizontal && rtl ? width-segment.from : segment.from, to = horizontal && rtl ? width-segment.to : segment.to;
          const cross = !horizontal && rtl ? width-segment.cross : segment.cross;
          const label = `${toDisplay(indicator.distance ?? 0, unit)} ${unit}`;
          const side = cross < (horizontal ? height : width)/2 ? 1 : -1;
          const labelX = horizontal ? (from+to)/2 : cross+side*(part % 2 ? 88 : 32)/zoom;
          const labelY = horizontal ? cross+side*(part % 2 ? 36 : 18)/zoom : (from+to)/2;
          const labelWidth = (label.length*6.5+8)/zoom;
          return <g key={part}><line x1={horizontal ? from : cross} x2={horizontal ? to : cross} y1={horizontal ? cross : from} y2={horizontal ? cross : to} />
            <line opacity="0.4" strokeDasharray={`${2/zoom} ${2/zoom}`} x1={horizontal ? labelX : cross} x2={labelX} y1={horizontal ? cross : labelY} y2={labelY} />
            <rect x={labelX-labelWidth/2} y={labelY-11/zoom} width={labelWidth} height={15/zoom} rx={2/zoom} fill="#fff" />
            <text stroke="none" fontSize={11/zoom} textAnchor="middle" x={labelX} y={labelY}>{label}</text></g>;
        })}
      </g>)}
    </svg>
  </div>;
}
