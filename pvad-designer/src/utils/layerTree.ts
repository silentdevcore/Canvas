import { validatePageGuides } from './guides';
import type { PageGuide } from '@/types';
import { validateTransform } from './layerTransform';
/** Ordered scope-local hierarchy; leaf geometry stays in the flat element list. */
export type LayerNode = { kind: 'element'; elementId: string } |
  { kind: 'group'; id: string; name: string; children: LayerNode[]; hidden?: boolean; locked?: boolean };

/** Flatten back-to-front, rejecting cycles, ambiguous ownership and missing leaves. */
export function layerPaintOrder(nodes: readonly LayerNode[], elementIds: readonly string[]): string[] {
  const expected = new Set(elementIds);
  if (expected.size !== elementIds.length) throw new Error('Duplicate element ID');
  const seen = new Set<string>();
  const groups = new Set<string>();
  const objects = new Set<LayerNode>();
  const order: string[] = [];
  const pending = [...nodes].reverse();
  while (pending.length) {
    const node = pending.pop()!;
    if (!node || typeof node !== 'object') throw new Error('Invalid layer node');
    if (objects.has(node)) throw new Error('Repeated or cyclic node');
    objects.add(node);
    if (node.kind === 'element') {
      if (!expected.has(node.elementId) || seen.has(node.elementId)) throw new Error('Invalid element ownership');
      seen.add(node.elementId);
      order.push(node.elementId);
    } else if (node.kind === 'group') {
      if (typeof node.name !== 'string' || !node.name.trim() || node.name.length > 200 || !Array.isArray(node.children)) throw new Error('Invalid group');
      if (typeof node.id !== 'string' || node.id.length > 200 || !node.id || expected.has(node.id) || groups.has(node.id)) throw new Error('Invalid group ID');
      groups.add(node.id);
      if (!node.children.length) throw new Error('Empty group');
      for (let i = node.children.length - 1; i >= 0; i--) pending.push(node.children[i]);
    } else throw new Error('Unknown layer kind');
  }
  if (seen.size !== expected.size) throw new Error('Missing element');
  return order;
}
export function flatLayerTree(ids: readonly string[]): LayerNode[] {
  const nodes: LayerNode[] = ids.map(elementId => ({ kind: 'element', elementId }));
  layerPaintOrder(nodes, ids);
  return nodes;
}

/** Clone a whole scope, remapping every group and leaf; never retain source aliases. */
export function remapLayerTree(
  nodes: readonly LayerNode[],
  elementIds: readonly string[],
  replacements: ReadonlyMap<string, string>,
): LayerNode[] {
  layerPaintOrder(nodes, elementIds);
  const reference = (id: string) => {
    const replacement = replacements.get(id);
    if (!replacement) throw new Error(`Missing replacement for ${id}`);
    return replacement;
  };
  const output: LayerNode[] = [];
  const pending = [{ source: nodes, target: output }];
  while (pending.length) {
    const { source, target } = pending.pop()!;
    for (const node of source) {
      if (node.kind === 'element') target.push({ kind: 'element', elementId: reference(node.elementId) });
      else {
        const children: LayerNode[] = [];
        target.push({ kind: 'group', id: reference(node.id), name: node.name, children, ...(node.hidden !== undefined ? { hidden: node.hidden } : {}), ...(node.locked !== undefined ? { locked: node.locked } : {}) });
        pending.push({ source: node.children, target: children });
      }
    }
  }
  layerPaintOrder(output, elementIds.map(reference));
  return output;
}

/** Validate typed JSON at the document boundary, including paint-order parity. */
export function validateDocumentLayers(document: {
  id?: string;
  pages: { id: string; guides?: PageGuide[]; elements: { id: string; layoutTransform?: unknown }[]; layerTree?: LayerNode[] }[];
  sharedElements?: { id: string; layoutTransform?: unknown }[];
  sharedLayerTree?: LayerNode[];
}): void {
  for (const element of [...document.pages.flatMap(page => page.elements), ...(document.sharedElements ?? [])]) if (element.layoutTransform !== undefined && element.layoutTransform !== null) validateTransform(element.layoutTransform);
  const identities = new Set([
    document.id,
    ...document.pages.map(page => page.id),
    ...document.pages.flatMap(page => page.elements.map(element => element.id)),
    ...(document.sharedElements ?? []).map(element => element.id),
  ]);
  for (const page of document.pages) if (page.guides != null) {
    validatePageGuides(page.guides);
    for (const guide of page.guides) { if (identities.has(guide.id)) throw new Error('guides.invalid'); identities.add(guide.id); }
  }
  const validate = (tree: LayerNode[] | undefined, elements: { id: string }[]) => {
    if (tree === undefined || tree === null) return;
    if (!Array.isArray(tree)) throw new Error('Layer tree must be an array');
    const ids = elements.map(element => element.id);
    const order = layerPaintOrder(tree, ids);
    if (order.some((id, index) => id !== ids[index])) throw new Error('Layer paint order differs from element order');
    const pending = [...tree];
    while (pending.length) {
      const node = pending.pop()!;
      if (node.kind !== 'group') continue;
      if (identities.has(node.id)) throw new Error('Duplicate document group identity');
      identities.add(node.id);
      pending.push(...node.children);
    }
  };
  for (const page of document.pages) validate(page.layerTree, page.elements);
  validate(document.sharedLayerTree, document.sharedElements ?? []);
}
