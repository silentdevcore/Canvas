import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiDownload, FiEdit2, FiPlus, FiTrash2, FiUpload } from 'react-icons/fi';
import type { DataField, DataFieldType, DataSource, Page, PageSettings, SimpleElement } from '@/types';
import { activeSample, deriveFields, documentValues, examplesFromJsonSchema, fieldsFromJsonSchema, jsonSchemaOf, removeDataField, sampleFromFields, validateData } from '@/utils/dataBinding';
import { documentDataFields } from '@/utils/documentData';
import { InspectorSectionBlock } from './InspectorDataLanguage';

export const DATA_FIELD_MIME = 'application/x-pvad-data-field';

const EMPTY: DataSource = { fields: [], samples: [], activeSample: 0 };
const SCALAR_TYPES: DataFieldType[] = ['text', 'number', 'date', 'boolean'];
const FIELD_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ISSUE_KEYS = { missing: 'dataPanel.issueMissing', type: 'dataPanel.issueType', untranslated: 'dataPanel.issueUntranslated', list: 'dataPanel.issueList' } as const;

function parse(text: string): { value?: unknown; error?: string } {
  try { return { value: JSON.parse(text) }; } catch (error) { return { error: error instanceof Error ? error.message : String(error) }; }
}

/**
 * Sidebar "Data": the document's sample data, the field catalogue (type, use, translations, missing fields)
 * and a check per language. Fields can be dragged onto the page or onto an element.
 */
