import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { DocArticleId } from './navigation';
import ElementReference, { ElementExample } from './ElementReference';
import { accountPageUrl } from '@/auth/designerAuth';
import DocsText from './DocsText';
import { FiBookOpen, FiExternalLink } from 'react-icons/fi';
import { handbookHref, handbookSection } from './handbook-links';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';

/** Compact technical context retains old guide anchors and links to the full handbook. */
export default function GuideArticle({ id, children }: { id: DocArticleId; children: ReactNode }) {
  const { t, i18n } = useTranslation('docs');
  const { hash, search } = useLocation();
  const referenceRequested = new URLSearchParams(search).get('docsReference') === '1';
  const routeKey = hash + search;
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const reference = useRef<HTMLDivElement>(null);
  let fragment = '';
  try { fragment = decodeURIComponent(hash.slice(1)); } catch { /* The shell provides recovery. */ }
  const referenceTarget = referenceRequested || fragment !== id && !fragment.startsWith(`${id}--guide-`) && !(id === 'elements' && (fragment.startsWith('element-') || fragment.startsWith('elements--example-') || fragment === 'elements--catalog'));
  const [disclosure, setDisclosure] = useState({ hash: routeKey, open: referenceTarget });
  const referenceOpen = disclosure.hash === routeKey ? disclosure.open : referenceTarget;

  useLayoutEffect(() => {
    // Preserve the subsection IDs issued by the previous documentation shell.
    reference.current?.querySelectorAll<HTMLElement>('h3, h4').forEach((node, index) => {
      node.id = `${id}--heading-${index + 1}`;
    });
    root.current?.dispatchEvent(new Event('docs-outline-change', { bubbles: true }));
  }, [id, referenceOpen, i18n.language]);

  return <div ref={root} className="dw-guide">
    <p className="dw-article-summary"><DocsText>{t(`articles.${id}.summary`)}</DocsText></p>
    {[0, 1, 2].map(index => {
      const guide = handbookSection(id, index);
      const handbook = handbookHref(id, index, i18n.resolvedLanguage ?? i18n.language);
      return <section className="dw-guide-part" key={index}>
        <h3 id={`${id}--guide-${index + 1}`}><DocsText>{t(`articles.${id}.parts.${index}.title`)}</DocsText></h3>
        <p><DocsText>{guide ? t(`compactReference.${id}`) : t(`articles.${id}.parts.${index}.body`)}</DocsText></p>
        {handbook && <a className="dw-handbook-card" href={handbook} target="_blank" rel="noopener noreferrer"
          aria-label={t('article.handbookOpenNewTab', { title: t(`articles.${id}.parts.${index}.title`) })}>
          <span className="dw-handbook-icon" aria-hidden="true"><FiBookOpen /></span>
          <span className="dw-handbook-copy">
            <strong><DocsText>{t(`articles.${id}.parts.${index}.title`)}</DocsText></strong>
            <span>{t('article.handbookDescription')}</span>
          </span>
          <span className="dw-handbook-action" aria-hidden="true">{t('article.handbookOpen')} <FiExternalLink /></span>
        </a>}
        {id === 'document-ops' && index === 2 && <nav className="dw-workflow-links" aria-label={t('workflowLinks.title')}>
          <Link to="/pdf/viewer">{t('workflowLinks.viewer')}</Link>
          <Link to="/pdf/e-invoice">{t('workflowLinks.einvoice')}</Link>
        </nav>}
        {id === 'migrations' && index === 1 && <nav className="dw-workflow-links" aria-label={t('workflowLinks.title')}>
          <Link to="/pdf/migrations">{t('workflowLinks.migrations')}</Link>
        </nav>}
        {id === 'documentation-map' && index === 2 && <nav className="dw-workflow-links" aria-label={t('workflowLinks.title')}>
          <a href={accountPageUrl('/licenses')}>{t('workflowLinks.licenses')}</a>
        </nav>}
      </section>;
    })}
    {id === 'elements' && <ElementReference />}
    {id === 'quick-start' && <ElementExample doc={ELEMENT_CATALOG.find(doc => doc.type === 'text')!} articleId="quick-start" />}
    <details className="dw-reference" open={referenceOpen} onToggle={event => {
      const open = event.currentTarget.open;
      setDisclosure({ hash: routeKey, open });
      if (!open && referenceTarget) {
        const params = new URLSearchParams(search); params.delete('docsReference');
        navigate({ search: params.toString(), hash: `#${id}` }, { replace: true });
      }
    }}>
      <summary>{t('article.referenceTitle')} <span lang="en" dir="ltr">English</span></summary>
      {referenceOpen && <div ref={reference}>
        <p className="dw-reference-note">{t('article.referenceNote')}</p>
        <div lang="en" dir="ltr">{children}</div>
      </div>}
    </details>
  </div>;
}
