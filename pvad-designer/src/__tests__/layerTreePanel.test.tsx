/** @jest-environment jsdom */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { LayerTreePanel } from '@/components/Editor/LayerTreePanel';
import type { Page, SimpleElement } from '@/types';
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: translate }) }));
const translate = (key: string, args?: { number: number }) => key === 'layers.pageHeading' ? `Page ${args?.number}` : key;
const element = (id: string): SimpleElement => ({ id, type: 'text', name: id, x: 10, y: 20, width: 100, height: 30 });
const pages: Page[] = [
  { id: 'one', elements: [element('Title'), element('Amount')], layerTree: [{ kind: 'group', id: 'offer', name: 'Offer', children: [
    { kind: 'element', elementId: 'Title' }, { kind: 'group', id: 'totals', name: 'Totals', children: [{ kind: 'element', elementId: 'Amount' }] },
  ] }] },
  { id: 'two', elements: [element('Second')] },
];
const props = () => ({ name: 'Document', pages, sharedElements: [element('Logo')], currentPage: 0, selected: new Set<string>(), primary: null,
  onPage: jest.fn(), onSelect: jest.fn(), onUpdate: jest.fn() });
beforeEach(() => localStorage.clear());
it('renders expandable page and nested group hierarchy, with lazy closed pages', () => {
  render(<LayerTreePanel {...props()} />);
  expect(screen.getByRole('treeitem', { name: 'Amount' })).toHaveAttribute('aria-level', '5');
  expect(screen.queryByRole('treeitem', { name: 'Second' })).toBeNull();
  fireEvent.click(screen.getByRole('treeitem', { name: 'Offer' }));
  expect(screen.queryByRole('treeitem', { name: 'Title' })).toBeNull();
  fireEvent.click(screen.getByRole('treeitem', { name: 'Offer' }));
  expect(screen.getByRole('treeitem', { name: 'Title' })).toBeVisible();
});
it('retains ancestors while searching without changing document nodes', () => {
  const snapshot = JSON.stringify(pages);
  render(<LayerTreePanel {...props()} />);
  fireEvent.change(screen.getByRole('textbox', { name: 'layerTree.search' }), { target: { value: 'Amount' } });
  expect(screen.getByRole('treeitem', { name: 'Totals' })).toBeVisible();
  expect(screen.queryByRole('treeitem', { name: 'Title' })).toBeNull();
  expect(JSON.stringify(pages)).toBe(snapshot);
});
it('selects elements on another page and routes updates with their page identity', () => {
  const callbacks = props(); render(<LayerTreePanel {...callbacks} />);
  fireEvent.click(screen.getByRole('treeitem', { name: 'Page 2' }));
  expect(callbacks.onPage).toHaveBeenCalledWith(1);
  const row = screen.getByRole('treeitem', { name: 'Second' });
  fireEvent.click(row); expect(callbacks.onSelect).toHaveBeenCalledWith(pages[1].elements[0], 1, false);
  fireEvent.click(within(row).getByTitle('layers.lock'));
  expect(callbacks.onUpdate).toHaveBeenCalledWith(pages[1].elements[0], 1, { locked: true });
});
it('navigates by keyboard without forwarding canvas shortcuts and renames with F2', () => {
  const callbacks = props(); render(<LayerTreePanel {...callbacks} />);
  const root = screen.getByRole('treeitem', { name: 'Document' }); act(() => root.focus());
  fireEvent.keyDown(root, { key: 'End' });
  expect(screen.getByRole('treeitem', { name: 'Page 2' })).toHaveFocus();
  const title = screen.getByRole('treeitem', { name: 'Title' }); act(() => title.focus());
  fireEvent.keyDown(title, { key: 'F2' });
  const input = screen.getByRole('textbox', { name: 'layerTree.rename' });
  fireEvent.change(input, { target: { value: 'New title' } }); fireEvent.keyDown(input, { key: 'Enter' });
  expect(callbacks.onUpdate).toHaveBeenCalledWith(pages[0].elements[0], 0, { name: 'New title' });
});
it('reveals the ancestors of an externally selected element', () => {
  render(<LayerTreePanel {...props()} primary="Second" selected={new Set(['Second'])} />);
  expect(screen.getByRole('treeitem', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
});
it('shows a warning and keeps all leaves accessible for a stale hierarchy', () => {
  render(<LayerTreePanel {...props()} pages={[{ ...pages[0], layerTree: [] }]} />);
  expect(screen.getByRole('alert')).toHaveTextContent('layerTree.invalid');
  expect(screen.getByRole('treeitem', { name: 'Title' })).toBeVisible();
});
it('cancels renaming without updating the element', () => {
  const callbacks = props(); render(<LayerTreePanel {...callbacks} />);
  const title = screen.getByRole('treeitem', { name: 'Title' });
  act(() => title.focus()); fireEvent.keyDown(title, { key: 'F2' });
  const input = screen.getByRole('textbox', { name: 'layerTree.rename' });
  fireEvent.change(input, { target: { value: 'Discard' } }); fireEvent.keyDown(input, { key: 'Escape' });
  expect(callbacks.onUpdate).not.toHaveBeenCalled();
  expect(title).toHaveFocus();
});
it('persists collapsed branches independently of document data', () => {
  const first = render(<LayerTreePanel {...props()} storageKey="test-tree" />);
  fireEvent.click(screen.getByRole('treeitem', { name: 'Offer' })); first.unmount();
  render(<LayerTreePanel {...props()} storageKey="test-tree" />);
  expect(screen.getByRole('treeitem', { name: 'Offer' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('treeitem', { name: 'Title' })).toBeNull();
});
it('does not forward keyboard navigation or action clicks to canvas handlers', () => {
  const callbacks = props(); const windowKey = jest.fn(); window.addEventListener('keydown', windowKey);
  try {
    render(<LayerTreePanel {...callbacks} />);
    const title = screen.getByRole('treeitem', { name: 'Title' });
    act(() => title.focus()); fireEvent.keyDown(title, { key: 'ArrowDown' });
    expect(windowKey).not.toHaveBeenCalled();
    fireEvent.click(within(title).getByTitle('layers.hide'));
    expect(callbacks.onSelect).not.toHaveBeenCalled();
    expect(callbacks.onUpdate).toHaveBeenCalledWith(pages[0].elements[0], 0, { hidden: true });
  } finally { window.removeEventListener('keydown', windowKey); }
});
it('keeps closed pages out of the DOM and searches all 6000 leaves in a large document', () => {
  const large = Array.from({ length: 150 }, (_, page) => ({ id:`large-${page}`,elements:Array.from({length:40},(_,index)=>element(`P${page}-E${index}`)) }));
  render(<LayerTreePanel {...props()} pages={large} sharedElements={[]}/>);
  expect(screen.getAllByRole('treeitem')).toHaveLength(192);
  expect(screen.queryByRole('treeitem',{name:'P149-E39'})).toBeNull();
  fireEvent.change(screen.getByRole('textbox',{name:'layerTree.search'}),{target:{value:'P149-E39'}});
  expect(screen.getByRole('treeitem',{name:'P149-E39'})).toBeVisible();
  expect(screen.getAllByRole('treeitem')).toHaveLength(3);
});

it('opens the target leaf menu and routes an action to its own page, not the active page', () => {
  const callbacks = props(); const onAction = jest.fn();
  render(<LayerTreePanel {...callbacks} onAction={onAction} />);
  fireEvent.click(screen.getByRole('treeitem', { name: 'Page 2' }));
  fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'Second' }), { clientX: 30, clientY: 50 });
  expect(screen.getByRole('menu', { name: 'Second' })).toBeVisible();
  fireEvent.click(screen.getByRole('menuitem', { name: 'layers.duplicate' }));
  expect(onAction).toHaveBeenCalledWith(1, { type: 'duplicate', id: 'Second' });
  expect(screen.queryByRole('menu')).toBeNull();
});

it('supports the keyboard menu, arrows and Escape with focus returned to the row', () => {
  render(<LayerTreePanel {...props()} onAction={jest.fn()} />);
  const row = screen.getByRole('treeitem', { name: 'Title' });
  act(() => row.focus()); fireEvent.keyDown(row, { key: 'F10', shiftKey: true });
  const rename = screen.getByRole('menuitem', { name: 'layerTree.rename' });
  expect(rename).toHaveFocus();
  fireEvent.keyDown(rename, { key: 'ArrowDown' });
  expect(screen.getByRole('menuitem', { name: 'layers.duplicate' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(screen.queryByRole('menu')).toBeNull(); expect(row).toHaveFocus();
});

it('disables inherited locked mutations and preserves duplication', () => {
  render(<LayerTreePanel {...props()} pages={[{ ...pages[0], layerTree: [{ ...pages[0].layerTree![0], locked: true } as any] }]} onAction={jest.fn()} />);
  fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'Amount' }));
  expect(screen.getByRole('menuitem', { name: 'contextMenu.delete' })).toBeDisabled();
  expect(screen.getByRole('menuitem', { name: 'layers.lock' })).toBeDisabled();
  expect(screen.getByRole('menuitem', { name: 'layers.duplicate' })).toBeEnabled();
});

it('keeps multi-selection when right-clicking a selected peer and groups the same scope', () => {
  const callbacks = props(); const onAction = jest.fn();
  render(<LayerTreePanel {...callbacks} pages={[{ id: 'one', elements: [element('a'), element('b')] }]}
    primary="a" selected={new Set(['a', 'b'])} onAction={onAction} />);
  fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'b' }));
  expect(callbacks.onSelect).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('menuitem', { name: 'layerGroups.group' }));
  expect(onAction).toHaveBeenCalledWith(0, { type: 'group', ids: expect.arrayContaining(['a', 'b']), name: 'layerGroups.defaultName' });
});
