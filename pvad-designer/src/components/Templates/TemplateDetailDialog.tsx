import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiCode, FiDatabase, FiStar, FiX } from 'react-icons/fi';
import { PageMiniature } from '@/components/Gallery/TemplateMiniPreview';
import TemplateMiniPreview from '@/components/Gallery/TemplateMiniPreview';
import { resolveTemplatePages } from '@/hooks/useTemplateLoader';
import { EXPORT_PROFILE_LABELS, exportProfilesOf, similarTemplates, templateFacts, type CatalogEntry } from '@/features/templates/catalog';
import { designerDocumentationUrl } from '@/product/productMetadata';
import { useFormatLabel, useLanguageNames } from './templateLabels';
import { useDialogFocus } from './useDialogFocus';

interface Props {
  entry: CatalogEntry;
  entries: readonly CatalogEntry[];
  favorite: boolean;
  onClose: () => void;
  onUse: (mode: 'editor' | 'code') => void;
  onToggleFavorite: () => void;
  onSelect: (entry: CatalogEntry) => void;
}

const STAGE_WIDTH = 430;

const TemplateDetailDialog: React.FC<Props> = ({ entry, entries, favorite, onClose, onUse, onToggleFavorite, onSelect }) => {
  const { t, i18n } = useTranslation('gallery');
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [pageIndex, setPageIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<{ width: number; height: number } | null>(null);
  const template = entry.template;
  const facts = templateFacts(template);
  const pages = useMemo(() => resolveTemplatePages(template, i18n.language), [template, i18n.language]);
  const similar = useMemo(() => similarTemplates(template, entries), [template, entries]);
  const formatLabel = useFormatLabel();
  const languageNames = useLanguageNames();
  useDialogFocus(dialogRef, onClose);

  useEffect(() => { setPageIndex(0); }, [template.id]);

  // Fit the page into the stage on small screens.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([item]) => setAvailable({ width: Math.floor(item.contentRect.width), height: Math.floor(item.contentRect.height) }));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const wide = facts.width > facts.height;
  const preferred = wide ? STAGE_WIDTH * 1.35 : STAGE_WIDTH;
  const fitHeight = available && available.height > 200 ? available.height * facts.width / facts.height : Infinity;
  const stageWidth = available ? Math.max(160, Math.min(preferred, available.width, fitHeight)) : preferred;
  const page = pages[Math.min(pageIndex, pages.length - 1)];
  const profiles = exportProfilesOf(template).map(profile => EXPORT_PROFILE_LABELS[profile]).join(', ');
  const presetId = `${titleId}-preset`;

  return (
    <div className="tv-dialog-root">
      <div className="tv-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} className="tv-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="tv-dialog-preview">
          {pages.length > 1 && (
            <nav className="tv-dialog-thumbs" aria-label={t('detail.pages')}>
              {pages.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={index === pageIndex ? 'is-active' : ''}
                  aria-current={index === pageIndex ? 'page' : undefined}
                  aria-label={t('detail.pageLabel', { page: index + 1, count: pages.length })}
                  onClick={() => setPageIndex(index)}
                >
                  <PageMiniature elements={item.elements} width={wide ? 74 : 56} pageWidth={facts.width} pageHeight={facts.height} direction={facts.direction} lazy />
                  <small>{index + 1}</small>
                </button>
              ))}
            </nav>
          )}
          <div className="tv-dialog-stage" ref={stageRef}>
            {page && (
              <PageMiniature
                key={`${template.id}-${pageIndex}`}
                elements={page.elements}
                width={stageWidth}
                pageWidth={facts.width}
                pageHeight={facts.height}
                direction={facts.direction}
                className="tv-page--large"
              />
            )}
            {pages.length > 1 && (
              <div className="tv-pager">
                <button type="button" aria-label={t('detail.previousPage')} disabled={pageIndex === 0} onClick={() => setPageIndex(index => index - 1)}>
                  <FiChevronLeft aria-hidden="true" />
                </button>
                <span>{t('detail.pageLabel', { page: pageIndex + 1, count: pages.length })}</span>
                <button type="button" aria-label={t('detail.nextPage')} disabled={pageIndex >= pages.length - 1} onClick={() => setPageIndex(index => index + 1)}>
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="tv-dialog-side">
          <button type="button" className="tv-icon-btn tv-dialog-close" onClick={onClose} aria-label={t('detail.close')}>
            <FiX aria-hidden="true" />
          </button>
          <div className="tv-badges">
            <span className="tv-badge">{entry.group ? t(`groups.${entry.group}`) : template.category}</span>
            {facts.direction === 'rtl' && <span className="tv-badge tv-badge--rtl">{t('card.rtl')}</span>}
          </div>
          <h2 id={titleId} dir="auto">{entry.name}</h2>
          <p dir="auto">{entry.description}</p>

          <dl className="tv-facts">
            <div><dt>{t('detail.facts.format')}</dt><dd>{formatLabel(facts)}</dd></div>
            <div><dt>{t('detail.facts.pages')}</dt><dd>{facts.pages}</dd></div>
            <div><dt>{t('detail.facts.languages')}</dt><dd>{languageNames(facts.languages)}</dd></div>
            <div><dt>{t('detail.facts.elements')}</dt><dd>{facts.elements}</dd></div>
          </dl>

          {profiles && (
            <section className="tv-preset" aria-labelledby={presetId}>
              <h3 id={presetId}>{t('detail.preset.title', { profiles })}</h3>
              <p>{t('detail.preset.body')}</p>
              <ol aria-label={t('detail.preset.stepsLabel')}>
                <li>{t('detail.preset.steps.open')}</li>
                <li>{t('detail.preset.steps.edit')}</li>
                <li>{t('detail.preset.steps.export')}</li>
                <li>{t('detail.preset.steps.check')}</li>
              </ol>
              <dl>
                <dt>{t('detail.preset.saveTerm')}</dt><dd>{t('detail.preset.saveText')}</dd>
                <dt>{t('detail.preset.exportTerm')}</dt><dd>{t('detail.preset.exportText')}</dd>
              </dl>
              <p>{t('detail.preset.caveat')}</p>
              <p>
                <a href={`${designerDocumentationUrl}/#test-files`}>{t('detail.preset.testFiles')}</a>
                {' · '}
                <Link to="/pdf/viewer">{t('detail.preset.signing')}</Link>
              </p>
            </section>
          )}

          <section className="tv-fields" aria-label={t('detail.formFields', { count: facts.formFields.length })}>
            <h3><FiDatabase aria-hidden="true" />{facts.formFields.length > 0 ? t('detail.formFields', { count: facts.formFields.length }) : t('detail.noFormFields')}</h3>
            {facts.formFields.length > 0 && (
              <ul>
                {facts.formFields.slice(0, 6).map((field, index) => (
                  <li key={`${field.name}-${index}`}>
                    <code>{field.name}</code>
                    <small>{t(`detail.fieldTypes.${field.type}`, { defaultValue: field.type })}{field.required ? ` · ${t('detail.required')}` : ''}</small>
                  </li>
                ))}
                {facts.formFields.length > 6 && <li className="tv-fields-more">{t('detail.moreFields', { count: facts.formFields.length - 6 })}</li>}
              </ul>
            )}
          </section>

          <div className="tv-dialog-actions">
            <button type="button" className="tv-btn tv-btn--primary tv-btn--lg" data-autofocus onClick={() => onUse('editor')}>
              {t('detail.use')}<FiArrowRight aria-hidden="true" />
            </button>
            <div className="tv-dialog-actions-row">
              <button type="button" className={`tv-btn${favorite ? ' is-on' : ''}`} aria-pressed={favorite} onClick={onToggleFavorite}>
                <FiStar aria-hidden="true" />{favorite ? t('detail.favorited') : t('detail.favorite')}
              </button>
              <button type="button" className="tv-btn" onClick={() => onUse('code')}>
                <FiCode aria-hidden="true" />{t('detail.openCode')}
              </button>
            </div>
          </div>

          {similar.length > 0 && (
            <section className="tv-similar">
              <h3>{t('detail.similar')}</h3>
              <div>
                {similar.map(item => (
                  <button key={item.template.id} type="button" onClick={() => onSelect(item)} title={item.name} aria-label={t('card.previewOf', { name: item.name })}>
                    <TemplateMiniPreview template={item.template} width={templateFacts(item.template).width > templateFacts(item.template).height ? 84 : 60} lazy />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplateDetailDialog;
