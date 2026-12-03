import { multiply, translate, transformGroupElements } from './layerTransform';
import type { SimpleElement } from '@/types';
import { flatLayerTree, layerPaintOrder, type LayerNode } from './layerTree';

export type LayerAction =
  | { type: 'paste'; node: LayerNode; elements: SimpleElement[] }
  | { type: 'group'; ids: string[]; name: string; allowReorder?: boolean }
  | { type: 'ungroup' | 'delete' | 'duplicate'; id: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'hidden' | 'locked'; id: string; value: boolean }
  | { type: 'transform'; id: string; scale: number; degrees: number }
  | { type: 'move'; id: string; dx: number; dy: number }
  | { type: 'reparent'; id: string; parent: string | null; before?: string }
  | { type: 'order'; id: string; direction: 'front' | 'forward' | 'backward' | 'back' };
export const nodeId = (node: LayerNode) => node.kind === 'element' ? node.elementId : node.id;
export const leafIds = (nodes: readonly LayerNode[]): string[] => {
  const result: string[] = []; const pending = [...nodes].reverse();
  while (pending.length) { const node = pending.pop()!; if (node.kind === 'element') result.push(node.elementId); else pending.push(...[...node.children].reverse()); }
  return result;
};
export function layerFlags(tree?: readonly LayerNode[]): Map<string, { hidden: boolean; locked: boolean }> {
  const flags = new Map<string, { hidden: boolean; locked: boolean }>();
  const pending = (tree ?? []).map(node => ({ node, hidden: false, locked: false }));
  while (pending.length) {
    const { node, hidden, locked } = pending.pop()!;
    if (node.kind === 'element') flags.set(node.elementId, { hidden, locked });
    else for (const child of node.children) pending.push({ node: child, hidden: hidden || !!node.hidden, locked: locked || !!node.locked });
  }
  return flags;
}
/** Render-only flags; never write these derived values back into the document. */
export function effectiveLayerElements(elements: SimpleElement[], tree?: LayerNode[]): SimpleElement[] {
  if (!tree) return elements;
  const flags = layerFlags(tree);
  return elements.map(element => ({ ...element, hidden: element.hidden || flags.get(element.id)?.hidden, locked: element.locked || flags.get(element.id)?.locked }));
}

/** Maintain hierarchy for ordinary leaf insertion/deletion; preserve groups and paint order. */
export function reconcileLayerTree(tree: LayerNode[] | undefined, elements: SimpleElement[]): LayerNode[] | undefined {
  if (!tree) return undefined;
  const ids = new Set(elements.map(element => element.id));
  const found = new Set<string>();
  const prune = (nodes: LayerNode[]): LayerNode[] => nodes.flatMap<LayerNode>(node => {
    if (node.kind === 'element') { if (!ids.has(node.elementId)) return []; found.add(node.elementId); return [node]; }
    const children = prune(node.children); return children.length ? [{ ...node, children }] : [];
  });
  const result = prune(tree);
  for (const element of elements) if (!found.has(element.id)) result.push({ kind: 'element', elementId: element.id });
  const order = layerPaintOrder(result, elements.map(element => element.id));
  if (order.some((id, index) => id !== elements[index].id)) throw new Error('layerGroups.orderConflict');
  return result;
}

