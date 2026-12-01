import type { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { FiZoomIn, FiZoomOut } from 'react-icons/fi';

/** Page zoom: optional "Fit page" toggle, zoom out, current percentage, zoom in. */
export function ZoomControls({ zoomLevel, setZoomLevel, fitPage, onFit, min = 0.25, max = 2, step = 0.25, onReset, labels }: {
  zoomLevel: number;
  setZoomLevel: Dispatch<SetStateAction<number>>;
  fitPage?: boolean;
  onFit?: () => void;
  min?: number;
  max?: number;
  step?: number;
  /** Makes the percentage a button that restores 100 %. */
  onReset?: () => void;
  labels?: { zoomIn: string; zoomOut: string; reset?: string };
}) {
  const { t } = useTranslation('editor');
  return <div className="editor-stage-zoom">
    {onFit && <button type="button" className="editor-fit-page" aria-pressed={Boolean(fitPage)} onClick={onFit}>{t('canvasStage.fitPage')}</button>}
    <button
      type="button"
      className="editor-zoom-btn"
      title={labels?.zoomOut ?? t('canvasStage.zoomOut')}
      aria-label={labels?.zoomOut ?? t('canvasStage.zoomOut')}
      disabled={zoomLevel <= min}
      onClick={() => setZoomLevel(z => Math.max(min, parseFloat((z - step).toFixed(2))))}
    >
      <FiZoomOut aria-hidden="true" />
    </button>
    {onReset
      ? <button type="button" className="editor-zoom-value" onClick={onReset} title={labels?.reset} aria-label={labels?.reset ? `${labels.reset} (${Math.round(zoomLevel * 100)}%)` : undefined}>{Math.round(zoomLevel * 100)}%</button>
      : <span>{Math.round(zoomLevel * 100)}%</span>}
    <button
      type="button"
      className="editor-zoom-btn"
      title={labels?.zoomIn ?? t('canvasStage.zoomIn')}
      aria-label={labels?.zoomIn ?? t('canvasStage.zoomIn')}
      disabled={zoomLevel >= max}
      onClick={() => setZoomLevel(z => Math.min(max, parseFloat((z + step).toFixed(2))))}
    >
      <FiZoomIn aria-hidden="true" />
    </button>
  </div>;
}
