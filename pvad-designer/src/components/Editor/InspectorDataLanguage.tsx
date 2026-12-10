import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FiRotateCcw } from 'react-icons/fi';
import type { Page, SimpleElement } from '@/types';
import { documentDataFields, documentFormFields } from '@/utils/documentData';

const ELEMENT_LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'ru', 'el', 'ar', 'zh-CN', 'zh-TW', 'ja', 'ko', 'hi', 'th'] as const;
const RTL = new Set(['ar', 'he', 'fa', 'ur']);

/** A flat inspector group with a title row, as used by the Data and Languages tabs. */
export function InspectorSectionBlock({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="editor-inspector-block">
      <h3 className="editor-inspector-block-title"><span>{title}</span>{aside}</h3>
      <div className="editor-inspector-block-body">{children}</div>
    </section>
  );
}

function pageLabel(t: (key: string, options?: Record<string, unknown>) => string, page: number | null) {
  return page === null ? t('inspectorData.allPages') : t('inspectorData.pageShort', { number: page + 1 });
}

const nameOf = (element: SimpleElement, typeLabel: (type: string) => string) => element.name || typeLabel(element.type);

/** Data tab of the page: every data path and form field of the document; a click selects the element. */
export function DocumentDataPanel({ pages, sharedElements, typeLabel, onSelect }: {
  pages: Page[];
  sharedElements: SimpleElement[];
  typeLabel: (type: string) => string;
  onSelect: (element: SimpleElement, page: number | null) => void;
}) {
  const { t } = useTranslation('editor');
  const fields = [...documentDataFields(pages, sharedElements).entries()];
  const forms = documentFormFields(pages, sharedElements);
  return (
    <div className="editor-inspector-tabpanel" role="tabpanel" aria-label={t('inspectorHeader.tabs.data')}>
      <InspectorSectionBlock title={t('inspectorData.documentFields')} aside={<small>{fields.length}</small>}>
        {fields.length === 0 ? <p className="editor-inspector-hint">{t('inspectorData.noDocumentFields')}</p> : (
          <ul className="editor-data-list">
            {fields.map(([path, uses]) => (
              <li key={path}>
                <code className="editor-data-chip">{path}</code>
                <span className="editor-data-uses">
                  {uses.map((use, index) => (
                    <button key={`${use.element.id}-${use.kind}-${index}`} type="button" onClick={() => onSelect(use.element, use.page)}
                      title={`${nameOf(use.element, typeLabel)} · ${pageLabel(t, use.page)}`}>
                      {nameOf(use.element, typeLabel)}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="editor-inspector-hint">{t('inspectorData.selectHint')}</p>
      </InspectorSectionBlock>
      <InspectorSectionBlock title={t('inspectorData.formFields')} aside={<small>{forms.length}</small>}>
        {forms.length === 0 ? <p className="editor-inspector-hint">{t('inspectorData.noFormFields')}</p> : (
          <ul className="editor-data-list">
            {forms.map(form => (
              <li key={form.element.id}>
                <code className="editor-data-chip is-neutral">{form.name}</code>
                <span className="editor-data-uses">
                  <button type="button" onClick={() => onSelect(form.element, form.page)}>{nameOf(form.element, typeLabel)}</button>
                  <small>{pageLabel(t, form.page)}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </InspectorSectionBlock>
    </div>
  );
}

type Override = NonNullable<SimpleElement['langOverrides']>[string];
const overrideSummary = (value: Override) => (['x', 'y', 'width', 'height', 'rotation'] as const)
  .filter(key => value[key] !== undefined)
  .map(key => `${key === 'width' ? 'B' : key === 'height' ? 'H' : key === 'rotation' ? '°' : key.toUpperCase()} ${Math.round(value[key]!)}`)
  .join(' · ');

/** Languages tab of an element: its language and direction, and its adjustments per document language. */
export function ElementLanguagePanel({ element, documentLanguages, languageName, onChange, title }: {
  element: SimpleElement;
  /** Heading of the element part, e.g. "Selected element: Title". */
  title?: string;
  documentLanguages: string[];
  languageName: (code: string) => string;
  onChange: (patch: Partial<SimpleElement>) => void;
}) {
  const { t } = useTranslation('editor');
  const direction = element.textDirection ?? 'auto';
  return (
    <div className="editor-inspector-element-languages">
      <InspectorSectionBlock title={title ?? t('inspectorLanguages.elementLanguage')}>
        <label className="editor-inspector-field">
          <span>{t('inspectorLanguages.language')}</span>
          <select value={element.language ?? ''} onChange={event => {
            const language = event.target.value;
            onChange({ language: language || undefined, textDirection: language ? (RTL.has(language) ? 'rtl' : 'ltr') : undefined });
          }}>
            <option value="">{t('inspectorLanguages.likeDocument')}</option>
            {ELEMENT_LANGUAGES.map(code => <option key={code} value={code}>{t(`elementInspector.typography.languages.${code}`)}</option>)}
          </select>
        </label>
        <div className="editor-inspector-field">
          <span id={`dir-${element.id}`}>{t('inspectorLanguages.direction')}</span>
          <div className="editor-inspector-segment" role="radiogroup" aria-labelledby={`dir-${element.id}`}>
            {(['auto', 'ltr', 'rtl'] as const).map(value => (
              <button key={value} type="button" role="radio" aria-checked={direction === value} className={direction === value ? 'is-active' : ''}
                onClick={() => onChange({ textDirection: value === 'auto' ? undefined : value })}>
                {t(`inspectorLanguages.directions.${value}`)}
              </button>
            ))}
          </div>
        </div>
        {element.accessibility ? (
          <label className="editor-inspector-field">
            <span>{t('inspectorLanguages.assistiveLanguage')}</span>
            <input value={element.accessibility.language ?? ''} placeholder={t('accessibility.languagePlaceholder')}
              onChange={event => onChange({ accessibility: { ...element.accessibility!, language: event.target.value || undefined } })} />
          </label>
        ) : null}
        {documentLanguages.length > 1 && (
          <label className="editor-inspector-field">
            <span>{t('inspectorLanguages.onlyIn')}</span>
            <select value={element.elementLanguage ?? ''} onChange={event => onChange({ elementLanguage: event.target.value || undefined })}>
              <option value="">{t('inspectorLanguages.allLanguages')}</option>
              {documentLanguages.map(code => <option key={code} value={code}>{languageName(code)}</option>)}
            </select>
          </label>
        )}
      </InspectorSectionBlock>
      <InspectorSectionBlock title={t('inspectorLanguages.adjustments')}>
        {documentLanguages.length < 2 ? <p className="editor-inspector-hint">{t('inspectorLanguages.singleLanguage')}</p> : (
          <ul className="editor-language-list">
            {documentLanguages.map(code => {
              const value = element.langOverrides?.[code];
              const changed = value && Object.keys(value).length > 0;
              return (
                <li key={code}>
                  <span className="editor-language-code">{code.toUpperCase()}</span>
                  <span>{changed ? <>{t('inspectorLanguages.adjusted')}<small>{overrideSummary(value!)}</small></> : t('inspectorLanguages.asStandard')}</span>
                  {changed && (
                    <button type="button" className="editor-inspector-link" onClick={() => {
                      const next = { ...(element.langOverrides ?? {}) };
                      delete next[code];
                      onChange({ langOverrides: Object.keys(next).length ? next : undefined });
                    }}><FiRotateCcw aria-hidden="true" />{t('inspectorLanguages.reset')}</button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {documentLanguages.length > 1 && <p className="editor-inspector-hint">{t('inspectorLanguages.adjustmentsHint')}</p>}
        {Object.keys(element.dataOverrides ?? {}).length > 0 && (
          <ul className="editor-language-list editor-language-data" aria-label={t('inspectorLanguages.dataBinding')}>
            {Object.entries(element.dataOverrides ?? {}).map(([code, value]) => (
              <li key={code}>
                <span className="editor-language-code">{code.toUpperCase()}</span>
                <span>{t('inspectorLanguages.ownDataBinding')}<small>{Object.keys(value).join(', ')}</small></span>
                <button type="button" className="editor-inspector-link" onClick={() => {
                  const next = { ...(element.dataOverrides ?? {}) };
                  delete next[code];
                  onChange({ dataOverrides: Object.keys(next).length ? next : undefined });
                }}><FiRotateCcw aria-hidden="true" />{t('inspectorLanguages.reset')}</button>
              </li>
            ))}
          </ul>
        )}
      </InspectorSectionBlock>
    </div>
  );
}

/** Elements with adjustments per document language, for the page's Languages tab. */
export function LanguageAdjustmentsSummary({ pages, sharedElements, documentLanguages, onShow }: {
  pages: Page[];
  sharedElements: SimpleElement[];
  documentLanguages: string[];
  onShow: (language: string, element: SimpleElement, page: number | null) => void;
}) {
  const { t } = useTranslation('editor');
  const all = [...sharedElements.map(element => ({ element, page: null as number | null })),
    ...pages.flatMap((page, index) => page.elements.map(element => ({ element, page: index as number | null })))];
  const rows = documentLanguages.map(code => ({ code, items: all.filter(item => Object.keys(item.element.langOverrides?.[code] ?? {}).length > 0) }));
  return (
    <InspectorSectionBlock title={t('inspectorLanguages.overview')}>
      {documentLanguages.length < 2 ? <p className="editor-inspector-hint">{t('inspectorLanguages.singleLanguageDocument')}</p> : (
        <ul className="editor-language-list">
          {rows.map(row => (
            <li key={row.code}>
              <span className="editor-language-code">{row.code.toUpperCase()}</span>
              <span>{row.items.length ? t('inspectorLanguages.elementsAdjusted', { count: row.items.length }) : t('inspectorLanguages.noAdjustments')}</span>
              {row.items.length > 0 && <button type="button" className="editor-inspector-link"
                onClick={() => onShow(row.code, row.items[0].element, row.items[0].page)}>{t('inspectorLanguages.show')}</button>}
            </li>
          ))}
        </ul>
      )}
    </InspectorSectionBlock>
  );
}
