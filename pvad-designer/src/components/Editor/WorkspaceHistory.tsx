import { useTranslation } from 'react-i18next';
import { FiClock } from 'react-icons/fi';
import { useEditorStore } from '@/store';

/** Snapshot history stays in this editing session; published versions are separate. */
export function WorkspaceHistory({ disabled = false }: { disabled?: boolean }) {
  const { t } = useTranslation('editor');
  const undo = useEditorStore(state => state.undoStack);
  const redo = useEditorStore(state => state.redoStack);
  const entries = [...undo, ...[...redo].reverse()];
  return <details className="editor-workspace-history" onKeyDown={event => {
    if (event.key === 'Escape' && event.currentTarget.open) { event.stopPropagation(); event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false; }}>
    <summary><FiClock aria-hidden="true" /><span className="editor-toolbar-label">{t('workspaceHistory.title')}</span></summary>
    <div className="editor-workspace-history-list">
      <p>{t('workspaceHistory.localOnly')}</p>
      <ol aria-label={t('workspaceHistory.steps')}>
        {[undefined, ...entries].map((entry, index) => <li key={index}>
          <button type="button" disabled={disabled} aria-disabled={disabled || index === undo.length} aria-current={index === undo.length ? 'step' : undefined}
            onClick={() => useEditorStore.getState().goToHistory(index)}>
            <span>{index}. {entry ? t(entry.label ?? 'historyActions.editElement', { defaultValue: t('historyActions.editElement') }) : t('workspaceHistory.start')}</span>
            {index === undo.length && <small>{t('workspaceHistory.current')}</small>}
          </button>
        </li>)}
      </ol>
    </div>
  </details>;
}
