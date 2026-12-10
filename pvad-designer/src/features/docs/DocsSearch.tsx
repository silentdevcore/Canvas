import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DocsText from './DocsText';
import { FiSearch, FiX } from 'react-icons/fi';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import { buildDocumentationIndex, documentationSearchTarget, documentationSnippet, searchDocumentation, type SearchKind } from './search';

export default function DocsSearch({ close }: { close: () => void }) {
  const { t, i18n } = useTranslation('docs');
  const { t: te, ready: editorReady } = useTranslation('editor', { useSuspense: false });
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SearchKind | 'all'>('all');
  const [active, setActive] = useState(0);
  const [limit, setLimit] = useState(12);
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const entries = useMemo(() => buildDocumentationIndex((key, values) => String(t(key, values)), (key, values) => String(te(key, values))), [t, te, i18n.language, editorReady]);
  const matches = useMemo(() => searchDocumentation(entries, query, kind), [entries, query, kind]);
  const visible = matches.slice(0, limit);
  const selected = Math.min(active, Math.max(0, visible.length - 1));
  useEffect(() => {
    const modal = ref.current?.closest('[data-docs-search]');
    const background = Array.from(document.body.children).filter(node => node !== modal);
    const previous = background.map(node => node.hasAttribute('inert'));
    const overflow = document.body.style.overflow;
    background.forEach(node => node.setAttribute('inert', '')); document.body.style.overflow = 'hidden';
    return () => {
      background.forEach((node, index) => { if (!previous[index]) node.removeAttribute('inert'); });
      document.body.style.overflow = overflow;
    };
  }, []);
  useDialogFocus(ref, close);
  useEffect(() => { setActive(0); setLimit(12); }, [query, kind, i18n.language]);
  useEffect(() => { document.getElementById(`${id}-option-${selected}`)?.scrollIntoView?.({ block: 'nearest' }); }, [id, selected]);
  const choose = (index: number) => {
    const entry = visible[index];
    if (!entry) return;
    flushSync(() => close()); navigate(documentationSearchTarget(entry, location.search));
  };
  return createPortal(<div className="dw-search-root" data-docs-search>
    <div className="dw-backdrop" aria-hidden="true" onClick={close} />
    <div ref={ref} className="dw-search-dialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} tabIndex={-1}>
      <div className="dw-search-heading"><h2 id={`${id}-title`}>{t('search.title')}</h2><button type="button" onClick={close} aria-label={t('workspace.close')}><FiX aria-hidden="true" /></button></div>
      <label className="dw-search-field"><FiSearch aria-hidden="true" /><input ref={input} data-autofocus type="text" role="combobox" aria-label={t('search.input')} aria-autocomplete="list" aria-expanded={visible.length > 0} aria-controls={`${id}-results`} aria-activedescendant={visible.length ? `${id}-option-${selected}` : undefined}
        maxLength={160} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('search.placeholder')} onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (visible.length) setActive((selected + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length);
          } else if (event.key === 'Enter') { event.preventDefault(); choose(selected); }
        }} />
        {query && <button type="button" aria-label={t('search.clear')} onClick={() => { setQuery(''); input.current?.focus(); }}><FiX aria-hidden="true" /></button>}
      </label>
      <div className="dw-search-controls"><label>{t('search.filter')} <select value={kind} onChange={event => setKind(event.target.value as SearchKind | 'all')}>
        {(['all', 'article', 'section', 'element', 'property', 'reference'] as const).map(value => <option key={value} value={value}>{t(`search.kinds.${value}`)}</option>)}
      </select></label><span role="status" aria-live="polite">{query.trim() ? t('search.count', { count: matches.length }) : t('search.empty')}</span></div>
      {query.trim() && matches.length === 0 && <p className="dw-search-message">{t('search.noResults')}</p>}
      <div className="dw-search-results" role="listbox" id={`${id}-results`} aria-label={t('search.results')}>
        {visible.map((entry, index) => <div className="dw-search-result" key={entry.id} id={`${id}-option-${index}`} role="option" aria-selected={selected === index}
          onMouseMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>
          <div className="dw-search-result-meta"><span>{t(`search.kinds.${entry.kind}`)}</span><span><DocsText>{entry.context}</DocsText></span>{entry.english && <span lang="en" dir="ltr">English</span>}</div>
          <strong dir="auto"><DocsText>{entry.title}</DocsText></strong><p lang={entry.english ? 'en' : i18n.language} dir={entry.english ? 'ltr' : undefined}><DocsText>{documentationSnippet(entry, query)}</DocsText></p>
        </div>)}
      </div>
      {visible.length < matches.length && <button type="button" className="dw-search-more" onClick={() => setLimit(value => value + 12)}>{t('search.more')}</button>}
      <p className="dw-search-help">{t('search.keyboard')}</p>
    </div>
  </div>, document.body);
}
