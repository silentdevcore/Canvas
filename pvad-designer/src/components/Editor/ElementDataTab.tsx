import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiPlus, FiRotateCcw } from 'react-icons/fi';
import type { DataOverride, DataSource, SimpleElement } from '@/types';
import { activeSample, bindingRoot, entryFields, formatOf, placeholderFormat, placeholderPaths, substitute, suggestedFormat, withFormatFor, withPlaceholderFormat } from '@/utils/dataBinding';
import { InspectorSectionBlock } from './InspectorDataLanguage';

type ValueMode = 'fixed' | 'placeholder' | 'expression';
type OverrideKey = keyof DataOverride;

const FORMATS = ['', 'date', 'date:dd.MM.yyyy', 'number:0', 'number:2', 'currency:EUR', 'currency:USD', 'upper', 'lower'] as const;
const LEGACY_BINDING_TYPES = new Set(['date']);

/**
 * Data tab of an element: one value source (fixed text, placeholders or expression) with format, fallback and a
 * preview per language; repetition (tables: rows from a list); condition. "Only XX" writes a per-language override.
 */
export function ElementDataTab({ element, languages, standardLanguage, previewLanguage, dataSource, docValues, knownPaths, onChange }: {
  element: SimpleElement;
  languages: string[];
  standardLanguage?: string;
  previewLanguage?: string;
  dataSource?: DataSource;
  docValues: (language?: string) => Record<string, unknown>;
  knownPaths: string[];
  onChange: (patch: Partial<SimpleElement>) => void;
}) {
  const { t } = useTranslation('editor');
  const listId = useId();
  const multilingual = languages.length > 1 && Boolean(previewLanguage);
  const [scope, setScope] = useState<'all' | 'language'>('all');
  const language = multilingual && scope === 'language' ? previewLanguage! : undefined;
  const override = language ? element.dataOverrides?.[language] : undefined;
  const read = <K extends OverrideKey>(key: K) => (override?.[key] !== undefined ? override[key] : element[key]) as SimpleElement[K];
  const write = (patch: Partial<DataOverride>) => {
    if (!language) { onChange(patch as Partial<SimpleElement>); return; }
    const next: DataOverride = { ...(element.dataOverrides?.[language] ?? {}), ...patch };
    (Object.keys(next) as OverrideKey[]).forEach(key => { if (next[key] === undefined) delete next[key]; });
    const all = { ...(element.dataOverrides ?? {}) };
    if (Object.keys(next).length) all[language] = next; else delete all[language];
    onChange({ dataOverrides: Object.keys(all).length ? all : undefined });
  };

  const content = read('content') ?? '';
  const expression = read('expression') ?? '';
  const isText = element.type === 'text';
  const [mode, setMode] = useState<ValueMode>(() => expression ? 'expression' : placeholderPaths(content).length ? 'placeholder' : 'fixed');
  const [draft, setDraft] = useState('');
  const insert = () => {
    const path = draft.trim().replace(/^{{\s*|\s*}}$/g, '');
    if (!path) return;
    const format = suggestedFormat(dataSource?.fields.find(field => field.path.toLowerCase() === path.toLowerCase())?.type);
    write({ content: `${content}${content && !content.endsWith(' ') ? ' ' : ''}{{${path}${format ? ` | ${format}` : ''}}}` });
    setDraft('');
  };
  const format = placeholderFormat(content);
  const paths = placeholderPaths(content);
  const formatOptions = (current: string | undefined) => [
    ...(current !== undefined && !(FORMATS as readonly string[]).includes(current) ? [<option key="custom" value={current}>{current}</option>] : []),
    ...FORMATS.map(value => <option key={value} value={value}>{t(`dataTab.formats.${value.replace(/[:.]/g, '_') || 'none'}`)}</option>),
  ];

  const sample = activeSample(dataSource);
  const previewLanguages = languages.length ? languages : [standardLanguage ?? 'en'];
  const preview = previewLanguages.map(code => {
    const own = element.dataOverrides?.[code]?.content ?? element.content;
    const result = substitute(own, bindingRoot(sample, docValues(code)), code, standardLanguage);
    return { code, text: result.text, missing: result.missing.length > 0, fallback: result.untranslated.length > 0 };
  });

  const lists = (dataSource?.fields ?? []).filter(field => field.type === 'list').map(field => field.path.replace(/\[\]$/, ''));
  const repeat = element.repeat;
  const isTable = element.type === 'table';
  const headerRows = element.headerRow ? 1 : 0;
  const cells = read('cellData') ?? element.cellData ?? [];
  const templateRow = cells[headerRows];
  const entryPaths = repeat?.dataPath ? entryFields(dataSource?.fields ?? [], repeat.dataPath).map(field => field.path) : [];
  const legacyBinding = element.binding?.trim() && !LEGACY_BINDING_TYPES.has(element.type) && !element.type.startsWith('e-invoice');
  const overrides = Object.entries(element.dataOverrides ?? {}).filter(([, value]) => Object.keys(value).length > 0);

  return (
    <div className="editor-inspector-tabpanel" role="tabpanel" aria-label={t('inspectorHeader.tabs.data')}>
      <datalist id={listId}>{knownPaths.map(path => <option key={path} value={path} />)}</datalist>
      <datalist id={`${listId}-entries`}>{entryPaths.map(path => <option key={path} value={path} />)}</datalist>
      {multilingual && (
        <InspectorSectionBlock title={t('dataTab.appliesTo')}>
          <div className="editor-inspector-segment" role="radiogroup" aria-label={t('dataTab.appliesTo')}>
            <button type="button" role="radio" aria-checked={scope === 'all'} className={scope === 'all' ? 'is-active' : ''} onClick={() => setScope('all')}>{t('dataTab.allLanguages')}</button>
            <button type="button" role="radio" aria-checked={scope === 'language'} className={scope === 'language' ? 'is-active' : ''} onClick={() => setScope('language')}>
              {t('dataTab.onlyLanguage', { language: previewLanguage!.toUpperCase() })}
            </button>
          </div>
          <p className="editor-inspector-hint">{t('dataTab.appliesToHint')}</p>
        </InspectorSectionBlock>
      )}

      {legacyBinding && (
        <div className="editor-data-legacy" role="status">
          <p>{t('dataTab.legacyBinding', { path: element.binding })}</p>
          <button type="button" className="editor-inspector-link" onClick={() => onChange({ binding: undefined, content: `${element.content ?? ''}{{${element.binding!.trim()}}}` })}>
            {t('dataTab.convertBinding')}
          </button>
        </div>
      )}

      {isText ? (
        <InspectorSectionBlock title={t('dataTab.value')}>
          <div className="editor-inspector-segment" role="radiogroup" aria-label={t('dataTab.value')}>
            {(['fixed', 'placeholder', 'expression'] as const).map(value => (
              <button key={value} type="button" role="radio" aria-checked={mode === value} className={mode === value ? 'is-active' : ''}
                onClick={() => { setMode(value); if (value !== 'expression' && expression) write({ expression: language ? '' : undefined }); }}>
                {t(`dataTab.modes.${value}`)}
              </button>
            ))}
          </div>
          {mode === 'expression' ? (
            <label className="editor-inspector-field">
              <span>{t('dataTab.expression')}</span>
              <textarea rows={2} spellCheck={false} value={expression} placeholder='$iif(invoice.total > 1000, "VIP", "")'
                onChange={event => write({ expression: event.target.value || (language ? '' : undefined) })} />
            </label>
          ) : (
            <label className="editor-inspector-field">
              <span>{t('dataTab.text')}</span>
              <textarea rows={2} value={content} onChange={event => write({ content: event.target.value })} />
            </label>
          )}
          {mode === 'placeholder' && (
            <>
              <div className="editor-data-insert">
                <input list={listId} value={draft} placeholder={t('inspectorData.insertPlaceholder')} aria-label={t('inspectorData.insertPlaceholder')}
                  onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); insert(); } }} />
                <button type="button" onClick={insert} disabled={!draft.trim()} aria-label={t('inspectorData.insert')} title={t('inspectorData.insert')}><FiPlus aria-hidden="true" /></button>
              </div>
              {paths.length > 1 && (
                <div className="editor-data-formats" role="group" aria-label={t('dataTab.formatPerPlaceholder')}>
                  <span className="editor-inspector-field-label">{t('dataTab.formatPerPlaceholder')}</span>
                  {paths.map(path => (
                    <label key={path} className="editor-data-format-row">
                      <code>{path}</code>
                      <select value={formatOf(content, path) ?? ''} aria-label={t('dataTab.formatOf', { path })}
                        onChange={event => write({ content: withFormatFor(content, path, event.target.value) })}>
                        {formatOptions(formatOf(content, path))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              <div className="editor-form-pair">
                {paths.length <= 1 && (
                  <label className="editor-inspector-field">
                    <span>{t('dataTab.format')}</span>
                    <select value={format ?? 'mixed'} disabled={paths.length === 0}
                      onChange={event => write({ content: withPlaceholderFormat(content, event.target.value) })}>
                      {format === undefined && <option value="mixed">{t('dataTab.formats.mixed')}</option>}
                      {formatOptions(format)}
                    </select>
                  </label>
                )}
                <label className="editor-inspector-field">
                  <span>{t('dataTab.fallback')}</span>
                  <input value={read('fallbackText') ?? ''} placeholder="–" onChange={event => write({ fallbackText: event.target.value || undefined })} />
                </label>
              </div>
            </>
          )}
          {mode !== 'expression' && placeholderPaths(content).length > 0 && (
            <ul className="editor-data-preview" aria-label={t('dataTab.preview')}>
              {preview.map(item => (
                <li key={item.code} className={item.missing ? 'is-missing' : ''}>
                  <span className="editor-language-code">{item.code.toUpperCase()}</span>
                  <span>{sample === undefined ? t('dataTab.noSample') : item.text}</span>
                  {item.missing && <small>{t('dataTab.missingValue')}</small>}
                  {!item.missing && item.fallback && <small>{t('dataTab.standardLanguageUsed')}</small>}
                </li>
              ))}
            </ul>
          )}
          {mode === 'expression' && <p className="editor-inspector-hint">{t('dataTab.expressionHint')}</p>}
        </InspectorSectionBlock>
      ) : !isTable && (
        <InspectorSectionBlock title={t('inspectorData.placeholders')}>
          {placeholderPaths(content).length > 0
            ? <div className="editor-data-chips">{placeholderPaths(content).map(path => <code key={path} className="editor-data-chip">{path}</code>)}</div>
            : <p className="editor-inspector-hint">{t('dataTab.otherTypesHint')}</p>}
        </InspectorSectionBlock>
      )}

      <InspectorSectionBlock title={isTable ? t('dataTab.rowsFromList') : t('inspectorData.repeat')}>
        <label className="editor-inspector-check">
          <input type="checkbox" checked={Boolean(repeat)} onChange={event => onChange({ repeat: event.target.checked
            ? { dataPath: repeat?.dataPath ?? lists[0] ?? '', templateId: element.id, ...(isTable ? { rowTemplateMode: true } : {}) } : undefined })} />
          <span>{isTable ? t('dataTab.tableRepeat') : t('inspectorData.repeatEach')}</span>
        </label>
        {repeat && (
          <label className="editor-inspector-field">
            <span>{t('inspectorData.repeatList')}</span>
            <input list={`${listId}-lists`} value={repeat.dataPath} placeholder="items" spellCheck={false}
              onChange={event => onChange({ repeat: { ...repeat, dataPath: event.target.value } })} />
            <datalist id={`${listId}-lists`}>{lists.map(path => <option key={path} value={path} />)}</datalist>
          </label>
        )}
        {repeat && isTable && (templateRow ? (
          <div className="editor-data-columns" role="group" aria-label={t('dataTab.columns')}>
            <span className="editor-inspector-field-label">{t('dataTab.columns')}</span>
            {templateRow.map((cell, column) => (
              <label key={column} className="editor-data-column">
                <small>{t('dataTab.column', { number: column + 1 })}</small>
                <input list={`${listId}-entries`} value={cell} spellCheck={false} placeholder="{{qty}}"
                  onChange={event => {
                    const rows = cells.map(row => [...row]);
                    const value = event.target.value;
                    rows[headerRows][column] = /^[A-Za-z_][\w.]*$/.test(value) && entryPaths.includes(value) ? `{{${value}}}` : value;
                    write({ cellData: rows });
                  }} />
              </label>
            ))}
            <p className="editor-inspector-hint">{t('dataTab.columnsHint')}</p>
          </div>
        ) : <p className="editor-inspector-hint">{t('dataTab.needTemplateRow')}</p>)}
        {repeat && !isTable && entryPaths.length > 0 && <p className="editor-inspector-hint">{t('dataTab.entryFields', { fields: entryPaths.join(', ') })}</p>}
      </InspectorSectionBlock>

      <InspectorSectionBlock title={t('inspectorData.condition')}>
        <label className="editor-inspector-field">
          <span>{t('inspectorData.showWhen')}</span>
          <textarea rows={2} value={read('visibleExpression') ?? ''} placeholder="invoice.total > 0" spellCheck={false}
            onChange={event => write({ visibleExpression: event.target.value || (language ? '' : undefined) })} />
        </label>
        <p className="editor-inspector-hint">{t('inspectorData.conditionHint')}</p>
      </InspectorSectionBlock>

      {multilingual && (
        <InspectorSectionBlock title={t('dataTab.perLanguage')}>
          {overrides.length === 0 ? <p className="editor-inspector-hint">{t('dataTab.noPerLanguage')}</p> : (
            <ul className="editor-language-list">
              {overrides.map(([code, value]) => (
                <li key={code}>
                  <span className="editor-language-code">{code.toUpperCase()}</span>
                  <span>{(Object.keys(value) as OverrideKey[]).map(key => t(`dataTab.fields.${key}`)).join(', ')}</span>
                  <button type="button" className="editor-inspector-link" onClick={() => {
                    const all = { ...(element.dataOverrides ?? {}) };
                    delete all[code];
                    onChange({ dataOverrides: Object.keys(all).length ? all : undefined });
                  }}><FiRotateCcw aria-hidden="true" />{t('inspectorLanguages.reset')}</button>
                </li>
              ))}
            </ul>
          )}
        </InspectorSectionBlock>
      )}
    </div>
  );
}
