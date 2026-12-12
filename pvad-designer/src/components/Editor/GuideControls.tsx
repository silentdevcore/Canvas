import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PageGuide } from '@/types';
import { UNIT_TO_PX } from '@/utils/units';
function GuideRow({ guide, index, unit, extent, onChange, onDelete }: {
  guide: PageGuide; index: number; unit: string; extent: number;
  onChange: (guide: PageGuide) => void; onDelete: () => void;
}) {
  const { t } = useTranslation('editor');
  const factor = UNIT_TO_PX[unit] ?? 1;
  const display = Number((guide.position/factor).toFixed(4)).toString();
  const [draft, setDraft] = useState(display); const cancelled = useRef(false);
  useEffect(() => setDraft(display), [display]);
  const label = `${t(guide.axis === 'x' ? 'guides.vertical' : 'guides.horizontal')} ${index+1} (${unit})`;
  return <div className="editor-guide-control-row">
    <label>{label}<input type="number" step="any" aria-label={label} value={draft} disabled={guide.locked}
      onChange={event => setDraft(event.target.value)} onBlur={() => {
        if (cancelled.current) { cancelled.current = false; setDraft(display); return; }
        const position = Number(draft)*factor;
        if (draft !== display && draft.trim() && Number.isFinite(position)) onChange({ ...guide, position: Math.max(0, Math.min(extent, position)) });
        else setDraft(display);
      }} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { cancelled.current = true; event.currentTarget.blur(); } }} /></label>
    <label className="editor-guide-lock"><input type="checkbox" checked={!!guide.locked} aria-label={t('guides.lock', { number: index+1 })}
      onChange={() => onChange({ ...guide, locked: !guide.locked })} />{t('guides.locked')}</label>
    <button type="button" disabled={guide.locked} aria-label={t('guides.delete', { number: index+1 })} onClick={onDelete}>×</button>
  </div>;
}
export function GuideControls({ guides, width, height, unit, onChange }: {
  guides: PageGuide[]; width: number; height: number; unit: string; onChange: (guides: PageGuide[]) => void;
}) {
  const { t } = useTranslation('editor');
  return <details className="editor-inspector-group editor-guide-controls">
    <summary>{t('guides.title')} <span>{guides.length}</span></summary>
    <p>{t('guides.hint')}</p>
    <div className="editor-layer-group-buttons">{(['x', 'y'] as const).map(axis => <button key={axis} type="button" disabled={guides.length >= 1000}
      onClick={() => onChange([...guides, { id: crypto.randomUUID(), axis, position: (axis === 'x' ? width : height)/2 }])}>
      {t(axis === 'x' ? 'guides.addVertical' : 'guides.addHorizontal')}</button>)}</div>
    {guides.map((guide, index) => <GuideRow key={guide.id} guide={guide} index={index} unit={unit} extent={guide.axis === 'x' ? width : height}
      onChange={next => onChange(guides.map(item => item.id === next.id ? next : item))} onDelete={() => onChange(guides.filter(item => item.id !== guide.id))} />)}
  </details>;
}
