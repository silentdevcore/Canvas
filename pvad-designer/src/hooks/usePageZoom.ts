import { Dispatch, RefObject, SetStateAction, useCallback, useEffect, useState } from 'react';

/** Zoom changes presentation only; document dimensions and pointer coordinates remain unscaled. */
export function usePageZoom(viewportRef: RefObject<HTMLDivElement>, width: number, height: number, enabled: boolean) {
  const [zoomLevel, updateZoom] = useState(1);
  const [fitPage, setFitPage] = useState(true);
  const setZoomLevel: Dispatch<SetStateAction<number>> = useCallback(value => {
    setFitPage(false);
    updateZoom(value);
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!enabled || !fitPage || !viewport) return;
    const desktop = window.matchMedia('(min-width: 1025px)');
    const sync = () => {
      if (!desktop.matches || width <= 0 || height <= 0) return;
      const content = viewport.firstElementChild;
      if (!content) return;
      const style = getComputedStyle(content);
      const availableWidth = viewport.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0') - 4;
      const availableHeight = viewport.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0') - 4;
      if (availableWidth <= 0 || availableHeight <= 0) return;
      updateZoom(Math.max(0.01, Math.min(2, availableWidth / width, availableHeight / height)));
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
    };
    sync();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    observer?.observe(viewport);
    window.addEventListener('resize', sync);
    desktop.addEventListener('change', sync);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', sync);
      desktop.removeEventListener('change', sync);
    };
  }, [viewportRef, width, height, enabled, fitPage]);

  return { zoomLevel, setZoomLevel, fitPage, fitToPage: () => setFitPage(true) };
}
