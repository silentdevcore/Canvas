/** @jest-environment jsdom */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useWorkspacePanels } from '@/hooks/useWorkspacePanels';
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;
let user = 'alice';
let organization = 'org';
let panels: ReturnType<typeof useWorkspacePanels>;
function Probe() { panels = useWorkspacePanels(user, organization); return null; }
const render = () => act(() => root.render(<Probe />));
beforeEach(() => {
  localStorage.clear(); user = 'alice'; organization = 'org';
  host = document.createElement('div'); document.body.append(host); root = createRoot(host); render();
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
it('switches away from a hidden active panel and can restore all panels', () => {
  act(() => panels.select('layers'));
  act(() => panels.toggle('layers'));
  expect(panels.active).toBe('elements');
  act(() => panels.toggle('elements'));
  act(() => panels.toggle('pages'));
  expect(panels.leftVisible).toBe(false);
  act(() => panels.toggle('properties'));
  expect(panels.visible.properties).toBe(false);
  act(() => panels.reset());
  expect(panels.leftVisible).toBe(true);
  expect(Object.values(panels.visible).every(Boolean)).toBe(true);
});
it('restores saved preferences after remount', () => {
  act(() => panels.select('pages'));
  act(() => panels.toggle('properties'));
  act(() => root.unmount()); root = createRoot(host); render();
  expect(panels.active).toBe('pages'); expect(panels.visible.properties).toBe(false);
});
it('isolates account and organization changes without writing old preferences', () => {
  act(() => panels.toggle('properties'));
  user = 'bob'; render();
  expect(panels.visible.properties).toBe(true);
  act(() => panels.select('layers'));
  user = 'alice'; render();
  expect(panels.visible.properties).toBe(false); expect(panels.active).toBe('elements');
  organization = 'another'; render(); expect(panels.visible.properties).toBe(true);
});
it('does not select a hidden panel', () => {
  act(() => panels.toggle('layers')); act(() => panels.select('layers'));
  expect(panels.active).toBe('elements');
});
it('ignores malformed stored preferences', () => {
  localStorage.setItem('pvad.workspace-panels.v1:bob:org', '{broken');
  user = 'bob'; render(); expect(panels.leftVisible).toBe(true);
});
it('focus temporarily hides layout without changing persisted preferences and resets across accounts', () => {
  act(() => panels.select('layers')); act(() => panels.toggle('properties'));
  const saved = localStorage.getItem('pvad.workspace-panels.v1:alice:org');
  act(() => panels.setFocusMode(true));expect(panels.focusMode).toBe(true);
  expect(localStorage.getItem('pvad.workspace-panels.v1:alice:org')).toBe(saved);
  act(() => panels.setFocusMode(false));expect(panels.active).toBe('layers');expect(panels.visible.properties).toBe(false);
  act(() => panels.setFocusMode(true)); user = 'bob';render();expect(panels.focusMode).toBe(false);
  user = 'alice';render();expect(panels.focusMode).toBe(false);expect(panels.active).toBe('layers');
});
it('does not restore focus on remount', () => {
  act(() => panels.setFocusMode(true));act(() => root.unmount());root = createRoot(host);render();
  expect(panels.focusMode).toBe(false);
});
