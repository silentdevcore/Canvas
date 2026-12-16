import { LayerContextMenu, type LayerMenuItem } from './LayerContextMenu';
import { LayerGroupActions } from './LayerGroupActions';
import { type LayerAction } from '@/utils/layerOperations';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronDown, FiChevronRight, FiCopy, FiEye, FiEyeOff, FiFile, FiFileText, FiFolder, FiLock, FiSquare, FiUnlock } from 'react-icons/fi';
import type { Page, SimpleElement } from '@/types';
import { layerPaintOrder, type LayerNode } from '@/utils/layerTree';

interface TreeNode {
  key: string;
  label: string;
  page?: number;
  element?: SimpleElement;
  children?: TreeNode[];
  group?: Extract<LayerNode, { kind: 'group' }>;
  parentGroup?: string | null;
  inheritedLocked?: boolean;
}
interface Props {
  storageKey?: string; name: string; pages: Page[]; sharedElements: SimpleElement[]; sharedLayerTree?: LayerNode[];
  currentPage: number; selected: ReadonlySet<string>; primary: string | null;
  selectedGroup?: string;
  onGroup?: (group: Extract<LayerNode, { kind: 'group' }>, page: number | undefined) => void;
  onAction?: (page: number | undefined, action: LayerAction) => void;
  onPage: (index: number) => void;
  onSelect: (element: SimpleElement, page: number | undefined, additive: boolean) => void;
  onUpdate: (element: SimpleElement, page: number | undefined, patch: Partial<SimpleElement>) => void;
  /** Symbol for an element's type, matching the element palette. */
  iconFor?: (element: SimpleElement) => ComponentType<{ className?: string }> | undefined;
}

