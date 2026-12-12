import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ELEMENT_CATALOG, COMMON_PROPERTIES, STYLE_KEYS, elementsByCategory, toDesign, type ElementDoc } from '@/docs/elementCatalog';
import { useOptionalDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasAccountCapability, hasDesignerPermission } from '@/auth/designerPermissions';
import { DEFAULT_PAGE_SETTINGS, useEditorStore, type Template } from '@/store';
import type { SimpleElement } from '@/types';
import { PageMiniature } from '@/components/Gallery/TemplateMiniPreview';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import ExportService from '@/services/ExportService';
import DocsCode from './DocsCode';
import { documentationBaseSearch } from './navigation';

const categoryKeys: Record<string, string> = { Text: 'text', Form: 'form', Visual: 'visual', 'Shapes & Layout': 'layout', Document: 'document' };

export function documentationExample(doc: ElementDoc, label: string) {
  const element = structuredClone(doc.example) as unknown as SimpleElement;
  // The catalog's image URL is illustrative. A local PNG makes this example self-contained.
  if (element.type === 'image') element.content = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const design = toDesign(element as unknown as Record<string, unknown>, label);
  const settings = { ...structuredClone(DEFAULT_PAGE_SETTINGS), unit: 'pt' as const };
  const template: Template = { id: `documentation-${doc.type}`, name: label, description: doc.description, category: 'documentation',
    pages: [{ id: 'p1', elements: [element] }], sharedElements: [], data: {} };
  return { element, design, settings, template };
}

function ReplaceDialog({ name, confirm, cancel, canConfirm }: { name: string; confirm: () => void; cancel: () => void; canConfirm: boolean }) {
  const { t } = useTranslation('docs');
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const modal = ref.current?.closest('.dw-drawer-root');
    const background = Array.from(document.body.children).filter(node => node !== modal);
    const previous = background.map(node => node.hasAttribute('inert'));
    const overflow = document.body.style.overflow;
    background.forEach(node => node.setAttribute('inert', ''));
    document.body.style.overflow = 'hidden';
    return () => {
      background.forEach((node, index) => { if (!previous[index]) node.removeAttribute('inert'); });
      document.body.style.overflow = overflow;
    };
  }, []);
  useDialogFocus(ref, cancel);
  return createPortal(<div className="dw-drawer-root">
    <div className="dw-backdrop" aria-hidden="true" onClick={cancel} />
    <div ref={ref} className="dw-replace-dialog" role="alertdialog" aria-modal="true" aria-labelledby={id} aria-describedby={`${id}-description`} tabIndex={-1}>
      <h2 id={id}>{t('examples.replaceTitle')}</h2><p id={`${id}-description`}>{t('examples.replaceDescription', { name })}</p>
      {!canConfirm && <p role="status">{t('examples.openDenied')}</p>}
      <div className="dw-example-actions"><button type="button" onClick={cancel} data-autofocus>{t('examples.cancel')}</button><button type="button" onClick={confirm} disabled={!canConfirm}>{t('examples.replace')}</button></div>
    </div>
  </div>, document.body);
}

