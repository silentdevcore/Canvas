import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiSliders, FiX } from 'react-icons/fi';
import { useSpreadsheetStore } from '../store';
import type { ConditionalFormat, DataValidation } from '../types';

const CF_OPERATORS = ['greaterThan', 'lessThan', 'equalTo', 'between', 'contains'];
const DV_OPERATORS = ['between', 'greaterThan', 'lessThan', 'equalTo'];
const DV_TYPES = ['list', 'wholeNumber', 'decimal', 'textLength'];

/** Side panel: conditional formatting and input limits in plain words, for the current selection. */
const RulesPanel: React.FC<{ range: string; onClose: () => void }> = ({ range, onClose }) => {
  const { t } = useTranslation('spreadsheet');
  const id = useId();
  const sheet = useSpreadsheetStore(s => s.sheets[s.active]);
  const addConditionalFormat = useSpreadsheetStore(s => s.addConditionalFormat);
  const removeConditionalFormat = useSpreadsheetStore(s => s.removeConditionalFormat);
  const addDataValidation = useSpreadsheetStore(s => s.addDataValidation);
  const removeDataValidation = useSpreadsheetStore(s => s.removeDataValidation);
  const [cf, setCf] = useState({ type: 'cellIs', operator: 'greaterThan', value: '', value2: '', color: '#fde68a' });
  const [dv, setDv] = useState({ type: 'list', operator: 'between', value1: '', value2: '', listSource: '' });

  const describeFormat = (rule: ConditionalFormat) => rule.type === 'colorScale'
    ? t('workspace.rulesPanel.colorScaleText')
    : [t(`editor.operators.${rule.operator ?? 'equalTo'}`, { defaultValue: rule.operator ?? '' }), rule.value,
      rule.operator === 'between' && rule.value2 ? `${t('workspace.rulesPanel.and')} ${rule.value2}` : ''].filter(Boolean).join(' ');

  const describeValidation = (rule: DataValidation) => rule.type === 'list'
    ? t('workspace.rulesPanel.listText', { values: rule.listSource ?? '' })
    : [t(`editor.validationTypes.${rule.type}`, { defaultValue: rule.type }), t(`editor.operators.${rule.operator ?? 'between'}`, { defaultValue: rule.operator ?? '' }),
      rule.value1, rule.operator === 'between' && rule.value2 ? `${t('workspace.rulesPanel.and')} ${rule.value2}` : ''].filter(Boolean).join(' ');

  const formats = sheet?.conditionalFormats ?? [];
  const validations = sheet?.dataValidations ?? [];

  return (
    <aside className="sx-side" aria-labelledby={`${id}-title`}>
      <header>
        <h2 id={`${id}-title`}><FiSliders aria-hidden="true" />{t('workspace.rulesPanel.title', { range })}</h2>
        <button type="button" className="sx-icon" onClick={onClose} aria-label={t('workspace.rulesPanel.close')}><FiX aria-hidden="true" /></button>
      </header>

      <section aria-label={t('workspace.rulesPanel.existing')}>
        <p className="sx-pop-title">{t('workspace.rulesPanel.existing')}</p>
        {formats.length === 0 && validations.length === 0 && <p className="sx-muted">{t('workspace.rulesPanel.none')}</p>}
        <ul className="sx-rules">
          {formats.map((rule, index) => (
            <li key={`f${index}`}>
              <span className="sx-swatch" style={{ background: rule.type === 'colorScale' ? 'linear-gradient(90deg,#fecaca,#bbf7d0)' : rule.color ?? '#fde68a' }} aria-hidden="true" />
              <span><strong>{describeFormat(rule)}</strong><small>{rule.range}{rule.type !== 'colorScale' ? ` · ${t('workspace.rulesPanel.fillText')}` : ''}</small></span>
              <button type="button" className="sx-icon" onClick={() => removeConditionalFormat(index)} aria-label={`${t('workspace.rulesPanel.remove')}: ${describeFormat(rule)}`}><FiX aria-hidden="true" /></button>
            </li>
          ))}
          {validations.map((rule, index) => (
            <li key={`v${index}`}>
              <span className="sx-swatch is-validation" aria-hidden="true" />
              <span><strong>{describeValidation(rule)}</strong><small>{rule.range}</small></span>
              <button type="button" className="sx-icon" onClick={() => removeDataValidation(index)} aria-label={`${t('workspace.rulesPanel.remove')}: ${describeValidation(rule)}`}><FiX aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="sx-form" aria-label={t('workspace.rulesPanel.newFormat')}>
        <p className="sx-pop-title">{t('workspace.rulesPanel.newFormat')}</p>
        <label>{t('workspace.rulesPanel.kind')}
          <select value={cf.type} onChange={e => setCf({ ...cf, type: e.target.value })}>
            <option value="cellIs">{t('editor.cellIs')}</option>
            <option value="colorScale">{t('workspace.rulesPanel.colorScale')}</option>
          </select>
        </label>
        {cf.type === 'cellIs' && (
          <>
            <label>{t('workspace.rulesPanel.cellIs')}
              <select value={cf.operator} onChange={e => setCf({ ...cf, operator: e.target.value })}>
                {CF_OPERATORS.map(operator => <option key={operator} value={operator}>{t(`editor.operators.${operator}`)}</option>)}
              </select>
            </label>
            <label>{t('workspace.rulesPanel.value')}<input value={cf.value} onChange={e => setCf({ ...cf, value: e.target.value })} /></label>
            {cf.operator === 'between' && <label>{t('workspace.rulesPanel.and')}<input value={cf.value2} onChange={e => setCf({ ...cf, value2: e.target.value })} /></label>}
            <label className="sx-color-field">{t('workspace.rulesPanel.fill')}<input type="color" value={cf.color} onChange={e => setCf({ ...cf, color: e.target.value })} /></label>
          </>
        )}
        <button type="button" className="sx-btn is-primary" onClick={() => addConditionalFormat({
          range, type: cf.type,
          operator: cf.type === 'cellIs' ? cf.operator : undefined,
          value: cf.type === 'cellIs' ? (cf.value || undefined) : undefined,
          value2: cf.type === 'cellIs' && cf.operator === 'between' ? (cf.value2 || undefined) : undefined,
          color: cf.type === 'cellIs' ? cf.color : undefined,
        })}>{t('workspace.rulesPanel.add', { range })}</button>
      </section>

      <section className="sx-form" aria-label={t('workspace.rulesPanel.validation')}>
        <p className="sx-pop-title">{t('workspace.rulesPanel.validation')}</p>
        <label>{t('workspace.rulesPanel.allowed')}
          <select value={dv.type} onChange={e => setDv({ ...dv, type: e.target.value })}>
            {DV_TYPES.map(type => <option key={type} value={type}>{t(`editor.validationTypes.${type}`)}</option>)}
          </select>
        </label>
        {dv.type === 'list'
          ? <label>{t('workspace.rulesPanel.listValues')}<input value={dv.listSource} placeholder="North, South, West" onChange={e => setDv({ ...dv, listSource: e.target.value })} /></label>
          : (
            <>
              <label>{t('workspace.rulesPanel.cellIs')}
                <select value={dv.operator} onChange={e => setDv({ ...dv, operator: e.target.value })}>
                  {DV_OPERATORS.map(operator => <option key={operator} value={operator}>{t(`editor.operators.${operator}`)}</option>)}
                </select>
              </label>
              <label>{t('workspace.rulesPanel.value')}<input value={dv.value1} onChange={e => setDv({ ...dv, value1: e.target.value })} /></label>
              {dv.operator === 'between' && <label>{t('workspace.rulesPanel.and')}<input value={dv.value2} onChange={e => setDv({ ...dv, value2: e.target.value })} /></label>}
            </>
          )}
        <button type="button" className="sx-btn" onClick={() => addDataValidation({
          range, type: dv.type,
          listSource: dv.type === 'list' ? (dv.listSource || undefined) : undefined,
          operator: dv.type !== 'list' ? dv.operator : undefined,
          value1: dv.type !== 'list' ? (dv.value1 || undefined) : undefined,
          value2: dv.type !== 'list' && dv.operator === 'between' ? (dv.value2 || undefined) : undefined,
        })}>{t('workspace.rulesPanel.add', { range })}</button>
      </section>
    </aside>
  );
};

export default RulesPanel;