/** A real expandable hierarchy. Only expanded branches create DOM rows. */
export function LayerTreePanel({ storageKey, name, pages, sharedElements, sharedLayerTree, currentPage, selected, primary, selectedGroup, onGroup, onAction, onPage, onSelect, onUpdate, iconFor }: Props) {
  const { t } = useTranslation('editor');
  const [closed, setClosed] = useState<Set<string>>(() => {
    try {
      const saved = storageKey ? JSON.parse(localStorage.getItem(storageKey) ?? 'null') : null;
      if (Array.isArray(saved) && saved.every(key => typeof key === 'string')) return new Set(saved);
    } catch { /* Use defaults if storage is unavailable. */ }
    return new Set(pages.filter((_, index) => index !== currentPage).map(page => `page/${page.id}`));
  });
  useEffect(() => {
    if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify([...closed])); } catch { /* Session-only tree state. */ }
  }, [closed, storageKey]);
  const [focusKey, setFocusKey] = useState('document');
  const [search, setSearch] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [context, setContext] = useState<{ key: string; x: number; y: number } | null>(null);
  const cancelRename = useRef(false);
  const container = useRef<HTMLDivElement>(null);
  const { root, invalid } = useMemo(() => {
    let invalid = false;
    const scope = (elements: SimpleElement[], tree: LayerNode[] | undefined, prefix: string, page?: number): TreeNode[] => {
      const byId = new Map(elements.map(element => [element.id, element]));
      const leaf = (element: SimpleElement): TreeNode => ({ key: `${prefix}/element/${element.id}`, label: element.name || element.type, element, page });
      if (!tree) return [...elements].reverse().map(leaf);
      try {
        const order = layerPaintOrder(tree, elements.map(element => element.id));
        if (order.some((id, index) => id !== elements[index].id)) throw new Error('Paint order mismatch');
      }
      catch { invalid = true; return [...elements].reverse().map(leaf); }
      const convert = (nodes: LayerNode[], parentGroup: string | null = null, inheritedLocked = false): TreeNode[] => [...nodes].reverse().map(node => node.kind === 'element'
        ? { ...leaf(byId.get(node.elementId)!), parentGroup, inheritedLocked }
        : { key: `${prefix}/group/${node.id}`, label: node.name, page, group: node, parentGroup, inheritedLocked, children: convert(node.children, node.id, inheritedLocked || !!node.locked) });
      return convert(tree);
    };
    const root: TreeNode = { key: 'document', label: name, children: [
      { key: 'shared', label: t('layers.allPagesHeaderFooter'), children: scope(sharedElements, sharedLayerTree, 'shared') },
      ...pages.map((page, index) => ({ key: `page/${page.id}`, label: t('layers.pageHeading', { number: index + 1 }), page: index,
        children: scope(page.elements, page.layerTree, `page/${page.id}`, index) })),
    ] };
    return { root, invalid };
  }, [name, pages, sharedElements, sharedLayerTree, t]);

  // Canvas selection reveals its ancestors without moving keyboard focus.
  useEffect(() => {
    if (!primary && !selectedGroup) return;
    const pending = [{ node: root, ancestors: [] as string[] }];
    while (pending.length) {
      const { node, ancestors } = pending.pop()!;
      if (selectedGroup ? node.group?.id === selectedGroup : node.element?.id === primary) {
        setClosed(previous => new Set([...previous].filter(key => !ancestors.includes(key))));
        return;
      }
      for (const child of node.children ?? []) pending.push({ node: child, ancestors: [...ancestors, node.key] });
    }
  }, [primary, root, selectedGroup]);

  const query = search.trim().toLocaleLowerCase();
  const filtered = useMemo(() => {
    if (!query) return root;
    const filter = (node: TreeNode): TreeNode | null => {
      if (node.label.toLocaleLowerCase().includes(query)) return node;
      const children = node.children?.map(filter).filter((value): value is TreeNode => value !== null);
      return children?.length ? { ...node, children } : null;
    };
    return filter(root);
  }, [root, query]);
  const rows: { node: TreeNode; depth: number; parent?: string; position: number; size: number }[] = [];
  const walk = (node: TreeNode, depth: number, position: number, size: number, parent?: string) => {
    rows.push({ node, depth, parent, position, size });
    if (node.children && (query || !closed.has(node.key))) node.children.forEach((child, index) => walk(child, depth + 1, index + 1, node.children!.length, node.key));
  };
  if (filtered) walk(filtered, 1, 1, 1);
  const currentFocus = rows.some(row => row.node.key === focusKey) ? focusKey : rows[0]?.node.key;
  const focus = (key: string) => {
    setFocusKey(key);
    const element = [...(container.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])].find(row => row.dataset.key === key);
    element?.focus();
  };
  const toggle = (key: string) => setClosed(previous => {
    const next = new Set(previous); if (next.has(key)) next.delete(key); else next.add(key); return next;
  });
  const select = (node: TreeNode, additive = false) => {
    if (node.group && onGroup) onGroup(node.group, node.page);
    else if (node.element) onSelect(node.element, node.page, additive);
    else if (node.page !== undefined) onPage(node.page);
  };
  const commitRename = (node: TreeNode) => {
    if (renaming !== node.key) return;
    if (cancelRename.current) { cancelRename.current = false; setRenaming(null); return; }
    if (draft.trim()) {
      if (node.element) onUpdate(node.element, node.page, { name: draft.trim() });
      else if (node.group) onAction?.(node.page, { type: 'rename', id: node.group.id, name: draft.trim() });
    }
    setRenaming(null);
  };
  const allNodes: TreeNode[] = [];
  const pending = [root]; while (pending.length) { const node = pending.pop()!; allNodes.push(node); pending.push(...(node.children ?? [])); }
  const target = allNodes.find(node => selectedGroup ? node.group?.id === selectedGroup : node.element?.id === primary);
  const parentOf = new Map<string, TreeNode>();
  for (const node of allNodes) for (const child of node.children ?? []) parentOf.set(child.key, node);
  const path: string[] = [];
  for (let node = target; node && node.key !== 'document'; node = parentOf.get(node.key)) path.unshift(node.label);
  const nodeIcon = (node: TreeNode, depth: number) => {
    if (node.key === 'document') return <FiFile />;
    if (node.key === 'shared') return <FiCopy />;
    if (node.children) return node.page !== undefined && depth === 2 ? <FiFileText /> : <FiFolder />;
    const Icon = (node.element && iconFor?.(node.element)) || FiSquare;
    return <Icon />;
  };
  const groupOptions = allNodes.filter(node => node.group && node.page === target?.page).map(node => ({ id: node.group!.id, name: node.label }));
  const menuNode = context && allNodes.find(node => node.key === context.key);
  const closeMenu = () => { const key = context?.key; setContext(null); if (key) focus(key); };
  const openMenu = (node: TreeNode, x: number, y: number) => {
    if (!onAction || (!node.element && !node.group)) return;
    focus(node.key);
    // Right-clicking an already selected leaf keeps the multi-selection.
    if (node.group || !selected.has(node.element!.id)) select(node);
    setContext({ key: node.key, x, y });
  };
  const menuItems: LayerMenuItem[] = [];
  if (menuNode && onAction) {
    const id = menuNode.group?.id ?? menuNode.element!.id;
    const affected: TreeNode[] = []; const queue = [menuNode];
    while (queue.length) { const node = queue.pop()!; affected.push(node); queue.push(...(node.children ?? [])); }
    const locked = !!menuNode.inheritedLocked || affected.some(node => node.group?.locked || node.element?.locked);
    const hidden = !!(menuNode.group?.hidden || menuNode.element?.hidden);
    const ownLocked = !!(menuNode.group?.locked || menuNode.element?.locked);
    const action = (value: LayerAction) => onAction(menuNode.page, value);
    menuItems.push(
      { label: t(menuNode.group ? 'layerGroups.rename' : 'layerTree.rename'), disabled: locked, run: () => { cancelRename.current = false; setRenaming(menuNode.key); setDraft(menuNode.label); } },
      { label: t('layers.duplicate'), run: () => action({ type: 'duplicate', id }) },
      { label: t('layerGroups.raise'), disabled: locked, run: () => action({ type: 'order', id, direction: 'forward' }) },
      { label: t('layerGroups.lower'), disabled: locked, run: () => action({ type: 'order', id, direction: 'backward' }) },
      { label: t(hidden ? 'layers.show' : 'layers.hide'), disabled: locked, run: () => action({ type: 'hidden', id, value: !hidden }) },
      { label: t(ownLocked ? 'layers.unlock' : 'layers.lock'), disabled: menuNode.inheritedLocked, run: () => action({ type: 'locked', id, value: !ownLocked }) },
    );
    if (menuNode.group) menuItems.push({ label: t('layerGroups.ungroup'), disabled: locked, run: () => action({ type: 'ungroup', id }) });
    else {
      const peers = allNodes.filter(node => node.element && selected.has(node.element.id));
      if (peers.length >= 2 && peers.some(node => node.key === menuNode.key)) menuItems.push({
        label: t('layerGroups.group'),
        disabled: peers.some(node => node.page !== menuNode.page || node.parentGroup !== menuNode.parentGroup || node.inheritedLocked || node.element?.locked),
        run: () => action({ type: 'group', ids: peers.map(node => node.element!.id), name: t('layerGroups.defaultName') }),
      });
    }
    menuItems.push({ label: t('contextMenu.delete'), danger: true, disabled: locked, run: () => action({ type: 'delete', id }) });
  }
  return <div className="editor-layers-panel editor-layer-tree-panel">
    {context && menuNode && <LayerContextMenu x={context.x} y={context.y} label={menuNode.label} items={menuItems} onClose={closeMenu} />}
    {onAction && <LayerGroupActions ids={[...selected]} target={target ? { id: target.group?.id ?? target.element!.id, group: target.group } : undefined}
      groups={groupOptions} onAction={action => onAction(target ? target.page : currentPage, action)} />}
    <input className="editor-layer-search" aria-label={t('layerTree.search')} placeholder={t('layerTree.search')} value={search}
      onChange={event => setSearch(event.target.value)} />
    {invalid && <p role="alert">{t('layerTree.invalid')}</p>}
    <div ref={container} role="tree" aria-label={t('workspacePanels.layers')} aria-multiselectable="true" onKeyDown={event => {
      // Prevent editor-wide arrow/delete shortcuts from changing the canvas while navigating the tree.
      event.stopPropagation();
      if ((event.target as HTMLElement).closest('button,input')) return;
      const targetKey = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')?.dataset.key;
      const index = rows.findIndex(row => row.node.key === (targetKey ?? currentFocus));
      const row = rows[index]; if (!row) return;
      const { node } = row;
      switch (event.key) {
        case 'ArrowDown': event.preventDefault(); focus(rows[Math.min(rows.length - 1, index + 1)].node.key); break;
        case 'ArrowUp': event.preventDefault(); focus(rows[Math.max(0, index - 1)].node.key); break;
        case 'Home': event.preventDefault(); focus(rows[0].node.key); break;
        case 'End': event.preventDefault(); focus(rows[rows.length - 1].node.key); break;
        case 'ArrowRight': event.preventDefault(); if (node.children?.length) { if (closed.has(node.key) && !query) toggle(node.key); else focus(rows[index + 1].node.key); } break;
        case 'ArrowLeft': event.preventDefault(); if (node.children?.length && !closed.has(node.key) && !query) toggle(node.key); else if (row.parent) focus(row.parent); break;
        case 'Enter': case ' ': event.preventDefault(); select(node, event.shiftKey || event.ctrlKey || event.metaKey); if (node.children) toggle(node.key); break;
        case 'ContextMenu': event.preventDefault(); { const bounds = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-key]')].find(item => item.dataset.key === node.key)?.getBoundingClientRect(); openMenu(node, bounds?.left ?? 0, bounds?.bottom ?? 0); } break;
        case 'F10': if (event.shiftKey) { event.preventDefault(); const bounds = (event.target as HTMLElement).getBoundingClientRect(); openMenu(node, bounds.left, bounds.bottom); } break;
        case 'F2': if (node.element || node.group) { event.preventDefault(); cancelRename.current = false; setRenaming(node.key); setDraft(node.label); } break;
      }
    }}>
      {rows.map(({ node, depth, position, size }) => <div key={node.key} role="treeitem" data-key={node.key}
        onContextMenu={event => { if (!node.element && !node.group || !onAction) return; event.preventDefault(); event.stopPropagation(); openMenu(node, event.clientX, event.clientY); }}
        tabIndex={currentFocus === node.key ? 0 : -1} aria-level={depth} aria-posinset={position} aria-setsize={size}
        aria-label={node.label} aria-expanded={node.children?.length ? Boolean(query) || !closed.has(node.key) : undefined}
        aria-selected={node.group ? selectedGroup === node.group.id : node.element ? selected.has(node.element.id) : undefined}
        aria-current={!node.element && node.page === currentPage && depth === 2 ? 'page' : undefined}
        draggable={Boolean(onAction && (node.group || node.element))}
        onDragStart={event => { event.dataTransfer.setData('application/x-pvad-layer', JSON.stringify({ id: node.group?.id ?? node.element?.id, page: node.page ?? null, parent: node.parentGroup ?? null })); event.dataTransfer.effectAllowed = 'move'; }}
        onDragOver={event => { if (onAction && node.key !== 'document' && event.dataTransfer.types.includes('application/x-pvad-layer')) event.preventDefault(); }}
        onDrop={event => {
          event.preventDefault(); event.stopPropagation(); if (!onAction || node.key === 'document') return;
          try { const source = JSON.parse(event.dataTransfer.getData('application/x-pvad-layer'));
            if (typeof source.id !== 'string' || source.page !== (node.page ?? null)) return;
            onAction(node.page, { type: 'reparent', id: source.id, parent: node.group?.id ?? node.parentGroup ?? null, ...(node.element ? { before: node.element.id } : {}) });
          } catch { /* Ignore foreign drag data. */ }
        }}
        className={`editor-layer-tree-row${node.element?.hidden || node.group?.hidden ? ' is-hidden' : ''}${node.group && node.group.id === selectedGroup ? ' is-primary' : ''}${node.element ? ' editor-layer-row' : ''}${node.element?.id === primary ? ' is-primary' : node.element && selected.has(node.element.id) ? ' is-multi' : ''}`}
        style={{ paddingInlineStart: 6 + (depth - 1) * 16 }} onFocus={() => setFocusKey(node.key)}
        onClick={event => { focus(node.key); select(node, event.shiftKey || event.ctrlKey || event.metaKey); if (node.children) toggle(node.key); }}>
        <span className="editor-layer-tree-icon" aria-hidden="true">{node.children ? closed.has(node.key) && !query ? <FiChevronRight /> : <FiChevronDown /> : null}</span>
        <span className={`editor-layer-tree-icon editor-layer-type-icon${node.group ? ' is-group' : node.element ? ' is-element' : ''}`} aria-hidden="true">{nodeIcon(node, depth)}</span>
        {renaming === node.key ? <input autoFocus maxLength={200} aria-label={t('layerTree.rename')} value={draft}
          onClick={event => event.stopPropagation()} onChange={event => setDraft(event.target.value)} onBlur={() => commitRename(node)}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); focus(node.key); } if (event.key === 'Escape') { event.preventDefault(); cancelRename.current = true; event.currentTarget.blur(); focus(node.key); } }} />
          : <span className="editor-layer-row-name" title={node.label}>{node.label}</span>}
        {node.children && node.key !== 'document' && <span className="editor-layer-count" aria-hidden="true">{node.children.length}</span>}
        {node.group && (node.group.hidden || node.group.locked) && <span className="editor-layer-state" aria-hidden="true">
          {node.group.hidden && <FiEyeOff />}{node.group.locked && <FiLock />}</span>}
        {node.element && <div className="editor-layer-row-actions">
          <button type="button" disabled={node.inheritedLocked} title={t(node.element.hidden ? 'layers.show' : 'layers.hide')} aria-pressed={Boolean(node.element.hidden)}
            onClick={event => { event.stopPropagation(); onUpdate(node.element!, node.page, { hidden: !node.element!.hidden }); }}>
            {node.element.hidden ? <FiEyeOff /> : <FiEye />}
          </button>
          <button type="button" disabled={node.inheritedLocked} title={t(node.element.locked ? 'layers.unlock' : 'layers.lock')} aria-pressed={Boolean(node.element.locked)}
            onClick={event => { event.stopPropagation(); onUpdate(node.element!, node.page, { locked: !node.element!.locked }); }}>
            {node.element.locked ? <FiLock /> : <FiUnlock />}
          </button>
        </div>}
      </div>)}
    </div>
    {!rows.length && <p>{t('layerTree.noMatches')}</p>}
    {path.length > 0 && <p className="editor-layer-path" aria-label={t('layerTree.path')} title={path.join(' › ')}>
      {path.map((label, index) => <span key={index}>{index > 0 && <span aria-hidden="true"> › </span>}{label}</span>)}
    </p>}
  </div>;
}
