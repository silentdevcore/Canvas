import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertTriangle, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import type { PageSettings, SimpleElement } from '@/types';
import { boundingBox, type AutoPlacement, type Box } from '@/utils/contentInsertion';
import type { ContentMeta } from '@/utils/contentMeta';
import { ContentReadablePreview } from './ContentThumbnail';
import { contentSummary } from './contentSummary';

export type PlacementMode = 'auto' | 'center';
export interface InsertOptions { elements?: SimpleElement[]; placement: PlacementMode | 'newPage' }
export interface ContentGhost { box: Box; label: string }

interface Props {
  meta: ContentMeta;
  documentMode: 'pdf' | 'word';
  currentPage: number;
  pageSettings: PageSettings;
  anchor: HTMLElement | null;
  placementMode: PlacementMode;
  onPlacementModeChange: (mode: PlacementMode) => void;
  planPlacement: (size: { width: number; height: number }) => AutoPlacement;
  anchorLabel: (id: string) => string;
  onGhost: (ghost: ContentGhost | null) => void;
  onInsert: (options: InsertOptions) => void;
  onClose: () => void;
}

const CARD_WIDTH = 340;

export default function ContentDetailCard({
  meta, documentMode, currentPage, pageSettings, anchor, placementMode, onPlacementModeChange,
  planPlacement, anchorLabel, onGhost, onInsert, onClose,
}: Props) {
  const { t, i18n } = useTranslation('editor');
  const titleId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const [customFields, setCustomFields] = useState(() => [1, 2, 3].map(number => t('contentLibrary.newField', { number })));
  const entry = meta.entry;
  const title = t(`contentLibrary.items.${entry.titleKey}.title`);
  const rtl = i18n.dir() === 'rtl';

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useLayoutEffect(() => {
    if (!anchor) return undefined;
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      // The panel was collapsed or replaced: the card belongs to it and closes too.
      if (rect.width === 0) { onCloseRef.current(); return; }
      const left = rtl ? Math.max(8, rect.left - CARD_WIDTH - 8) : Math.min(window.innerWidth - CARD_WIDTH - 8, rect.right + 8);
      const top = Math.max(8, rect.top + 8);
      setPosition({ left, top, maxHeight: window.innerHeight - top - 16 });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(anchor);
    window.addEventListener('resize', place);
    return () => { observer.disconnect(); window.removeEventListener('resize', place); };
  }, [anchor, rtl]);

  const placed = position !== null;
  // Focus once the card is positioned; a hidden card cannot take focus.
  useEffect(() => { if (placed) cardRef.current?.focus(); }, [entry.id, placed]);

  const elements = useMemo(
    () => entry.configurable ? entry.buildElements?.({ fieldLabels: customFields.filter(value => value.trim()) }) ?? [] : meta.elements,
    [customFields, entry, meta.elements],
  );
  const size = useMemo(() => {
    if (entry.kind === 'pageKit') return meta.size;
    const box = boundingBox(elements);
    return { width: box.width, height: box.height };
  }, [elements, entry.kind, meta.size]);
  const plan = entry.kind === 'block' && elements.length > 0 ? planPlacement(size) : null;

  const ghost: ContentGhost | null = useMemo(() => {
    if (entry.kind !== 'block' || !plan) return null;
    if (placementMode === 'center') {
      return { box: { x: Math.max(0, (pageSettings.width - size.width) / 2), y: Math.max(0, (pageSettings.height - size.height) / 2), width: size.width, height: size.height }, label: title };
    }
    return plan.fits ? { box: { x: plan.x, y: plan.y, width: plan.width, height: plan.height }, label: title } : null;
  }, [entry.kind, pageSettings.height, pageSettings.width, placementMode, plan, size.height, size.width, title]);
  const ghostKey = ghost ? `${ghost.box.x}:${ghost.box.y}:${ghost.box.width}:${ghost.box.height}:${ghost.label}` : '';
  const onGhostRef = useRef(onGhost);
  onGhostRef.current = onGhost;
  useEffect(() => {
    onGhostRef.current(ghost);
    // The key captures every value of the ghost.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghostKey]);
  useEffect(() => () => onGhostRef.current(null), []);

  const where = (() => {
    if (!plan) return null;
    if (placementMode === 'center') return t('contentLibrary.detail.inCenter', { page: currentPage });
    if (!plan.fits) return null;
    if (plan.anchor === 'top' || !plan.anchorId) return t('contentLibrary.detail.atTop', { page: currentPage });
    return t('contentLibrary.detail.below', { name: anchorLabel(plan.anchorId), page: currentPage });
  })();
  const full = Boolean(plan && placementMode === 'auto' && !plan.fits);
  const scaledPercent = plan && placementMode === 'auto' && plan.scale < 0.999 ? Math.round(plan.scale * 100) : null;
  const pageKitScaled = entry.kind === 'pageKit'
    && (Math.abs(meta.size.width - pageSettings.width) > 2 || Math.abs(meta.size.height - pageSettings.height) > 2);
  const noFields = Boolean(entry.configurable && customFields.every(value => !value.trim()));
  const insert = (placement: InsertOptions['placement']) => onInsert({ elements: entry.configurable ? elements : undefined, placement });

  const contains = contentSummary(meta, t, 4);
  const wordText = t(`contentLibrary.word.${meta.word}`);

  const card = (
    <section ref={cardRef} className="editor-content-detail" role="dialog" aria-modal="false" aria-labelledby={titleId} tabIndex={-1}
      dir={rtl ? 'rtl' : 'ltr'}
      style={position ? { left: position.left, top: position.top, maxHeight: position.maxHeight, width: CARD_WIDTH } : { visibility: 'hidden' }}
      onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !full && !noFields) { event.preventDefault(); insert(placementMode); }
      }}>
      <header className="editor-content-detail-header">
        <strong id={titleId}>{title}</strong>
        <span className={`editor-content-kind ${entry.kind === 'pageKit' ? 'is-page' : ''}`}>
          {entry.kind === 'pageKit' ? t('contentLibrary.pages', { count: meta.pageCount }) : t('contentLibrary.kinds.block')}
        </span>
        <button type="button" className="editor-content-detail-close" onClick={onClose} aria-label={t('contentLibrary.close')} title={t('contentLibrary.close')}><FiX /></button>
      </header>
      <div className="editor-content-detail-body">
        <div className="editor-content-detail-preview"><ContentReadablePreview meta={{ ...meta, elements, size }} width={CARD_WIDTH - 60} /></div>
        <p>{t(`contentLibrary.items.${entry.descriptionKey}`)}</p>
        <dl className="editor-content-detail-facts">
          {entry.kind === 'pageKit' ? <>
            <dt>{t('contentLibrary.detail.format')}</dt>
            <dd>{meta.format === 'custom' ? t('contentLibrary.formats.custom', { width: meta.size.width, height: meta.size.height }) : t(`contentLibrary.formats.${meta.format}`)}</dd>
          </> : <>
            <dt>{t('contentLibrary.detail.size')}</dt><dd>{Math.round(size.width)} × {Math.round(size.height)} px</dd>
          </>}
          {contains && <><dt>{t('contentLibrary.detail.contains')}</dt><dd>{contains}</dd></>}
          {meta.dataFields.length > 0 && <><dt>{t('contentLibrary.detail.data')}</dt><dd className="editor-content-detail-data">{meta.dataFields.join(', ')}</dd></>}
          <dt>Word</dt><dd className={`is-word-${meta.word}`}>{meta.word === 'native' ? '✓ ' : '≈ '}{wordText}</dd>
        </dl>

        {entry.configurable && (
          <div className="editor-library-custom-fields">
            <strong>{t('contentLibrary.fieldLabels')}</strong>
            {customFields.map((label, index) => (
              <label key={index}>
                <input value={label} onChange={event => setCustomFields(values => values.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} aria-label={t('contentLibrary.fieldNumber', { number: index + 1 })} />
                <button type="button" onClick={() => setCustomFields(values => values.filter((_, itemIndex) => itemIndex !== index))} title={t('contentLibrary.removeField')} aria-label={t('contentLibrary.removeField')}><FiTrash2 /></button>
              </label>
            ))}
            <button type="button" className="editor-library-add-field" onClick={() => setCustomFields(values => [...values, t('contentLibrary.newField', { number: values.length + 1 })])}><FiPlus />{t('contentLibrary.addField')}</button>
          </div>
        )}

        {entry.kind === 'block' ? (
          <div className="editor-content-placement">
            <span className="editor-content-placement-label" id={`${titleId}-placement`}>{t('contentLibrary.detail.placement')}</span>
            <div className="editor-content-segment" role="radiogroup" aria-labelledby={`${titleId}-placement`}>
              {(['auto', 'center'] as const).map(mode => (
                <button key={mode} type="button" role="radio" aria-checked={placementMode === mode} className={placementMode === mode ? 'is-active' : ''}
                  onClick={() => onPlacementModeChange(mode)}>{t(`contentLibrary.detail.${mode}`)}</button>
              ))}
            </div>
            {where && <p className="editor-content-where" role="status"><span aria-hidden="true" className="editor-content-where-mark" />{where}</p>}
            {scaledPercent !== null && !full && <p className="editor-content-note">{t('contentLibrary.detail.scaledDown', { percent: scaledPercent })}</p>}
            {full && (
              <div className="editor-content-full" role="status">
                <p><FiAlertTriangle aria-hidden="true" /> {t('contentLibrary.detail.full', { page: currentPage })}</p>
                <div>
                  <button type="button" className="modal-confirm-btn" disabled={noFields} onClick={() => insert('newPage')}>{t('contentLibrary.detail.newPage')}</button>
                  <button type="button" className="modal-cancel-btn" disabled={noFields} onClick={() => insert('center')}>{t('contentLibrary.detail.centerAnyway')}</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="editor-content-placement">
            <p className="editor-content-where" role="status">{t('contentLibrary.detail.afterPage', { page: currentPage })}</p>
            {pageKitScaled && <p className="editor-content-note">{t('contentLibrary.scalingNote')}</p>}
          </div>
        )}
      </div>
      <footer className="editor-content-detail-footer">
        <button className="modal-cancel-btn" type="button" onClick={onClose}>{t('contentLibrary.cancel')}</button>
        <button className="modal-confirm-btn" type="button" disabled={full || noFields} onClick={() => insert(entry.kind === 'block' ? placementMode : 'auto')}>
          {t('contentLibrary.insert')}
        </button>
      </footer>
      {documentMode === 'word' && meta.word !== 'native' && <span className="editor-sr-only">{t('contentLibrary.word.marker')}</span>}
    </section>
  );
  return createPortal(card, document.body);
}
