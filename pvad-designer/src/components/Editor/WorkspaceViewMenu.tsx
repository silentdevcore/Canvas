import { useTranslation } from 'react-i18next';
import { LEFT_PANELS, type WorkspacePanels } from '@/hooks/useWorkspacePanels';

export function WorkspaceViewMenu({ visible, onToggle, onReset, smartSnapping, onToggleSnapping, focusMode = false }: {
  visible: WorkspacePanels['visible'];
  focusMode?: boolean;
  smartSnapping: boolean; onToggleSnapping: () => void;
  onToggle: (panel: keyof WorkspacePanels['visible']) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation('editor');
  return <details className="editor-view-menu" onKeyDown={event => {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.stopPropagation();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
  }}>
    <summary>{t('workspacePanels.view')}</summary>
    <div className="editor-view-menu-options">
      {[...LEFT_PANELS, 'properties' as const, 'guides' as const].map(panel => <label key={panel}>
        <input type="checkbox" disabled={focusMode} checked={visible[panel]} onChange={() => onToggle(panel)} />
        {t(`workspacePanels.${panel}`)}
      </label>)}
      <label><input type="checkbox" checked={smartSnapping} onChange={onToggleSnapping} />{t('guides.smartSnapping')}</label>
      <button type="button" disabled={focusMode} onClick={onReset}>{t('workspacePanels.reset')}</button>
    </div>
  </details>;
}
