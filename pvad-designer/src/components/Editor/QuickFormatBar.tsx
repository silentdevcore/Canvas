import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiFolderPlus, FiSliders } from 'react-icons/fi';
import type { SimpleElement } from '@/types';
import { commonPropertyValue, supportsProperty, type CommonProperty, type SelectionAction } from '@/utils/multiSelection';

export interface QuickFormatBounds { x: number; y: number; width: number; height: number }
const BAR_HEIGHT = 40;
/** Space kept free above a selection for its rotation handle (page units, scaled by zoom). */
const ROTATE_HANDLE_SPACE = 44;
const ALIGN_PATHS: Record<string, string> = { left: 'M4 6h16M4 12h10M4 18h13', center: 'M4 6h16M7 12h10M5 18h14', right: 'M4 6h16M10 12h10M7 18h13' };
const hex = (value: string | number | null) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';

/**
 * Small toolbar above the current selection for the most frequent text changes.
 * It uses the same selection edit as the inspector, so locked elements, mixed values
 * and undo behave identically.
 */
export function QuickFormatBar({ elements, locked, fonts, bounds, zoom, pageWidth, rtl, canGroup, onAction, onGroup, onMore }: {
  elements: SimpleElement[]; locked: ReadonlySet<string>; fonts: string[];
  bounds: QuickFormatBounds; zoom: number; pageWidth: number; rtl: boolean; canGroup: boolean;
  onAction: (action: SelectionAction) => void; onGroup: () => void; onMore: () => void;
}) {
  const { t } = useTranslation('editor');
  const editable = elements.filter(element => !locked.has(element.id));
  const eligible = (property: CommonProperty) => editable.filter(element => supportsProperty(element, property));
  const family = eligible('fontFamily'), size = eligible('fontSize'), weight = eligible('fontWeight'), style = eligible('fontStyle'),
    color = eligible('color'), align = eligible('textAlign');
  const commonSize = size.length ? commonPropertyValue(size, 'fontSize') : null;
  const sizeValue = commonSize === null ? '' : String(commonSize);
  const [sizeDraft, setSizeDraft] = useState(sizeValue);
  const cancelled = useRef(false);
  useEffect(() => setSizeDraft(sizeValue), [sizeValue]);
  const commonColor = color.length ? commonPropertyValue(color, 'color') : null;
  const colorRef = useRef<HTMLInputElement>(null);
  const onActionRef = useRef(onAction); onActionRef.current = onAction;
  // Native "change" fires once the picker closes; React's onChange fires on every drag step.
  useEffect(() => {
    const input = colorRef.current; if (!input) return;
    const commit = () => onActionRef.current({ type: 'property', property: 'color', value: input.value });
    input.addEventListener('change', commit);
    return () => input.removeEventListener('change', commit);
  }, [color.length]);

  const hasText = family.length + size.length + weight.length + style.length + color.length + align.length > 0;
  if (!hasText && !canGroup) return null;
  const left = Math.max(0, (rtl ? pageWidth - bounds.x - bounds.width : bounds.x) * zoom);
  const above = (bounds.y - ROTATE_HANDLE_SPACE) * zoom - BAR_HEIGHT - 6;
  const top = above >= 0 ? above : (bounds.y + bounds.height) * zoom + 8;
  const property = (name: CommonProperty, value: string | number) => onAction({ type: 'property', property: name, value });
  const commonFamily = family.length ? commonPropertyValue(family, 'fontFamily') : null;
  const toggle = (name: 'fontWeight' | 'fontStyle', list: SimpleElement[], on: string) => {
    const common = commonPropertyValue(list, name);
    return { pressed: common === null ? 'mixed' as const : common === on, next: common === on ? 'normal' : on };
  };
  const bold = weight.length ? toggle('fontWeight', weight, 'bold') : null;
  const italic = style.length ? toggle('fontStyle', style, 'italic') : null;
  const commonAlign = align.length ? commonPropertyValue(align, 'textAlign') : null;

  return <div className="editor-quick-format" role="toolbar" aria-label={t('quickFormat.label')} style={{ left, top }}
    onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
    {family.length > 0 && <select aria-label={t('multiSelection.fontFamily')} title={t('multiSelection.fontFamily')}
      value={commonFamily === null ? '' : String(commonFamily)} onChange={event => property('fontFamily', event.target.value)}>
      {commonFamily === null && <option value="" disabled>{t('multiSelection.mixed')}</option>}
      {commonFamily !== null && !fonts.includes(String(commonFamily)) && <option value={String(commonFamily)}>{String(commonFamily)}</option>}
      {[...new Set(fonts)].map(font => <option key={font} value={font}>{font}</option>)}
    </select>}
    {size.length > 0 && <input type="number" min="1" step="any" className="editor-quick-format-size" aria-label={t('multiSelection.fontSize')} title={t('multiSelection.fontSize')}
      placeholder={commonSize === null ? '–' : undefined} value={sizeDraft} onChange={event => setSizeDraft(event.target.value)}
      onBlur={() => {
        if (cancelled.current) { cancelled.current = false; setSizeDraft(sizeValue); return; }
        const next = Number(sizeDraft);
        if (sizeDraft.trim() && sizeDraft !== sizeValue && Number.isFinite(next) && next > 0) property('fontSize', next);
        setSizeDraft(sizeValue);
      }}
      onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { cancelled.current = true; event.currentTarget.blur(); } }} />}
    {(bold || italic) && <span className="editor-quick-format-divider" aria-hidden="true" />}
    {bold && <button type="button" aria-label={t('multiSelection.value_bold')} title={t('multiSelection.value_bold')} aria-pressed={bold.pressed}
      onClick={() => property('fontWeight', bold.next)}><b>B</b></button>}
    {italic && <button type="button" aria-label={t('multiSelection.value_italic')} title={t('multiSelection.value_italic')} aria-pressed={italic.pressed}
      onClick={() => property('fontStyle', italic.next)}><i>I</i></button>}
    {color.length > 0 && <label className="editor-quick-format-color" title={t('multiSelection.color')}>
      <span aria-hidden="true" style={{ background: commonColor === null ? 'conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)' : hex(commonColor) }} />
      <input ref={colorRef} type="color" aria-label={t('multiSelection.color')} defaultValue={hex(commonColor)} key={String(commonColor)} />
    </label>}
    {align.length > 0 && <>
      <span className="editor-quick-format-divider" aria-hidden="true" />
      {Object.entries(ALIGN_PATHS).map(([choice, d]) => <button type="button" key={choice} aria-label={t(`multiSelection.value_${choice}`)}
        title={t(`multiSelection.value_${choice}`)} aria-pressed={commonAlign === choice} onClick={() => property('textAlign', choice)}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
      </button>)}
    </>}
    <span className="editor-quick-format-divider" aria-hidden="true" />
    {canGroup && <button type="button" aria-label={t('layerGroups.group')} title={t('layerGroups.group')} onClick={onGroup}><FiFolderPlus aria-hidden="true" /></button>}
    <button type="button" aria-label={t('quickFormat.more')} title={t('quickFormat.more')} onClick={onMore}><FiSliders aria-hidden="true" /></button>
  </div>;
}
