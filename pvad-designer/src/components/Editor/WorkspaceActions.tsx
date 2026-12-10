import { useTranslation } from 'react-i18next';
import { FiChevronDown, FiDownload } from 'react-icons/fi';

export type WorkspaceView = 'editor' | 'preview' | 'code';
/** View switch plus the export for the current output mode: a direct download and a menu arrow for other formats. */
export function WorkspaceActions({ view, onView, canDesign, canCode, canExport, onExport, exporting, switching, mode = 'pdf', onMoreFormats }: {
  view: WorkspaceView; onView: (view: WorkspaceView) => void;
  canDesign: boolean; canCode: boolean; canExport: boolean; onExport: () => void; exporting: boolean; switching: boolean;
  mode?: 'pdf' | 'word'; onMoreFormats?: () => void;
}) {
  const { t } = useTranslation('editor');
  return <div className="editor-workspace-actions">
    <div className="editor-view-switch" role="group" aria-label={t('topbar.workspaceViews')}>
      {(['editor', 'preview', 'code'] as const).filter(value => value !== 'code' || canCode).map(value => (
        <button type="button" key={value} aria-pressed={view === value} disabled={switching || (value === 'editor' && !canDesign)}
          onClick={() => onView(value)}>{t(value === 'editor' ? 'topbar.designView' : value === 'preview' ? 'topbar.preview' : 'topbar.codeView')}</button>
      ))}
    </div>
    {canExport && <div className="editor-export-split">
      <button type="button" className="editor-primary-button" disabled={exporting || switching} onClick={onExport}>
        <FiDownload aria-hidden="true" />{t(mode === 'word'
          ? exporting ? 'topbar.exportingWord' : 'topbar.exportWord'
          : exporting ? 'topbar.exportingPdf' : 'topbar.exportPdf')}
      </button>
      {onMoreFormats && <button type="button" className="editor-export-more" aria-label={t('topbar.moreFormats')}
        title={t('topbar.moreFormats')} disabled={exporting || switching} onClick={onMoreFormats}><FiChevronDown aria-hidden="true" /></button>}
    </div>}
  </div>;
}
