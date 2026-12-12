import { useEffect, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FiArrowDown, FiArrowUp, FiCheck, FiCopy, FiCornerDownRight, FiEye, FiEyeOff, FiFolderMinus, FiFolderPlus, FiLock, FiTrash2, FiUnlock,
} from 'react-icons/fi';
import type { LayerAction } from '@/utils/layerOperations';
import type { LayerNode } from '@/utils/layerTree';

/** Icon-only action with its name kept for tooltips and assistive technology. */
function IconAction({ label, icon: Icon, onClick, disabled, pressed, danger }: {
  label: string; icon: ComponentType<{ 'aria-hidden'?: boolean | 'true' }>; onClick: () => void;
  disabled?: boolean; pressed?: boolean; danger?: boolean;
}) {
  return <button type="button" className={`editor-layer-icon-action${danger ? ' is-danger' : ''}`} aria-label={label} title={label}
    aria-pressed={pressed} disabled={disabled} onClick={onClick}><Icon aria-hidden="true" /></button>;
}

export function LayerGroupActions({ ids, target, groups, onAction }: {
  ids: string[];
  target?: { id: string; group?: Extract<LayerNode, { kind: 'group' }> };
  groups: { id: string; name: string }[];
  onAction: (action: LayerAction) => void;
}) {
  const { t } = useTranslation('editor');
  const [name, setName] = useState(t('layerGroups.defaultName'));
  const [parent, setParent] = useState('');
  const [percent, setPercent] = useState(100); const [degrees, setDegrees] = useState(0);
  const [dx, setDx] = useState(10); const [dy, setDy] = useState(0);
  useEffect(() => { setName(target?.group?.name ?? t('layerGroups.defaultName')); setParent(''); }, [target?.id, target?.group?.name, t]);
  const group = target?.group;
  const canGroup = ids.length >= 2 && !group;
  return <div className="editor-layer-group-actions" role="group" aria-label={t('layerGroups.actions')}>
    <div className="editor-layer-toolbar">
      <IconAction label={t('layerGroups.group')} icon={FiFolderPlus} disabled={!canGroup} onClick={() => onAction({ type: 'group', ids, name })} />
      <IconAction label={t('layerGroups.ungroup')} icon={FiFolderMinus} disabled={!group} onClick={() => group && onAction({ type: 'ungroup', id: group.id })} />
      <span className="editor-layer-toolbar-divider" aria-hidden="true" />
      <IconAction label={t('layerGroups.raise')} icon={FiArrowUp} disabled={!target} onClick={() => target && onAction({ type: 'order', id: target.id, direction: 'forward' })} />
      <IconAction label={t('layerGroups.lower')} icon={FiArrowDown} disabled={!target} onClick={() => target && onAction({ type: 'order', id: target.id, direction: 'backward' })} />
      {group && <>
        <span className="editor-layer-toolbar-divider" aria-hidden="true" />
        <IconAction label={t('layers.duplicate')} icon={FiCopy} onClick={() => onAction({ type: 'duplicate', id: group.id })} />
        <IconAction label={t(group.hidden ? 'layers.show' : 'layers.hide')} icon={group.hidden ? FiEyeOff : FiEye} pressed={!!group.hidden}
          onClick={() => onAction({ type: 'hidden', id: group.id, value: !group.hidden })} />
        <IconAction label={t(group.locked ? 'layers.unlock' : 'layers.lock')} icon={group.locked ? FiLock : FiUnlock} pressed={!!group.locked}
          onClick={() => onAction({ type: 'locked', id: group.id, value: !group.locked })} />
        <IconAction label={t('layerGroups.delete')} icon={FiTrash2} danger onClick={() => onAction({ type: 'delete', id: group.id })} />
      </>}
    </div>
    {/* The name is only needed while grouping or renaming. */}
    {(canGroup || group) && <div className="editor-layer-action-row">
      <input aria-label={t('layerGroups.name')} value={name} maxLength={200} onChange={event => setName(event.target.value)} />
      {group && <IconAction label={t('layerGroups.rename')} icon={FiCheck} onClick={() => onAction({ type: 'rename', id: group.id, name })} />}
    </div>}
    {target && <div className="editor-layer-action-row">
      <select aria-label={t('layerGroups.destination')} title={t('layerGroups.destination')} value={parent} onChange={event => setParent(event.target.value)}>
        <option value="">{t('layerGroups.scopeRoot')}</option>
        {groups.filter(item => item.id !== target.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <IconAction label={t('layerGroups.reparent')} icon={FiCornerDownRight} onClick={() => onAction({ type: 'reparent', id: target.id, parent: parent || null })} />
    </div>}
    {group && <div className="editor-layer-group-move">
      <label>ΔX<input type="number" aria-label={t('layerGroups.moveX')} value={dx} onChange={event => setDx(event.target.valueAsNumber)} /></label>
      <label>ΔY<input type="number" aria-label={t('layerGroups.moveY')} value={dy} onChange={event => setDy(event.target.valueAsNumber)} /></label>
      <button type="button" disabled={!Number.isFinite(dx) || !Number.isFinite(dy)} onClick={() => onAction({ type: 'move', id: group.id, dx, dy })}>{t('layerGroups.move')}</button>
    </div>}
    {group && <div className="editor-layer-group-move">
      <label>%<input type="number" min="0.01" max="10000" aria-label={t('layerGroups.scale')} title={t('layerGroups.scale')} value={percent} onChange={event => setPercent(event.target.valueAsNumber)} /></label>
      <label>°<input type="number" aria-label={t('layerGroups.rotation')} title={t('layerGroups.rotation')} value={degrees} onChange={event => setDegrees(event.target.valueAsNumber)} /></label>
      <button type="button" disabled={!Number.isFinite(percent) || percent <= 0 || !Number.isFinite(degrees)} onClick={() => onAction({ type: 'transform', id: group.id, scale: percent/100, degrees })}>{t('layerGroups.transform')}</button>
    </div>}
  </div>;
}
