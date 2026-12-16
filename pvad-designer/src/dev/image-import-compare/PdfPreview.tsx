import { useEffect, useRef, useState } from 'react';
import { Document, Page } from 'react-pdf';
import { configurePdfWorker } from '@/features/pdf-viewer/pdfWorker';

configurePdfWorker();

export default function PdfPreview({ url, label }: { url: string; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(500);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(120, Math.floor(entry.contentRect.width) - 32)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={container} className="ic-pdf" aria-label={`${label} – PDF-Ergebnis`}>
    {error && <p role="alert">Die PDF-Vorschau konnte nicht angezeigt werden: {error}. Du kannst die PDF herunterladen.</p>}
    <Document file={url} onLoadSuccess={pdf => { setPages(pdf.numPages); setError(''); }} onLoadError={failure => setError(failure.message)}
      loading={<p>PDF wird angezeigt …</p>} error="">
      {Array.from({ length: pages }, (_, i) => <Page key={i} pageNumber={i + 1} width={width} renderTextLayer={false} renderAnnotationLayer={false} loading="" />)}
    </Document>
  </div>;
}
