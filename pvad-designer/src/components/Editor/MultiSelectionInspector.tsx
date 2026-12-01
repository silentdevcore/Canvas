import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { SimpleElement } from '@/types';
import { commonPropertyValue, supportsProperty, type CommonProperty, type SelectionAction } from '@/utils/multiSelection';

type Change = (property: CommonProperty, value: string | number) => void;
const COLOR_PROPERTIES: CommonProperty[] = ['color', 'backgroundColor', 'borderColor'];

function CommonField({ elements, property, label, choices, onChange }: {
  elements: SimpleElement[]; property: CommonProperty; label: string; choices?: string[]; onChange: Change;
}) {
  const { t } = useTranslation('editor');
  const common = commonPropertyValue(elements, property);
  const value = common === null ? '' : String(common);
  const [draft, setDraft] = useState(value); const cancelled = useRef(false);
  useEffect(() => setDraft(value), [value]);
  const numeric = property === 'fontSize' || property === 'borderWidth';
  const swatch = COLOR_PROPERTIES.includes(property) && common !== null
    ? <span className="editor-multi-swatch" aria-hidden="true" style={{ background: value }} /> : null;
  return <label className="editor-multi-field"><span>{label}</span>
    {choices ? <select aria-label={label} value={value} onChange={event => onChange(property, event.target.value)}>
      {common === null && <option value="" disabled>{t('multiSelection.mixed')}</option>}
      {common !== null && !choices.includes(value) && <option value={value}>{value}</option>}
      {choices.map(choice => <option key={choice} value={choice}>{property === 'fontFamily' ? choice : t(`multiSelection.value_${choice}`)}</option>)}
    </select> : <span className="editor-multi-input">{swatch}<input aria-label={label} placeholder={common === null ? t('multiSelection.mixed') : undefined} type={numeric ? 'number' : 'text'} step="any"
      value={draft} onChange={event => setDraft(event.target.value)} onBlur={() => {
        if (cancelled.current) { cancelled.current = false; setDraft(value); return; }
        if (draft.trim() && draft !== value) onChange(property, numeric ? Number(draft) : draft.trim());
        setDraft(value);
      }} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { cancelled.current = true; event.currentTarget.blur(); } }} /></span>}
  </label>;
}

/** Bold/italic as toggle buttons; "mixed" when the selection disagrees. */
function ToggleField({ elements, property, on, glyph, label, onChange }: {
  elements: SimpleElement[]; property: 'fontWeight' | 'fontStyle'; on: string; glyph: ReactNode; label: string; onChange: Change;
}) {
  const common = commonPropertyValue(elements, property);
  const pressed = common === null ? 'mixed' : common === on;
  return <button type="button" className="editor-multi-toggle" aria-label={label} title={label} aria-pressed={pressed}
    onClick={() => onChange(property, common === on ? 'normal' : on)}>{glyph}</button>;
}

/** Text alignment as one button group; no button is pressed while values are mixed. */
function AlignField({ elements, label, onChange }: { elements: SimpleElement[]; label: string; onChange: Change }) {
  const { t } = useTranslation('editor');
  const common = commonPropertyValue(elements, 'textAlign');
  const lines: Record<string, string> = { left: 'M4 6h16M4 12h10M4 18h13', center: 'M4 6h16M7 12h10M5 18h14', right: 'M4 6h16M10 12h10M7 18h13', justify: 'M4 6h16M4 12h16M4 18h16' };
  return <div className="editor-multi-segment" role="group" aria-label={label} title={common === null ? t('multiSelection.mixed') : label}>
    {Object.entries(lines).map(([choice, d]) => <button type="button" key={choice} aria-label={t(`multiSelection.value_${choice}`)} title={t(`multiSelection.value_${choice}`)}
      aria-pressed={common === choice} onClick={() => onChange('textAlign', choice)}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
    </button>)}
  </div>;
}

/** Object alignment glyphs: a guide line plus two bars. */
const ALIGN_ICONS: Record<string, ReactNode> = {
  x_start: <><path d="M4 3v18" /><rect x="8" y="6" width="12" height="4" rx="1" /><rect x="8" y="14" width="7" height="4" rx="1" /></>,
  x_center: <><path d="M12 3v18" /><rect x="5" y="6" width="14" height="4" rx="1" /><rect x="8" y="14" width="8" height="4" rx="1" /></>,
  x_end: <><path d="M20 3v18" /><rect x="4" y="6" width="12" height="4" rx="1" /><rect x="9" y="14" width="7" height="4" rx="1" /></>,
  y_start: <><path d="M3 4h18" /><rect x="6" y="8" width="4" height="12" rx="1" /><rect x="14" y="8" width="4" height="7" rx="1" /></>,
  y_center: <><path d="M3 12h18" /><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="8" width="4" height="8" rx="1" /></>,
  y_end: <><path d="M3 20h18" /><rect x="6" y="4" width="4" height="12" rx="1" /><rect x="14" y="9" width="4" height="7" rx="1" /></>,
  distribute_x: <><path d="M4 3v18M20 3v18" /><rect x="9" y="8" width="6" height="8" rx="1" /></>,
  distribute_y: <><path d="M3 4h18M3 20h18" /><rect x="8" y="9" width="8" height="6" rx="1" /></>,
};
const icon = (name: string) => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{ALIGN_ICONS[name]}</svg>;