export function ElementExample({ doc, articleId = 'elements' }: { doc: ElementDoc; articleId?: 'quick-start' | 'elements' }) {
  const { t } = useTranslation('docs');
  const { t: te } = useTranslation('editor');
  const auth = useOptionalDesignerAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedProperty = new URLSearchParams(location.search).get('docsProperty');
  const currentTemplate = useEditorStore(state => state.currentTemplate);
  const label = te(`tools.${doc.type}.label`, { defaultValue: doc.label });
  const example = useMemo(() => documentationExample(doc, label), [doc, label]);
  const [tab, setTab] = useState('designer');
  const [replace, setReplace] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const objectUrl = useRef<string | null>(null);
  const tabId = useId();
  const propertyFocusKey = useRef<string | null>(null);
  const can = (permission: typeof designerPermissions[keyof typeof designerPermissions]) => Boolean(auth && hasDesignerPermission(auth.user, permission));
  const canOpen = can(designerPermissions.pdfAccess) && can(designerPermissions.pdfCreate) && can(designerPermissions.pdfEdit);
  const canPreview = can(designerPermissions.pdfAccess) && can(designerPermissions.pdfExport) && hasAccountCapability(auth?.user, 'export.pdf');
  const clearPreview = () => {
    request.current?.abort(); request.current = null;
    if (objectUrl.current) { URL.revokeObjectURL(objectUrl.current); objectUrl.current = null; }
  };
  useEffect(() => () => clearPreview(), []);
  useEffect(() => {
    if (!canPreview) { clearPreview(); setPreview(null); setLoading(false); }
  }, [canPreview]);

  const render = async () => {
    if (!canPreview || !doc.formatSupport.pdf) return;
    clearPreview(); setPreview(null); setError(null); setLoading(true);
    const controller = new AbortController(); request.current = controller;
    try {
      const blob = await ExportService.renderDesignPdfBlob(example.template, example.template.pages, [], example.settings, undefined, controller.signal);
      if (controller.signal.aborted || request.current !== controller) return;
      const url = URL.createObjectURL(blob); objectUrl.current = url; setPreview(url);
    } catch (failure) {
      if (controller.signal.aborted || request.current !== controller) return;
      const status = (failure as { status?: number })?.status;
      setError(t(status === 401 || status === 403 ? 'examples.previewDenied' : 'examples.previewFailed'));
    } finally {
      if (request.current === controller && !controller.signal.aborted) { request.current = null; setLoading(false); }
    }
  };
  const open = () => {
    if (!canOpen) return;
    const state = useEditorStore.getState();
    state.openProject({ ...structuredClone(example.template), id: `documentation-${crypto.randomUUID()}` }, example.settings);
    state.updateJsonData({}); state.setGeneratedCode(''); state.setBackgroundPdf(null);
    state.setDocumentMode('pdf'); state.setDataView('placeholders');
    setReplace(false); navigate('/pdf/create');
  };
  const tabs = ['designer', 'properties', 'json', ...(doc.csharpExample ? ['csharp'] : [])];
  const rows = [...COMMON_PROPERTIES, ...doc.properties, ...STYLE_KEYS.map(property => ({ ...property, name: `style.${property.name}` }))];
  const validProperty = rows.some(property => property.name === requestedProperty) ? requestedProperty : null;
  useEffect(() => { if (validProperty) setTab('properties'); }, [validProperty, location.key]);
  useLayoutEffect(() => {
    if (!validProperty || tab !== 'properties' || propertyFocusKey.current === location.key) return;
    propertyFocusKey.current = location.key;
    const row = document.getElementById(`docs-property-${doc.type}-${validProperty}`);
    row?.focus({ preventScroll: true }); row?.scrollIntoView?.({ block: 'center' });
  }, [validProperty, tab, location.key, doc.type]);


  return <section className="dw-element-detail" id={articleId === 'elements' ? `element-${doc.type}` : 'quick-start-example'}>
    <div className="dw-element-title"><h3 id={articleId === 'elements' ? `elements--example-${doc.type}` : 'quick-start--guide-4'}>{label}</h3><code dir="ltr">{doc.type}</code></div>
    <p>{te(`tools.${doc.type}.hint`, { defaultValue: doc.description })}</p>
    <div className="dw-format-badges">{Object.entries(doc.formatSupport).filter(([, supported]) => supported).map(([format]) => <span key={format}>{t(`elementCard.badges.${format}`)}</span>)}</div>
    <div className="dw-example-tabs" role="tablist" aria-label={t('examples.views')} onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
      const step = (event.key === 'ArrowRight' ? 1 : -1) * (document.documentElement.dir === 'rtl' ? -1 : 1);
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(tab) + step + tabs.length) % tabs.length;
      setTab(tabs[index]); buttons[index]?.focus();
    }}>{tabs.map(key => <button type="button" key={key} id={`${tabId}-${key}`} role="tab" aria-selected={tab === key} aria-controls={`${tabId}-panel`} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{key === 'json' || key === 'csharp' ? <bdi dir="ltr">{t(`examples.tabs.${key}`)}</bdi> : t(`examples.tabs.${key}`)}</button>)}</div>
    <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${tab}`} tabIndex={0}>
      {tab === 'designer' && <>
        <div className="dw-example-mini"><PageMiniature elements={[example.element]} width={190} /><p>{t('examples.miniatureNote')}</p></div>
        <div className="dw-example-actions"><button type="button" disabled={!canOpen} onClick={() => { if (useEditorStore.getState().currentTemplate) setReplace(true); else open(); }}>{t('examples.open')}</button>
          {doc.formatSupport.pdf && <button type="button" disabled={!canPreview || loading} onClick={render}>{t(loading ? 'elementCard.rendering' : 'elementCard.renderPreview')}</button>}
          {loading && <button type="button" onClick={() => { clearPreview(); setLoading(false); }}>{t('examples.cancelPreview')}</button>}
        </div>
        {!canOpen && <p>{t('examples.openDenied')}</p>}
        {doc.formatSupport.pdf && !canPreview && <p>{t('examples.previewDenied')}</p>}
        {!doc.formatSupport.pdf && <p>{t('elementCard.designerOnlyNote')}</p>}
        {error && <p role="alert">{error}</p>}
        {preview && <iframe className="docs-demo-frame" title={t('elementCard.previewTitle', { label })} src={preview} />}
      </>}
      {tab === 'properties' && <><p>{t('examples.propertiesNote')}</p><div className="docs-elem-table-wrap"><table className="docs-elem-table"><thead><tr><th>{t('propertyTable.property')}</th><th>{t('propertyTable.type')}</th><th>{t('propertyTable.default')}</th><th>{t('propertyTable.description')}</th></tr></thead><tbody>{rows.map(property => <tr key={property.name} id={`docs-property-${doc.type}-${property.name}`} tabIndex={-1} className={validProperty === property.name ? 'dw-property-match' : undefined}><td><code dir="ltr">{property.name}</code></td><td><code dir="ltr">{property.allowedValues?.join(' | ') ?? property.type}</code></td><td>{property.default ?? '—'}</td><td lang="en" dir="ltr">{property.description}</td></tr>)}</tbody></table></div></>}
      {tab === 'json' && <DocsCode lang="JSON">{JSON.stringify(example.design, null, 2)}</DocsCode>}
      {tab === 'csharp' && doc.csharpExample && <><p>{t('examples.snippetNote')}</p><DocsCode lang="C#">{doc.csharpExample}</DocsCode></>}
    </div>
    {replace && <ReplaceDialog name={currentTemplate?.name ?? ''} cancel={() => setReplace(false)} confirm={open} canConfirm={canOpen} />}
  </section>;
}

export default function ElementReference() {
  const { t } = useTranslation('docs');
  const { t: te } = useTranslation('editor');
  const location = useLocation();
  let type = '';
  try { type = decodeURIComponent(location.hash.slice(1)).replace(/^(?:element-|elements--example-)/, ''); } catch { /* Shell recovery handles invalid fragments. */ }
  const selected = ELEMENT_CATALOG.find(doc => doc.type === type);
  return <div className="dw-elements">
    <h3 id="elements--catalog">{t('examples.catalog')}</h3>
    <div className="dw-element-links">{elementsByCategory().map(group => <div key={group.category}><strong>{t(`examples.categories.${categoryKeys[group.category]}`)}</strong><ul>{group.elements.map(doc => <li key={doc.type}><Link to={{ pathname: location.pathname, search: documentationBaseSearch(location.search), hash: `#element-${doc.type}` }} aria-current={selected === doc ? 'page' : undefined}>{te(`tools.${doc.type}.label`, { defaultValue: doc.label })}</Link></li>)}</ul></div>)}</div>
    {selected ? <ElementExample key={selected.type} doc={selected} /> : <p>{t('examples.choose')}</p>}
  </div>;
}
