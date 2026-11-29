import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LayerAction } from '@/utils/layerOperations';
import type { LayerNode } from '@/utils/layerTree';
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
  return <div className="editor-layer-group-actions" role="group" aria-label={t('layerGroups.actions')}>
    <input aria-label={t('layerGroups.name')} value={name} maxLength={200} onChange={event => setName(event.target.value)} />
    <div className="editor-layer-group-buttons">
      <button type="button" disabled={ids.length < 2 || !!group} onClick={() => onAction({ type: 'group', ids, name })}>{t('layerGroups.group')}</button>
      {group && <>
        <button type="button" onClick={() => onAction({ type: 'rename', id: group.id, name })}>{t('layerGroups.rename')}</button>
        <button type="button" onClick={() => onAction({ type: 'ungroup', id: group.id })}>{t('layerGroups.ungroup')}</button>
        <button type="button" onClick={() => onAction({ type: 'duplicate', id: group.id })}>{t('layers.duplicate')}</button>
        <button type="button" onClick={() => onAction({ type: 'delete', id: group.id })}>{t('layerGroups.delete')}</button>
        <button type="button" aria-pressed={!!group.hidden} onClick={() => onAction({ type: 'hidden', id: group.id, value: !group.hidden })}>{t(group.hidden ? 'layers.show' : 'layers.hide')}</button>
        <button type="button" aria-pressed={!!group.locked} onClick={() => onAction({ type: 'locked', id: group.id, value: !group.locked })}>{t(group.locked ? 'layers.unlock' : 'layers.lock')}</button>
      </>}
    </div>
    {target && <>
      <label>{t('layerGroups.destination')}<select aria-label={t('layerGroups.destination')} value={parent} onChange={event => setParent(event.target.value)}>
        <option value="">{t('layerGroups.scopeRoot')}</option>
        {groups.filter(item => item.id !== target.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <div className="editor-layer-group-buttons">
        <button type="button" onClick={() => onAction({ type: 'reparent', id: target.id, parent: parent || null })}>{t('layerGroups.reparent')}</button>
        <button type="button" onClick={() => onAction({ type: 'order', id: target.id, direction: 'forward' })}>{t('layerGroups.raise')}</button>
        <button type="button" onClick={() => onAction({ type: 'order', id: target.id, direction: 'backward' })}>{t('layerGroups.lower')}</button>
      </div>
    </>}
    {group && <div className="editor-layer-group-move">
      <label>ΔX<input type="number" aria-label={t('layerGroups.moveX')} value={dx} onChange={event => setDx(event.target.valueAsNumber)} /></label>
      <label>ΔY<input type="number" aria-label={t('layerGroups.moveY')} value={dy} onChange={event => setDy(event.target.valueAsNumber)} /></label>
      <button type="button" disabled={!Number.isFinite(dx) || !Number.isFinite(dy)} onClick={() => onAction({ type: 'move', id: group.id, dx, dy })}>{t('layerGroups.move')}</button>
    </div>}
    {group && <div className="editor-layer-group-move">
      <label>{t('layerGroups.scale')}<input type="number" min="0.01" max="10000" aria-label={t('layerGroups.scale')} value={percent} onChange={event => setPercent(event.target.valueAsNumber)} /></label>
      <label>{t('layerGroups.rotation')}<input type="number" aria-label={t('layerGroups.rotation')} value={degrees} onChange={event => setDegrees(event.target.valueAsNumber)} /></label>
      <button type="button" disabled={!Number.isFinite(percent) || percent <= 0 || !Number.isFinite(degrees)} onClick={() => onAction({ type: 'transform', id: group.id, scale: percent/100, degrees })}>{t('layerGroups.transform')}</button>
    </div>}
  </div>;
}
