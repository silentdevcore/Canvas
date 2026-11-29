import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SimpleElement } from '@/types';
import { commonPropertyValue, supportsProperty, type CommonProperty, type SelectionAction } from '@/utils/multiSelection';

function CommonField({ elements, property, label, choices, onChange }: {
  elements: SimpleElement[]; property: CommonProperty; label: string; choices?: string[];
  onChange: (property: CommonProperty, value: string | number) => void;
}) {
  const { t } = useTranslation('editor');
  const common = commonPropertyValue(elements, property);
  const value = common === null ? '' : String(common);
  const [draft, setDraft] = useState(value); const cancelled = useRef(false);
  useEffect(() => setDraft(value), [value]);
  const numeric = property === 'fontSize' || property === 'borderWidth';
  return <label className="editor-multi-field"><span>{label}</span>
    {choices ? <select aria-label={label} value={value} onChange={event => onChange(property, event.target.value)}>
      {common === null && <option value="" disabled>{t('multiSelection.mixed')}</option>}
      {common !== null && !choices.includes(value) && <option value={value}>{value}</option>}
      {choices.map(choice => <option key={choice} value={choice}>{property === 'fontFamily' ? choice : t(`multiSelection.value_${choice}`)}</option>)}
    </select> : <input aria-label={label} placeholder={common === null ? t('multiSelection.mixed') : undefined} type={numeric ? 'number' : 'text'} step="any"
      value={draft} onChange={event => setDraft(event.target.value)} onBlur={() => {
        if (cancelled.current) { cancelled.current = false; setDraft(value); return; }
        if (draft.trim() && draft !== value) onChange(property, numeric ? Number(draft) : draft.trim());
        setDraft(value);
      }} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { cancelled.current = true; event.currentTarget.blur(); } }} />}
  </label>;
}
export function MultiSelectionInspector({ elements, locked, sharedIds, fonts, language, multilingual, onAction }: {
  elements: SimpleElement[]; locked: ReadonlySet<string>; sharedIds: ReadonlySet<string>; fonts: string[];
  language: string; multilingual: boolean; onAction: (action: SelectionAction) => void;
}) {
  const { t } = useTranslation('editor');
  const [reference, setReference] = useState<'selection' | 'page'>('selection');
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const editable = elements.filter(element => !locked.has(element.id));
  const mixedScope = elements.some(element => sharedIds.has(element.id)) && elements.some(element => !sharedIds.has(element.id));
  const signature = elements.map(element => element.id).sort().join('|')+':'+[...locked].sort().join('|');
  const fields = (properties: CommonProperty[]) => properties.map(property => {
    const eligible = editable.filter(element => supportsProperty(element, property));
    if (!eligible.length) return null;
    const choices: Partial<Record<CommonProperty, string[]>> = { fontFamily: [...new Set(fonts)], fontWeight: ['normal','bold'], fontStyle: ['normal','italic'], textAlign: ['left','center','right','justify'], fitMode: ['contain','cover','fill','none'] };
    return <div key={`${signature}:${property}`}><CommonField property={property} elements={eligible} choices={choices[property]}
      label={t(`multiSelection.${property}`)} onChange={(property, value) => onAction({ type: 'property', property, value })} />
      <small>{t('multiSelection.eligible', { count: eligible.length, total: elements.length })}</small></div>;
  });
  const positionLanguage = multilingual && scope === 'current' ? language : undefined;
  return <div className="editor-inspector-content editor-multi-inspector">
    <h3>{t('multiSelection.title')}</h3>
    <p className="editor-selection-summary" role="status">{t('inspector.selectionCount', { count: elements.length })}</p>
    <p>{t('multiSelection.lockedCount', { count: locked.size })}</p>
    <p className="editor-multi-hint">{t('multiSelection.styleScope')}</p>
    {!editable.length && <p>{t('multiSelection.noEditable')}</p>}
    <div className="editor-multi-fields">{fields(['fontFamily','fontSize','color','fontWeight','fontStyle','textAlign','backgroundColor','borderColor','borderWidth','fitMode'])}</div>
    <section className="editor-multi-layout">
      <h4>{t('multiSelection.layout')}</h4>
      {mixedScope && <p>{t('multiSelection.mixedScope')}</p>}
      <label>{t('multiSelection.reference')}<select aria-label={t('multiSelection.reference')} value={reference} onChange={event => setReference(event.target.value as typeof reference)}>
        <option value="selection">{t('multiSelection.selection')}</option><option value="page">{t('multiSelection.page')}</option>
      </select></label>
      {multilingual && <label>{t('multiSelection.positionScope')}<select aria-label={t('multiSelection.positionScope')} value={scope} onChange={event => setScope(event.target.value as typeof scope)}>
        <option value="current">{t('multiSelection.currentLanguage', { language: language.toUpperCase() })}</option><option value="all">{t('multiSelection.allLanguages')}</option>
      </select></label>}
      <div className="editor-multi-buttons">{(['x','y'] as const).flatMap(axis => (['start','center','end'] as const).map(position =>
        <button type="button" key={`${axis}-${position}`} disabled={!editable.length || mixedScope}
          onClick={() => onAction({ type: 'align', axis, position, reference, language: positionLanguage })}>{t(`multiSelection.align_${axis}_${position}`)}</button>))}</div>
      <div className="editor-multi-buttons">{(['x','y'] as const).map(axis => <button type="button" key={axis} disabled={elements.length < 3 || locked.size > 0 || mixedScope}
        onClick={() => onAction({ type: 'distribute', axis, reference, language: positionLanguage })}>{t(`multiSelection.distribute_${axis}`)}</button>)}</div>
      {locked.size > 0 && <small>{t('multiSelection.unlockToDistribute')}</small>}
    </section>
  </div>;
}