export function DataSourcePanel({ settings, pages, sharedElements, languages, onChange, onRename, onSelect, typeLabel }: {
  settings: PageSettings;
  pages: Page[];
  sharedElements: SimpleElement[];
  /** Document languages to check, the standard language first. */
  languages: string[];
  onChange: (source: DataSource) => void;
  /** Renames a field's last name everywhere (schema, samples, placeholders, expressions). */
  onRename: (path: string, name: string) => void;
  onSelect: (element: SimpleElement, page: number | null) => void;
  typeLabel: (type: string) => string;
}) {
  const { t } = useTranslation('editor');
  const source = settings.dataSource ?? EMPTY;
  const [editor, setEditor] = useState<{ index: number | null; text: string; name: string } | null>(source.samples.length ? null : { index: null, text: '', name: '' });
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ path: string; name: string } | null>(null);
  const [schemaMessage, setSchemaMessage] = useState<{ error: boolean; text: string } | null>(null);
  const schemaInput = useRef<HTMLInputElement>(null);
  const error = editor?.text.trim() ? parse(editor.text).error : undefined;

  const uses = useMemo(() => documentDataFields(pages, sharedElements), [pages, sharedElements]);
  const usage = (path: string) => uses.get(path)?.length ?? 0;
  const known = new Set(source.fields.map(field => field.path));
  const repeatedPaths = new Set([...uses.entries()].filter(([, list]) => list.every(use => use.element.repeat)).map(([path]) => path));
  const missing = [...uses.keys()].filter(path => !path.startsWith('doc.') && !path.endsWith('[]') && !known.has(path) && !repeatedPaths.has(path));
  const sample = activeSample(source);
  const issues = useMemo(() => validateData(pages, sharedElements, { ...settings, dataSource: source }, languages),
    [languages, pages, settings, sharedElements, source]);
  const docKeys = Object.keys(documentValues(settings));

  const saveSample = () => {
    if (!editor) return;
    const parsed = parse(editor.text);
    if (parsed.error) return;
    const samples = [...source.samples];
    const name = editor.name.trim() || t('dataPanel.sampleName', { number: samples.length + 1 });
    const index = editor.index ?? samples.length;
    samples[index] = { name, data: parsed.value };
    onChange({ ...source, samples, activeSample: index, fields: deriveFields(parsed.value, source.fields) });
    setEditor(null);
  };
  const removeSample = (index: number) => {
    const samples = source.samples.filter((_, item) => item !== index);
    onChange({ ...source, samples, activeSample: Math.max(0, Math.min(source.activeSample, samples.length - 1)) });
  };
  const setField = (path: string, patch: Partial<DataField>) =>
    onChange({ ...source, fields: source.fields.map(field => field.path === path ? { ...field, ...patch } : field) });
  const addMissing = (path: string) =>
    onChange({ ...source, fields: [...source.fields, { path, type: 'text' as const }].sort((a, b) => a.path.localeCompare(b.path)) });

  const importSchema = async (file: File) => {
    try {
      const schema = JSON.parse(await file.text()) as unknown;
      const imported = fieldsFromJsonSchema(schema);
      const previous = new Map(source.fields.map(field => [field.path, field]));
      const fields = imported.map(field => ({ ...field, translatable: field.translatable ?? previous.get(field.path)?.translatable }));
      const samples = source.samples.length ? source.samples
        : [{ name: t('dataPanel.schemaSample'), data: sampleFromFields(fields, languages, examplesFromJsonSchema(schema)) }];
      onChange({ ...source, fields, samples, activeSample: source.samples.length ? source.activeSample : 0 });
      setEditor(null);
      setSchemaMessage({ error: false, text: t('dataPanel.schemaImported', { count: fields.length }) });
    } catch (problem) {
      setSchemaMessage({ error: true, text: t('dataPanel.schemaInvalid', { message: problem instanceof Error ? problem.message : String(problem) }) });
    }
  };
  const exportSchema = () => {
    const title = source.name || 'data';
    const blob = new Blob([JSON.stringify(jsonSchemaOf(source.fields, title), null, 2)], { type: 'application/schema+json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.replace(/[^\w.-]+/g, '-')}.schema.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const editingName = editing?.name.trim() ?? '';
  const siblings = editing ? source.fields.filter(field => field.path !== editing.path
    && field.path.split('.').slice(0, -1).join('.') === editing.path.split('.').slice(0, -1).join('.')).map(field => field.path.split('.').pop()!.replace(/\[\]$/, '').toLowerCase()) : [];
  const nameProblem = !editing ? undefined : !FIELD_NAME.test(editingName) ? t('dataPanel.fieldNameInvalid')
    : siblings.includes(editingName.toLowerCase()) ? t('dataPanel.fieldNameTaken') : undefined;
  const commitName = (field: DataField) => {
    if (!editing || nameProblem) return;
    if (editingName !== field.path.split('.').pop()!.replace(/\[\]$/, '')) {
      onRename(field.path, editingName);
      setEditing({ path: [...field.path.split('.').slice(0, -1), `${editingName}${field.path.endsWith('[]') ? '[]' : ''}`].join('.'), name: editingName });
    }
  };

  const needle = query.trim().toLowerCase();
  const visible = source.fields.filter(field => !needle || field.path.toLowerCase().includes(needle));
  const translationGaps = (field: DataField) => {
    if (!field.translatable || field.path.includes('[]')) return [];
    const value = field.path.split('.').reduce<unknown>((current, part) => current && typeof current === 'object' ? (current as Record<string, unknown>)[part] : undefined, sample);
    const present = value && typeof value === 'object' ? Object.keys(value).map(key => key.split('-')[0].toLowerCase()) : [];
    return languages.filter(language => !present.includes(language.split('-')[0].toLowerCase()));
  };

  return (
    <div className="editor-inspector-tabpanel editor-data-panel" role="region" aria-label={t('dataPanel.title')}>
      <InspectorSectionBlock title={t('dataPanel.samples')}>
        {source.samples.length > 0 && (
          <div className="editor-data-sample-row">
            <label className="editor-inspector-field">
              <span>{t('dataPanel.activeSample')}</span>
              <select value={source.activeSample} onChange={event => onChange({ ...source, activeSample: Number(event.target.value) })}>
                {source.samples.map((item, index) => <option key={index} value={index}>{item.name}</option>)}
              </select>
            </label>
            <button type="button" className="editor-data-icon" onClick={() => setEditor({ index: source.activeSample, name: source.samples[source.activeSample]?.name ?? '', text: JSON.stringify(sample, null, 2) })}
              aria-label={t('dataPanel.editSample')} title={t('dataPanel.editSample')}>{'{ }'}</button>
            <button type="button" className="editor-data-icon" onClick={() => setEditor({ index: null, name: '', text: '' })}
              aria-label={t('dataPanel.addSample')} title={t('dataPanel.addSample')}><FiPlus aria-hidden="true" /></button>
            <button type="button" className="editor-data-icon" onClick={() => removeSample(source.activeSample)}
              aria-label={t('dataPanel.removeSample')} title={t('dataPanel.removeSample')}><FiTrash2 aria-hidden="true" /></button>
          </div>
        )}
        {editor ? (
          <div className="editor-data-editor">
            <label className="editor-inspector-field">
              <span>{t('dataPanel.sampleNameLabel')}</span>
              <input value={editor.name} placeholder={t('dataPanel.sampleName', { number: (editor.index ?? source.samples.length) + 1 })}
                onChange={event => setEditor({ ...editor, name: event.target.value })} />
            </label>
            <label className="editor-inspector-field">
              <span>{t('dataPanel.sampleJson')}</span>
              <textarea rows={8} spellCheck={false} value={editor.text} placeholder={'{\n  "customer": { "name": "Muster GmbH" }\n}'}
                aria-invalid={Boolean(error)} onChange={event => setEditor({ ...editor, text: event.target.value })} />
            </label>
            {error && <p className="editor-inspector-hint is-error" role="alert">{t('dataPanel.invalidJson', { message: error })}</p>}
            <p className="editor-inspector-hint">{t('dataPanel.translatedHint')}</p>
            <div className="editor-data-editor-actions">
              {source.samples.length > 0 && <button type="button" className="modal-cancel-btn" onClick={() => setEditor(null)}>{t('contentLibrary.cancel')}</button>}
              <button type="button" className="modal-confirm-btn" disabled={!editor.text.trim() || Boolean(error)} onClick={saveSample}>{t('dataPanel.applySample')}</button>
            </div>
          </div>
        ) : null}
      </InspectorSectionBlock>

      <InspectorSectionBlock title={t('dataPanel.fields')} aside={<small>{source.fields.length}</small>}>
        <div className="editor-data-schema-actions">
          <button type="button" className="editor-inspector-link" onClick={() => schemaInput.current?.click()}>
            <FiUpload aria-hidden="true" />{t('dataPanel.importSchema')}
          </button>
          {source.fields.length > 0 && <button type="button" className="editor-inspector-link" onClick={exportSchema}>
            <FiDownload aria-hidden="true" />{t('dataPanel.exportSchema')}
          </button>}
          <input ref={schemaInput} type="file" accept=".json,application/json,application/schema+json" hidden aria-hidden="true" tabIndex={-1}
            data-testid="data-schema-file" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importSchema(file);
            }} />
        </div>
        {schemaMessage && <p className={`editor-inspector-hint${schemaMessage.error ? ' is-error' : ''}`} role={schemaMessage.error ? 'alert' : 'status'}>{schemaMessage.text}</p>}
        {source.fields.length > 0 && <input className="editor-data-search" value={query} placeholder={t('dataPanel.searchFields')}
          aria-label={t('dataPanel.searchFields')} onChange={event => setQuery(event.target.value)} />}
        {source.fields.length === 0 && <p className="editor-inspector-hint">{t('dataPanel.noFields')}</p>}
        <ul className="editor-data-tree" aria-label={t('dataPanel.fields')}>
          {visible.map(field => {
            const depth = field.path.split('.').length - 1;
            const gaps = translationGaps(field);
            const draggable = field.type !== 'object';
            const insertPath = field.type === 'list' ? field.path.replace(/\[\]$/, '') : field.path;
            return (
              <li key={field.path} style={{ paddingInlineStart: depth * 12 }} data-field={field.path}
                draggable={draggable} onDragStart={event => {
                  event.dataTransfer.setData(DATA_FIELD_MIME, insertPath);
                  event.dataTransfer.setData('text/plain', `{{${insertPath}}}`);
                  event.dataTransfer.effectAllowed = 'copy';
                }}>
                <code>{field.path.split('.').pop()}</code>
                <button type="button" className="editor-data-field-edit" aria-expanded={editing?.path === field.path}
                  aria-label={t('dataPanel.editField', { name: field.path })} title={t('dataPanel.editField', { name: field.path })}
                  onClick={() => setEditing(editing?.path === field.path ? null : { path: field.path, name: field.path.split('.').pop()!.replace(/\[\]$/, '') })}>
                  <FiEdit2 aria-hidden="true" />
                </button>
                <span className="editor-data-tags">
                  <span className="editor-data-tag">{t(`dataPanel.types.${field.type}`)}</span>
                  {field.type === 'text' && <button type="button" className={`editor-data-tag is-toggle${field.translatable ? ' is-on' : ''}`} aria-pressed={Boolean(field.translatable)}
                    title={t('dataPanel.translatableHint')} onClick={() => setField(field.path, { translatable: !field.translatable })}>{t('dataPanel.translatable')}</button>}
                  {gaps.length > 0 && <span className="editor-data-tag is-missing" title={t('dataPanel.translationMissingHint')}>{gaps.map(code => code.toUpperCase()).join(' ')} {t('dataPanel.missingShort')}</span>}
                  {usage(insertPath) > 0 && <span className="editor-data-tag is-used">{usage(insertPath)}×</span>}
                  {usage(insertPath) === 0 && field.type !== 'object' && !field.path.includes('[].') && <span className="editor-data-tag">{t('dataPanel.unused')}</span>}
                </span>
                {editing?.path === field.path && (
                  <div className="editor-data-field-editor" role="group" aria-label={t('dataPanel.editField', { name: field.path })}
                    onDragStart={event => event.stopPropagation()}>
                    <label className="editor-inspector-field">
                      <span>{t('dataPanel.fieldName')}</span>
                      <input value={editing.name} spellCheck={false} aria-invalid={Boolean(nameProblem)} draggable={false}
                        onChange={event => setEditing({ ...editing, name: event.target.value })}
                        onBlur={() => commitName(field)}
                        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); commitName(field); } if (event.key === 'Escape') setEditing(null); }} />
                    </label>
                    {SCALAR_TYPES.includes(field.type) && (
                      <label className="editor-inspector-field">
                        <span>{t('dataPanel.fieldType')}</span>
                        <select value={field.type} onChange={event => setField(field.path, { type: event.target.value as DataFieldType })}>
                          {SCALAR_TYPES.map(type => <option key={type} value={type}>{t(`dataPanel.types.${type}`)}</option>)}
                        </select>
                      </label>
                    )}
                    {nameProblem && <p className="editor-inspector-hint is-error" role="alert">{nameProblem}</p>}
                    <p className="editor-inspector-hint">{t('dataPanel.renameHint')}</p>
                    <button type="button" className="editor-inspector-link is-danger" onClick={() => { onChange(removeDataField(source, field.path)); setEditing(null); }}>
                      <FiTrash2 aria-hidden="true" />{t('dataPanel.removeField')}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
          {docKeys.length > 0 && <li className="editor-data-tree-group"><code>doc</code><span className="editor-data-tags"><span className="editor-data-tag">{t('dataPanel.documentValues')}</span></span></li>}
          {docKeys.map(key => (
            <li key={`doc.${key}`} style={{ paddingInlineStart: 12 }} draggable onDragStart={event => {
              event.dataTransfer.setData(DATA_FIELD_MIME, `doc.${key}`);
              event.dataTransfer.setData('text/plain', `{{doc.${key}}}`);
            }}><code>{key}</code><span className="editor-data-tags">{usage(`doc.${key}`) > 0 && <span className="editor-data-tag is-used">{usage(`doc.${key}`)}×</span>}</span></li>
          ))}
        </ul>
        {source.fields.length > 0 && <p className="editor-inspector-hint">{t('dataPanel.dragHint')}</p>}
        {missing.length > 0 && (
          <div className="editor-data-missing">
            <strong>{t('dataPanel.notInSchema')}</strong>
            <ul className="editor-data-list">
              {missing.map(path => (
                <li key={path}>
                  <code className="editor-data-chip is-missing">{path}</code>
                  <span className="editor-data-uses"><button type="button" onClick={() => addMissing(path)}>{t('dataPanel.addToSchema')}</button></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </InspectorSectionBlock>

      {source.samples.length > 0 && (
        <InspectorSectionBlock title={t('dataPanel.check')}>
          <ul className="editor-language-list">
            {languages.map(language => {
              const own = issues.filter(issue => issue.language === language);
              return (
                <li key={language} data-language={language}>
                  <span className="editor-language-code">{language.toUpperCase()}</span>
                  <span>{own.length === 0 ? t('dataPanel.complete') : own.map(issue => (
                    <small key={`${issue.kind}-${issue.path}`} className="editor-data-issue">
                      {t(ISSUE_KEYS[issue.kind], { path: issue.path })}
                    </small>
                  ))}</span>
                  {own.length > 0 && <button type="button" className="editor-inspector-link"
                    onClick={() => onSelect(own[0].elements[0].element, own[0].elements[0].page)}
                    title={`${own[0].elements[0].element.name || typeLabel(own[0].elements[0].element.type)}`}>{t('inspectorLanguages.show')}</button>}
                  {own.length === 0 && <small>✓</small>}
                </li>
              );
            })}
          </ul>
          <p className="editor-inspector-hint">{t('dataPanel.checkHint')}</p>
          {source.fields.some(field => field.type !== 'text' && field.type !== 'object') && <p className="editor-inspector-hint">{t('dataPanel.checkTypesHint')}</p>}
        </InspectorSectionBlock>
      )}
    </div>
  );
}