export function MultiSelectionInspector({ elements, locked, sharedIds, fonts, language, multilingual, onAction }: {
  elements: SimpleElement[]; locked: ReadonlySet<string>; sharedIds: ReadonlySet<string>; fonts: string[];
  language: string; multilingual: boolean; onAction: (action: SelectionAction) => void;
}) {
  const { t } = useTranslation('editor');
  const [reference, setReference] = useState<'selection' | 'page'>('selection');
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const editable = elements.filter(element => !locked.has(element.id));
  const lockedCount = elements.filter(element => locked.has(element.id)).length;
  const mixedScope = elements.some(element => sharedIds.has(element.id)) && elements.some(element => !sharedIds.has(element.id));
  const signature = elements.map(element => element.id).sort().join('|')+':'+[...locked].sort().join('|');
  const change: Change = (property, value) => onAction({ type: 'property', property, value });
  const eligibleFor = (property: CommonProperty) => editable.filter(element => supportsProperty(element, property));
  // Locked elements are explained once above; a note is only needed when a property
  // cannot reach every editable element (e.g. font size for an image in the selection).
  const scopeNote = (eligible: SimpleElement[]) => eligible.length < editable.length
    ? <small>{t('multiSelection.eligible', { count: eligible.length, total: elements.length })}</small> : null;
  const choices: Partial<Record<CommonProperty, string[]>> = { fontFamily: [...new Set(fonts)], fitMode: ['contain','cover','fill','none'] };
  const field = (property: CommonProperty, wide = false) => {
    const eligible = eligibleFor(property);
    if (!eligible.length) return null;
    return <div key={`${signature}:${property}`} className={wide ? 'is-wide' : undefined}>
      <CommonField property={property} elements={eligible} choices={choices[property]} label={t(`multiSelection.${property}`)} onChange={change} />
      {scopeNote(eligible)}
    </div>;
  };
  const weight = eligibleFor('fontWeight'), style = eligibleFor('fontStyle'), align = eligibleFor('textAlign');
  const textStyle = (weight.length || style.length || align.length) ? <div key={`${signature}:style`} className="is-wide editor-multi-style">
    <div className="editor-multi-field"><span>{t('multiSelection.textStyle')}</span>
      <div className="editor-multi-style-row">
        {(weight.length > 0 || style.length > 0) && <div className="editor-multi-segment" role="group" aria-label={t('multiSelection.textStyle')}>
          {weight.length > 0 && <ToggleField elements={weight} property="fontWeight" on="bold" label={t('multiSelection.value_bold')} glyph={<b>B</b>} onChange={change} />}
          {style.length > 0 && <ToggleField elements={style} property="fontStyle" on="italic" label={t('multiSelection.value_italic')} glyph={<i>I</i>} onChange={change} />}
        </div>}
        {align.length > 0 && <AlignField elements={align} label={t('multiSelection.textAlign')} onChange={change} />}
      </div>
    </div>
    {scopeNote(weight.length ? weight : style.length ? style : align)}
  </div> : null;
  const positionLanguage = multilingual && scope === 'current' ? language : undefined;
  return <div className="editor-inspector-content editor-multi-inspector">
    <div className="editor-multi-summary">
      <p className="editor-selection-summary" role="status">{t('inspector.selectionCount', { count: elements.length })}</p>
      <p className="editor-multi-hint">{t('multiSelection.styleScope')}{lockedCount > 0 && <> {t('multiSelection.lockedUnchanged', { count: lockedCount })}</>}</p>
    </div>
    {!editable.length && <p>{t('multiSelection.noEditable')}</p>}
    {editable.length > 0 && <section className="editor-multi-section">
      <h4>{t('multiSelection.title')}</h4>
      <div className="editor-multi-fields">
        {field('fontFamily', true)}
        {field('fontSize')}
        {field('color')}
        {textStyle}
        {field('backgroundColor')}
        {field('borderColor')}
        {field('borderWidth')}
        {field('fitMode')}
      </div>
    </section>}
    <section className="editor-multi-section editor-multi-layout">
      <h4>{t('multiSelection.layout')}</h4>
      {mixedScope && <p className="editor-multi-hint">{t('multiSelection.mixedScope')}</p>}
      <div className="editor-multi-fields">
        <label className="editor-multi-field">{t('multiSelection.reference')}<select aria-label={t('multiSelection.reference')} value={reference} onChange={event => setReference(event.target.value as typeof reference)}>
          <option value="selection">{t('multiSelection.selection')}</option><option value="page">{t('multiSelection.page')}</option>
        </select></label>
        {multilingual && <label className="editor-multi-field">{t('multiSelection.positionScope')}<select aria-label={t('multiSelection.positionScope')} value={scope} onChange={event => setScope(event.target.value as typeof scope)}>
          <option value="current">{t('multiSelection.currentLanguage', { language: language.toUpperCase() })}</option><option value="all">{t('multiSelection.allLanguages')}</option>
        </select></label>}
      </div>
      <div className="editor-multi-buttons" role="toolbar" aria-label={t('multiSelection.layout')}>
        {(['x','y'] as const).flatMap(axis => (['start','center','end'] as const).map(position => {
          const label = t(`multiSelection.align_${axis}_${position}`);
          return <button type="button" key={`${axis}-${position}`} aria-label={label} title={label} disabled={!editable.length || mixedScope}
            onClick={() => onAction({ type: 'align', axis, position, reference, language: positionLanguage })}>{icon(`${axis}_${position}`)}</button>;
        }))}
        <span className="editor-multi-buttons-divider" aria-hidden="true" />
        {(['x','y'] as const).map(axis => {
          const label = t(`multiSelection.distribute_${axis}`);
          return <button type="button" key={axis} aria-label={label} title={label} disabled={elements.length < 3 || locked.size > 0 || mixedScope}
            onClick={() => onAction({ type: 'distribute', axis, reference, language: positionLanguage })}>{icon(`distribute_${axis}`)}</button>;
        })}
      </div>
      {locked.size > 0 && <small className="editor-multi-hint">{t('multiSelection.unlockToDistribute')}</small>}
    </section>
  </div>;
}
