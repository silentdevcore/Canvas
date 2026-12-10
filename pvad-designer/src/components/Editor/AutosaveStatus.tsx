import { useTranslation } from 'react-i18next';
import type { AutosaveState } from '@/hooks/useDesignerTemplateAutosave';

/**
 * Save state for the workspace toolbar: optional "Auto-save" switch, the state as plain
 * text (only the word is a status region, so "Saved" stays exact), the last save time and,
 * when needed, a Save/Retry button. Rendered as siblings so toolbar ordering rules apply.
 */
export function AutosaveStatus({ state, message, automatic, onAutomaticChange, savedAt, onSave, showSwitch }: {
  state: AutosaveState; message: string; automatic: boolean;
  onAutomaticChange?: (enabled: boolean) => void; savedAt: Date | null; onSave?: () => void; showSwitch: boolean;
}) {
  const { t, i18n } = useTranslation('editor');
  return <>
    {showSwitch && onAutomaticChange && <button type="button" role="switch" aria-checked={automatic} className="editor-autosave-switch"
      title={t('topbar.autosaveHint')} onClick={() => onAutomaticChange(!automatic)}>
      <span className="editor-autosave-track" aria-hidden="true"><span /></span>
      <span className="editor-toolbar-label">{t('topbar.autosave')}</span>
    </button>}
    {state !== 'idle' && (
      <div className={`editor-save-status is-${state}`} role="status" aria-live="polite" title={message}>
        <span aria-hidden="true" />
        <span className="editor-toolbar-label">{state === 'saved' ? t('topbar.statusSaved')
          : state === 'changed' ? t('topbar.statusChanged')
          : state === 'saving' ? t('topbar.statusSaving') : message}</span>
      </div>
    )}
    {state === 'saved' && savedAt && <time className="editor-save-time" dateTime={savedAt.toISOString()}>
      · {new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(savedAt)}
    </time>}
    {onSave && (state === 'failed' || state === 'offline' || (!automatic && state === 'changed')) && (
      <button type="button" className="editor-save-button" aria-keyshortcuts="Control+S Meta+S" onClick={onSave}>
        {state === 'changed' ? t('topbar.save') : t('topbar.retrySave')}
        {state === 'changed' && <kbd aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘S' : 'Ctrl+S'}</kbd>}
      </button>
    )}
  </>;
}
