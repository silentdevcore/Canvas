import { useTranslation } from 'react-i18next';
import { paperFormat } from '@/utils/pagePresets';
import { toDisplay } from '@/utils/units';

export function PdfStatusBar({ current, total, width, height, unit }: {
  current: number; total: number; width: number; height: number; unit: string;
}) {
  const { t, i18n } = useTranslation('editor');
  const format = paperFormat(width, height);
  const name = format === 'Presentation 16:9' ? t('statusBar.presentation', { ratio: '16:9' })
    : format === 'Presentation 4:3' ? t('statusBar.presentation', { ratio: '4:3' })
    : format === 'Social Square' ? t('statusBar.squareFormat') : format ?? t('canvasStage.customSize');
  const orientation = Math.abs(width - height) < 0.01 ? t('statusBar.square')
    : t(width > height ? 'pageSettings.paper.landscape' : 'pageSettings.paper.portrait');
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
  return <footer className="editor-pdf-statusbar" role="status" aria-live="polite" aria-atomic="true">
    <span>{t('statusBar.pageOfTotal', { current: total ? current + 1 : 0, total })}</span>
    <span className="editor-pdf-statusbar-format">
      <span>{name}</span>
      {!format && <span dir="ltr">{number.format(toDisplay(width, unit))} × {number.format(toDisplay(height, unit))} {unit}</span>}
      <span aria-hidden="true">·</span>
      <span>{orientation}</span>
    </span>
  </footer>;
}