export function applyLayerAction(elements: SimpleElement[], source: LayerNode[] | undefined, action: LayerAction,
  allocate: () => string = () => crypto.randomUUID()): { elements: SimpleElement[]; tree: LayerNode[]; selected: string } {
  const tree = structuredClone(source ?? flatLayerTree(elements.map(element => element.id)));
  layerPaintOrder(tree, elements.map(element => element.id));
  let result = structuredClone(elements);
  const all = new Map(result.map(element => [element.id, element]));
  const locate = (id: string, nodes = tree, locked = false): { nodes: LayerNode[]; index: number; node: LayerNode; locked: boolean } | undefined => {
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index]; if (nodeId(node) === id) return { nodes, index, node, locked };
      if (node.kind === 'group') { const match = locate(id, node.children, locked || !!node.locked); if (match) return match; }
    }
  };
  let selected = '';
  if (action.type === 'paste') {
    const pasted = applyLayerAction(action.elements, [action.node], { type: 'duplicate', id: nodeId(action.node) }, allocate);
    const copy = pasted.tree[1];
    const ids = new Set(leafIds([copy]));
    for (const element of pasted.elements) if (ids.has(element.id)) { result.push(element); all.set(element.id, element); }
    tree.push(copy); selected = nodeId(copy);
  } else if (action.type === 'group') {
    const ids = [...new Set(action.ids)]; const matches = ids.map(id => locate(id));
    if (ids.length < 2 || matches.some(match => !match)) throw new Error('layerGroups.selectTwo');
    const siblings = matches[0]!.nodes;
    if (matches.some(match => match!.nodes !== siblings)) throw new Error('layerGroups.sameParent');
    if (matches.some(match => match!.locked || leafIds([match!.node]).some(id => all.get(id)?.locked || layerFlags(tree).get(id)?.locked))) throw new Error('layerGroups.isLocked');
    const indexes = matches.map(match => match!.index).sort((a, b) => a - b);
    if (indexes[indexes.length - 1] - indexes[0] + 1 !== indexes.length && !action.allowReorder) throw new Error('layerGroups.orderConflict');
    if (!action.name.trim() || action.name.length > 200) throw new Error('layerGroups.invalidName');
    const children = siblings.filter(node => ids.includes(nodeId(node)));
    const insertion = indexes[0];
    for (let index = siblings.length - 1; index >= 0; index--) if (ids.includes(nodeId(siblings[index]))) siblings.splice(index, 1);
    selected = allocate(); siblings.splice(insertion, 0, { kind: 'group', id: selected, name: action.name.trim(), children });
  } else {
    const match = locate(action.id); if (!match) throw new Error('layerGroups.notFound');
    const { node, nodes, index } = match; selected = action.id;
    const ids = leafIds([node]); const flags = layerFlags(tree);
    const locked = match.locked || ids.some(id => all.get(id)?.locked || flags.get(id)?.locked);
    if (action.type !== 'duplicate' && !(action.type === 'locked' && !match.locked) && locked) throw new Error('layerGroups.isLocked');
    switch (action.type) {
      case 'ungroup':
        if (node.kind !== 'group') throw new Error('layerGroups.notFound');
        if (node.hidden) for (const id of ids) all.get(id)!.hidden = true;
        nodes.splice(index, 1, ...node.children); selected = ids[0] ?? ''; break;
      case 'rename':
        if (node.kind !== 'group' || !action.name.trim() || action.name.length > 200) throw new Error('layerGroups.invalidName');
        node.name = action.name.trim(); break;
      case 'hidden': case 'locked':
        if (node.kind === 'group') node[action.type] = action.value;
        else all.get(node.elementId)![action.type] = action.value;
        break;
      case 'delete': nodes.splice(index, 1); result = result.filter(element => !ids.includes(element.id)); selected = ''; break;
      case 'duplicate': {
        const clone = structuredClone(node);
        const copied = new Map<string, string>();
        const mirrors = new Map<string, string>();
        const pending = [clone];
        while (pending.length) {
          const entry = pending.pop()!;
          if (entry.kind === 'group') { entry.id = allocate(); pending.push(...entry.children); }
          else { const original = all.get(entry.elementId)!; entry.elementId = allocate(); copied.set(original.id, entry.elementId); const copy = structuredClone(original); copy.id = entry.elementId;
            if (copy.layoutTransform) copy.layoutTransform = multiply(translate(16, 16), copy.layoutTransform); else { copy.x += 16; copy.y += 16; }
            if (!copy.layoutTransform && copy.langOverrides) for (const override of Object.values(copy.langOverrides)) { if (typeof override.x === 'number') override.x += 16; if (typeof override.y === 'number') override.y += 16; }
            result.push(copy); all.set(copy.id, copy); }
        }
        for (const id of copied.values()) {
          const copy = all.get(id)!;
          if (copy.accessibility) { copy.accessibility.parentElementId = copied.get(copy.accessibility.parentElementId ?? '') ?? copy.accessibility.parentElementId;
            copy.accessibility.tableHeaderIds = copy.accessibility.tableHeaderIds?.map(id => copied.get(id) ?? id); }
          if (copy.repeat) copy.repeat.templateId = copied.get(copy.repeat.templateId) ?? copy.repeat.templateId;
          if (copy.bookmarkTarget) copy.bookmarkTarget = copied.get(copy.bookmarkTarget) ?? copy.bookmarkTarget;
          if (copy.elementGroup) { if (!mirrors.has(copy.elementGroup)) mirrors.set(copy.elementGroup, allocate()); copy.elementGroup = mirrors.get(copy.elementGroup); }
        }
        nodes.splice(index + 1, 0, clone); selected = nodeId(clone); break;
      }
      case 'transform': {
        if (node.kind !== 'group') throw new Error('layerGroups.notFound');
        const transformed = transformGroupElements(ids.map(id => all.get(id)!), action.scale, action.degrees);
        for (const element of transformed) all.set(element.id, element);
        break;
      }
      case 'move':
        if (!Number.isFinite(action.dx) || !Number.isFinite(action.dy)) throw new Error('layerGroups.invalidMove');
        for (const id of ids) { const element = all.get(id)!;
          if (element.layoutTransform) { element.layoutTransform = multiply(translate(action.dx, action.dy), element.layoutTransform); continue; }
          element.x += action.dx; element.y += action.dy;
          if (element.langOverrides) for (const override of Object.values(element.langOverrides)) { if (typeof override.x === 'number') override.x += action.dx; if (typeof override.y === 'number') override.y += action.dy; }
        } break;
      case 'order': {
        nodes.splice(index, 1);
        const target = action.direction === 'front' ? nodes.length : action.direction === 'back' ? 0 : action.direction === 'forward' ? Math.min(index + 1, nodes.length) : Math.max(0, index - 1);
        nodes.splice(target, 0, node); break;
      }
      case 'reparent': {
        const target = action.parent === null ? null : locate(action.parent);
        if (action.parent !== null && (!target || target.node.kind !== 'group')) throw new Error('layerGroups.notFound');
        if (target && (target.locked || target.node.kind === 'group' && target.node.locked)) throw new Error('layerGroups.isLocked');
        if (node.kind === 'group' && action.parent !== null) {
          const pending = [node]; while (pending.length) { const group = pending.pop()!; if (group.id === action.parent) throw new Error('layerGroups.cycle'); pending.push(...group.children.filter((child): child is Extract<LayerNode, {kind:'group'}> => child.kind === 'group')); }
        }
        const destination = target?.node.kind === 'group' ? target.node.children : tree;
        if (action.before === action.id) break;
        if (action.before && !destination.some(child => nodeId(child) === action.before)) throw new Error('layerGroups.notFound');
        nodes.splice(index, 1); const before = action.before ? destination.findIndex(child => nodeId(child) === action.before) : destination.length;
        destination.splice(before, 0, node); break;
      }
    }
  }
  const prune = (nodes: LayerNode[]): LayerNode[] => nodes.flatMap<LayerNode>(node => node.kind === 'element' ? [node] : (() => { const children = prune(node.children); return children.length ? [{ ...node, children }] : []; })());
  const clean = prune(tree); const order = leafIds(clean);
  result = order.map(id => all.get(id)!);
  layerPaintOrder(clean, result.map(element => element.id));
  return { elements: result, tree: clean, selected };
}
