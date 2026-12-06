import React, { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowLeft, FiArrowRight, FiBookOpen, FiChevronDown, FiList, FiMenu, FiX } from 'react-icons/fi';
import AppHeader from '@/components/Layout/AppHeader';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';
import { DOC_GROUPS, documentationBaseSearch, resolveDocTarget } from './navigation';
import DocsSearch from './DocsSearch';
import DocsText from './DocsText';
import './docs-workspace.css';

type Heading = { id: string; label: string };
type Drawer = 'topics' | 'contents';

function MobileDrawer({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const background = Array.from(ref.current?.closest('.dw-root')?.children ?? []).filter(node => !node.classList.contains('dw-drawer-root'));
    const inert = background.map(node => node.hasAttribute('inert'));
    background.forEach(node => node.setAttribute('inert', ''));
    return () => {
      document.body.style.overflow = previous;
      background.forEach((node, index) => { if (!inert[index]) node.removeAttribute('inert'); });
    };
  }, []);
  // Restore the background before the focus hook returns focus to the opener.
  useDialogFocus(ref, onClose);
  return <div className="dw-drawer-root">
    <div className="dw-backdrop" onClick={onClose} aria-hidden="true" />
    <div ref={ref} className="dw-drawer" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <div className="dw-drawer-header"><strong>{title}</strong><button type="button" onClick={onClose} aria-label={closeLabel}><FiX aria-hidden="true" /></button></div>
      {children}
    </div>
  </div>;
}

