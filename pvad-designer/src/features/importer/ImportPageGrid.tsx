import React, { useEffect, useRef, useState } from 'react';
import { Document, Page } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { configurePdfWorker } from '@/features/pdf-viewer/pdfWorker';

configurePdfWorker();

/** A page thumbnail that renders once it is near the visible area. */
const PageThumb: React.FC<{ pageNumber: number; width: number }> = ({ pageNumber, width }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined' || pageNumber <= 12);
  useEffect(() => {
    if (visible || !ref.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '300px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);
  return (
    <span ref={ref} className="imp-thumb" style={{ width, minHeight: Math.round(width * 1.3) }}>
      {visible && <Page pageNumber={pageNumber} width={width} renderTextLayer={false} renderAnnotationLayer={false} loading="" />}
    </span>
  );
};

export interface ImportPageGridProps {
  file: File;
  pageCount: number;
  selected: ReadonlySet<number>;
  scanPages: ReadonlySet<number>;
  onLoaded: (document: PDFDocumentProxy) => void;
  onFailure: (kind: 'damaged' | 'password', message: string) => void;
  onToggle: (pageNumber: number) => void;
  labels: { reading: string; damaged: string; scan: string; page: (pageNumber: number) => string };
}

/** Thumbnails of every page with a checkbox, read in the browser with pdf.js. */
const ImportPageGrid: React.FC<ImportPageGridProps> = ({ file, pageCount, selected, scanPages, onLoaded, onFailure, onToggle, labels }) => (
  <Document
    file={file}
    onLoadSuccess={onLoaded}
    onLoadError={error => onFailure('damaged', error.message)}
    onPassword={() => onFailure('password', '')}
    loading={<p className="imp-muted">{labels.reading}</p>}
    error={<p className="imp-muted">{labels.damaged}</p>}
    className="imp-page-grid"
  >
    {Array.from({ length: pageCount }, (_, index) => {
      const pageNumber = index + 1;
      const isSelected = selected.has(pageNumber);
      return (
        <label key={pageNumber} className={isSelected ? 'imp-page is-selected' : 'imp-page'}>
          <input type="checkbox" checked={isSelected} onChange={() => onToggle(pageNumber)} aria-label={labels.page(pageNumber)} />
          <PageThumb pageNumber={pageNumber} width={96} />
          {scanPages.has(pageNumber) && <span className="imp-tag">{labels.scan}</span>}
          <small>{pageNumber}</small>
        </label>
      );
    })}
  </Document>
);

export default ImportPageGrid;
