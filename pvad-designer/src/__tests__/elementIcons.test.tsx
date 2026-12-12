/** @jest-environment jsdom */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { FiBookOpen, FiCode, FiFileText, FiGrid, FiLayers } from 'react-icons/fi';
import { ELEMENT_ICONS } from '@/components/Editor/elementIcons';
import { ELEMENT_REGISTRY } from '@/data/elementRegistry';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('element icons', () => {
  test('every registered element type has an icon', () => {
    const missing = ELEMENT_REGISTRY.map(entry => entry.type).filter(type => !ELEMENT_ICONS[type]);
    expect(missing).toEqual([]);
  });

  test('no two element types share a symbol', () => {
    const types = Object.keys(ELEMENT_ICONS);
    expect(new Set(Object.values(ELEMENT_ICONS)).size).toBe(types.length);
  });

  test('element symbols do not repeat the workspace rail symbols', () => {
    for (const rail of [FiGrid, FiBookOpen, FiFileText, FiLayers, FiCode]) expect(Object.values(ELEMENT_ICONS)).not.toContain(rail);
  });

  test('every icon renders a stroked 24 px SVG that inherits the text color', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    try {
      for (const [type, Icon] of Object.entries(ELEMENT_ICONS)) {
        act(() => root.render(createElement(Icon, { className: 'probe' })));
        const svg = container.querySelector('svg');
        expect([type, svg?.getAttribute('viewBox')]).toEqual([type, '0 0 24 24']);
        expect(svg?.getAttribute('stroke')).toBe('currentColor');
        expect(svg?.getAttribute('class')).toContain('probe');
      }
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });
});