/** Article shell keeps legacy fragments addressable without mounting the whole reference. */
export default function DocsWorkspace({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation('docs');
  const location = useLocation();
  const route = resolveDocTarget(location.hash, ELEMENT_CATALOG.map(element => element.type));
  const orderedArticles = DOC_GROUPS.flatMap(item => [...item.articles]);
  const articleIndex = orderedArticles.findIndex(id => id === route.article);
  const previousArticle = articleIndex > 0 ? orderedArticles[articleIndex - 1] : null;
  const nextArticle = articleIndex >= 0 ? orderedArticles[articleIndex + 1] : null;
  const relatedArticles = [...new Set([...(DOC_GROUPS.find(item => item.articles.some(id => id === route.article))?.articles ?? []), 'quick-start', 'elements', 'import-export'])].filter(id => id !== route.article).slice(0, 3);
  const group = DOC_GROUPS.find(item => item.articles.some(id => id === route.article));
  const [closed, setClosed] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeHeading, setActiveHeading] = useState('');
  const [missing, setMissing] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousLocation = useRef(location.key);
  const href = (id: string) => ({ pathname: location.pathname, search: documentationBaseSearch(location.search), hash: `#${id}` });
  const article = Children.toArray(children).find(child => isValidElement<{ id?: string }>(child) && child.props.id === route.article);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat || event.defaultPrevented) return;
      if ((event.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], .monaco-editor')) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault(); setSearchOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (group) setClosed(items => items.filter(id => id !== group.id));
    setDrawer(null); setSearchOpen(false);
  }, [location.key, group?.id]);

  useLayoutEffect(() => {
    const root = articleRef.current;
    const updateOutline = () => {
      const nodes = Array.from(root?.querySelectorAll<HTMLElement>('h3, h4') ?? []);
      const next = nodes.map((node, index) => {
        node.id ||= `${route.article}--heading-${index + 1}`;
        return { id: node.id, label: node.textContent ?? '' };
      });
      setHeadings(next);
      return nodes;
    };
    let nodes = updateOutline();
    const target = route.target ? document.getElementById(route.target) : null;
    setMissing(Boolean(route.article && (!target || !root?.contains(target))));
    setActiveHeading(route.target);
    const changed = previousLocation.current !== location.key;
    previousLocation.current = location.key;
    if (target && root?.contains(target)) {
      const destination = route.target === route.article ? titleRef.current : target;
      if (changed && destination) { destination.tabIndex = -1; destination.focus({ preventScroll: true }); }
      destination?.scrollIntoView?.({ block: 'start' });
    } else if (changed) {
      titleRef.current?.focus({ preventScroll: true });
      titleRef.current?.scrollIntoView?.({ block: 'start' });
    }
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') {
      root.addEventListener('docs-outline-change', updateOutline);
      return () => root.removeEventListener('docs-outline-change', updateOutline);
    }
    const observer = new IntersectionObserver(entries => {
      const first = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (first) setActiveHeading(first.target.id);
    }, { rootMargin: '-15% 0px -65% 0px' });
    const refreshOutline = () => {
      observer.disconnect();
      nodes = updateOutline();
      nodes.forEach(node => observer.observe(node));
    };
    refreshOutline();
    root.addEventListener('docs-outline-change', refreshOutline);
    return () => { observer.disconnect(); root.removeEventListener('docs-outline-change', refreshOutline); };
  }, [route.article, route.target, location.key, i18n.language]);

  const topics = <nav aria-label={t('workspace.topics')} className="dw-topics">
    <Link className={`dw-overview-link${!route.article ? ' is-active' : ''}`} to={href('overview')} aria-current={!route.article ? 'page' : undefined} onClick={() => setDrawer(null)}><FiBookOpen aria-hidden="true" />{t('workspace.overview')}</Link>
    {DOC_GROUPS.map(item => <div className="dw-group" key={item.id}>
      <button type="button" className="dw-group-toggle" aria-expanded={!closed.includes(item.id)} onClick={() => setClosed(items => items.includes(item.id) ? items.filter(id => id !== item.id) : [...items, item.id])}>
        <FiChevronDown aria-hidden="true" /><DocsText>{t(`workspace.groups.${item.id}.title`)}</DocsText>
      </button>
      {!closed.includes(item.id) && <ul>{item.articles.map(id => <li key={id}><Link className={route.article === id ? 'is-active' : ''} aria-current={route.article === id ? 'page' : undefined} to={href(id)} onClick={() => setDrawer(null)}><DocsText>{t(`sections.${id}`)}</DocsText></Link></li>)}</ul>}
    </div>)}
  </nav>;

  const contents = <nav className="dw-contents" aria-label={t('workspace.onThisPage')}>
    <strong>{t('workspace.onThisPage')}</strong>
    {headings.length ? <ul>{headings.map(heading => <li key={heading.id}><Link to={href(heading.id)} aria-current={activeHeading === heading.id ? 'location' : undefined} onClick={() => setDrawer(null)}><DocsText>{heading.label}</DocsText></Link></li>)}</ul> : <p>{t('workspace.noHeadings')}</p>}
    {route.article && <div className="dw-related"><strong>{t('article.related')}</strong><ul>{relatedArticles.map(id => <li key={id}><Link to={href(id)} onClick={() => setDrawer(null)}><DocsText>{t(`sections.${id}`)}</DocsText></Link></li>)}</ul></div>}
    <Link className="dw-back" to={href('overview')} onClick={() => setDrawer(null)}>{t('workspace.backToOverview')}</Link>
  </nav>;

  return <div className="docs-root dw-root">
    <AppHeader activePage="docs" />
    <a className="dw-skip" href="#documentation-content" onClick={event => { event.preventDefault(); document.getElementById('documentation-content')?.focus(); }}>{t('workspace.skipToContent')}</a>
    <div className="dw-mobile-bar"><button type="button" onClick={() => setDrawer('topics')} aria-haspopup="dialog" aria-expanded={drawer === 'topics'}><FiMenu aria-hidden="true" />{t('workspace.topics')}</button>{route.article && <button type="button" onClick={() => setDrawer('contents')} aria-haspopup="dialog" aria-expanded={drawer === 'contents'}><FiList aria-hidden="true" />{t('workspace.onThisPage')}</button>}</div>
    <div className={`dw-layout${route.article ? '' : ' dw-is-overview'}`}>
      <aside className="dw-left"><div className="dw-sidebar-title">{t('sidebar.title')}</div>{topics}</aside>
      <main id="documentation-content" tabIndex={-1} className="dw-main">
        <button className="dw-search-trigger" type="button" onClick={() => setSearchOpen(true)} aria-haspopup="dialog" aria-keyshortcuts="/">{t('search.open')}<kbd>/</kbd></button>
        <nav className="dw-breadcrumb" aria-label={t('workspace.breadcrumb')}><Link to={href('overview')}>{t('sidebar.title')}</Link>{group && <><span aria-hidden="true">/</span><span><DocsText>{t(`workspace.groups.${group.id}.title`)}</DocsText></span></>}</nav>
        <h1 ref={titleRef} tabIndex={-1} className="dw-title"><DocsText>{route.article ? t(`sections.${route.article}`) : t('workspace.title')}</DocsText></h1>
        {(route.invalid || missing) && <div className="dw-notice" role="status">{t('workspace.unknownTarget')} <Link to={href('overview')}>{t('workspace.backToOverview')}</Link></div>}
        {route.article ? <>
          <article ref={articleRef}>{article}</article>
          <nav className="dw-pagination" aria-label={t('article.related')}>
            {previousArticle ? <Link to={href(previousArticle)}><FiArrowLeft aria-hidden="true" /><span><small>{t('article.previous')}</small><DocsText>{t(`sections.${previousArticle}`)}</DocsText></span></Link> : <span />}
            {nextArticle && <Link className="dw-next" to={href(nextArticle)}><span><small>{t('article.next')}</small><DocsText>{t(`sections.${nextArticle}`)}</DocsText></span><FiArrowRight aria-hidden="true" /></Link>}
          </nav>
        </> : <>
          <p className="dw-intro">{t('workspace.intro')}</p>
          <div className="dw-start"><FiBookOpen aria-hidden="true" /><div><h2>{t('workspace.firstPdf')}</h2><p>{t('workspace.firstPdfDescription')}</p><Link to={href('quick-start')}>{t('workspace.start')} <FiArrowRight aria-hidden="true" /></Link></div></div>
          <div className="dw-cards">{DOC_GROUPS.map(item => <Link key={item.id} className="dw-card" to={href(item.articles[0])}><h2><DocsText>{t(`workspace.groups.${item.id}.title`)}</DocsText></h2><p>{t(`workspace.groups.${item.id}.description`)}</p><span>{t('workspace.readMore')} <FiArrowRight aria-hidden="true" /></span></Link>)}</div>
        </>}
      </main>
      {route.article && <aside className="dw-right">{contents}</aside>}
    </div>
    {drawer && <MobileDrawer title={t(drawer === 'topics' ? 'workspace.topics' : 'workspace.onThisPage')} closeLabel={t('workspace.close')} onClose={() => setDrawer(null)}>{drawer === 'topics' ? topics : contents}</MobileDrawer>}
    {searchOpen && <DocsSearch close={() => setSearchOpen(false)} />}
  </div>;
}
