import { useTranslation } from 'react-i18next';
import { FiDownload } from 'react-icons/fi';

export type WorkspaceView = 'editor' | 'preview' | 'code';
export function WorkspaceActions({ view, onView, canDesign, canCode, canExport, onExport, exporting, switching }: {
  view: WorkspaceView; onView: (view: WorkspaceView) => void;
  canDesign: boolean; canCode: boolean; canExport: boolean; onExport: () => void; exporting: boolean; switching: boolean;
}) {
  const { t } = useTranslation('editor');
  return <div className="editor-workspace-actions">
    <div className="editor-view-switch" role="group" aria-label={t('topbar.workspaceViews')}>
      {(['editor', 'preview', 'code'] as const).filter(value => value !== 'code' || canCode).map(value => (
        <button type="button" key={value} aria-pressed={view === value} disabled={switching || (value === 'editor' && !canDesign)}
          onClick={() => onView(value)}>{t(value === 'editor' ? 'topbar.designView' : value === 'preview' ? 'topbar.preview' : 'topbar.codeView')}</button>
      ))}
    </div>
    {canExport && <button type="button" className="editor-primary-button" disabled={exporting || switching} onClick={onExport}>
      <FiDownload aria-hidden="true" />{t(exporting ? 'topbar.exportingPdf' : 'topbar.exportPdf')}
    </button>}
  </div>;
}
