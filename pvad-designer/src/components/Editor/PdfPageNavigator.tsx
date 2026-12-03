import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiArrowDown, FiArrowUp, FiCopy, FiPlus, FiScissors, FiTrash2 } from 'react-icons/fi';
import type { Page } from '@/types';

function PageMiniature({ render, style }: { render: () => ReactNode; style: CSSProperties }) {
  const node = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = node.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => setVisible(entries.some(entry => entry.isIntersecting)),
      { root: element.closest('.editor-panel'), rootMargin: '200px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div aria-hidden="true" ref={element => { node.current = element; element?.setAttribute('inert', ''); }}
    className="editor-page-miniature-content" style={style}>{visible ? render() : null}</div>;
}

export function PdfPageNavigator({ pages, current, layout, preview, onSelect, onAdd, onDuplicate, onDelete, onMove, onExtract, extracting }: {
  pages: Page[]; current: number;
  layout: (page: Page) => { width: number; height: number; backgroundColor?: string; backgroundImage?: string; backgroundImageFit?: string };
  preview: (page: Page, index: number) => ReactNode;
  onSelect: (index: number) => void; onAdd: () => void; onDuplicate: (index: number) => void;
  onDelete: (index: number) => void; onMove: (from: number, to: number) => void;
  onExtract?: (index: number) => void; extracting: number | null;
}) {
  const { t } = useTranslation('editor');
  const root = useRef<HTMLDivElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  useEffect(() => {
    // Reveal the active page inside the left panel, without scrolling the app.
    const panel = root.current?.closest('.editor-panel');
    const selected = root.current?.querySelector('.is-active');
    if (!panel || !selected) return;
    const bounds = panel.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.bottom > bounds.bottom) panel.scrollTop += item.bottom - bounds.bottom + 8;
    else {
      const top = Math.max(bounds.top, panel.querySelector('.editor-tool-mode')?.getBoundingClientRect().bottom ?? bounds.top) + 8;
      if (item.top < top) panel.scrollTop += item.top - top;
    }
  }, [current, pages.length]);

  return <div className="editor-pages-panel" ref={root}>
    <button type="button" className="editor-pages-add" title={t('pagePanel.addPage')} onClick={onAdd}><FiPlus aria-hidden="true" />{t('pagePanel.addPage')}</button>
    {pages.map((page, index) => {
      const settings = layout(page);
      const scale = Math.min(144 / settings.width, 170 / settings.height);
      return <section key={page.id} data-page-id={page.id}
        className={`editor-page-thumb editor-sidebar-page${current === index ? ' is-active' : ''}`}
        draggable onDragStart={event => { setDragId(page.id); event.dataTransfer.setData('application/x-pvad-page', page.id); event.dataTransfer.effectAllowed = 'move'; }}
        onDragOver={event => { if (dragId) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } }}
        onDrop={event => {
          if (!dragId) return;
          event.preventDefault(); event.stopPropagation();
          const from = pages.findIndex(item => item.id === dragId);
          if (from >= 0 && from !== index) onMove(from, index);
          setDragId(null);
        }} onDragEnd={() => setDragId(null)}>
        <div className="editor-page-miniature" style={{ width: settings.width * scale, height: settings.height * scale }}>
          <PageMiniature render={() => preview(page, index)} style={{ width: settings.width, height: settings.height,
            backgroundColor: settings.backgroundColor ?? '#fff', transform: `scale(${scale})`,
            ...(settings.backgroundImage ? { backgroundImage: `url(${settings.backgroundImage})`, backgroundPosition: 'center',
              backgroundRepeat: settings.backgroundImageFit === 'tile' ? 'repeat' : 'no-repeat',
              backgroundSize: settings.backgroundImageFit === 'fill' ? '100% 100%' : settings.backgroundImageFit === 'tile' ? 'auto' : settings.backgroundImageFit } : {}) }} />
          <button type="button" className="editor-page-thumb-btn" title={t('pagePanel.pageTitle', { number: index + 1 })}
            aria-current={current === index ? 'page' : undefined} onClick={() => onSelect(index)} />
        </div>
        <span className="editor-page-thumb-num">{t('pagePanel.pageTitle', { number: index + 1 })}</span>
        <div className="editor-page-thumb-actions">
          <button type="button" title={t('pagePanel.moveUp')} disabled={index === 0} onClick={() => onMove(index, index - 1)}><FiArrowUp /></button>
          <button type="button" title={t('pagePanel.moveDown')} disabled={index === pages.length - 1} onClick={() => onMove(index, index + 1)}><FiArrowDown /></button>
          <button type="button" title={t('pagePanel.duplicatePage')} onClick={() => onDuplicate(index)}><FiCopy /></button>
          {onExtract && <button type="button" title={t('pagePanel.extractPageToJson')} disabled={extracting === index} onClick={() => onExtract(index)}><FiScissors /></button>}
          <button type="button" title={t('pagePanel.deletePage')} disabled={pages.length < 2} onClick={() => {
            if (window.confirm(t('pagePanel.deletePageConfirm', { number: index + 1 }))) onDelete(index);
          }}><FiTrash2 /></button>
        </div>
      </section>;
    })}
  </div>;
}
