import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Page } from '@/types';

/** Shown during a page-template drag; the library stays mounted so the native drag remains alive. */
export function PageTemplateInsertion({ pages, onInsert }: { pages: Page[]; onInsert: (index: number) => void }) {
  const { t } = useTranslation('editor');
  const [over, setOver] = useState<number | null>(null);
  return <div className="editor-page-template-targets" aria-label={t('contentLibrary.pageInsertion')}>
    <strong>{t('contentLibrary.pageInsertion')}</strong>
    {Array.from({ length: pages.length + 1 }, (_, index) => <Fragment key={index}>
      <div className={`editor-page-insertion-slot${over === index ? ' is-over' : ''}`}
        data-insertion-index={index}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes('application/x-pvad-content-block')) return;
          event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'copy'; setOver(index);
        }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null); }}
        onDrop={event => {
          if (!event.dataTransfer.types.includes('application/x-pvad-content-block')) return;
          event.preventDefault(); event.stopPropagation(); setOver(null); onInsert(index);
        }}>
        {t('contentLibrary.insertAtPage', { number: index + 1 })}
      </div>
      {index < pages.length && <span className="editor-page-insertion-page">{t('pagePanel.pageTitle', { number: index + 1 })}</span>}
    </Fragment>)}
  </div>;
}
