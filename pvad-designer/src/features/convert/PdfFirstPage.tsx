import React from 'react';
import { Document, Page } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { configurePdfWorker } from '@/features/pdf-viewer/pdfWorker';

configurePdfWorker();

/** First page of a generated PDF, plus its page count. */
const PdfFirstPage: React.FC<{ blob: Blob; width: number; onPages?: (count: number) => void }> = ({ blob, width, onPages }) => (
  <Document file={blob} onLoadSuccess={(document: PDFDocumentProxy) => onPages?.(document.numPages)} loading="" error="">
    <Page pageNumber={1} width={width} renderTextLayer={false} renderAnnotationLayer={false} loading="" />
  </Document>
);

export default PdfFirstPage;
