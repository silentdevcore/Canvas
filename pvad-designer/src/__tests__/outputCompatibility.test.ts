/**
 * @jest-environment node
 */
import fs from 'node:fs';
import path from 'node:path';
import { compatibilityReport, supportLevel, WORD_SUPPORT } from '@/utils/outputCompatibility';
import { ELEMENT_REGISTRY } from '@/data/elementRegistry';
import type { SimpleElement } from '@/types';

const exporter = fs.readFileSync(path.join(process.cwd(), '..', 'src', 'Infrastructure', 'PVAD.Infrastructure.Word', 'WordDocumentExporter.cs'), 'utf8');
const switchStart = exporter.indexOf('case "text":');
const switchEnd = exporter.indexOf('default:', switchStart);
const handled = new Set([...exporter.slice(switchStart, switchEnd).matchAll(/case "([a-z]+)":/g)].map(match => match[1]));
// The exporter groups its placeholder-only types right before writing AppendUnsupportedPlaceholder.
const placeholderBlock = exporter.slice(exporter.indexOf('case "draw":'), exporter.indexOf('case "footnote":'));
const placeholders = new Set([...placeholderBlock.matchAll(/case "([a-z]+)":/g)].map(match => match[1]));

describe('output compatibility', () => {
  test('lists exactly the element types the Word exporter handles', () => {
    expect(Object.keys(WORD_SUPPORT).sort()).toEqual([...handled].sort());
  });

  test('placeholder-only types match the exporter', () => {
    const fromTable = Object.entries(WORD_SUPPORT).filter(([, level]) => level === 'placeholder').map(([type]) => type).sort();
    expect(fromTable).toEqual([...placeholders].sort());
  });

  test('unknown types fall back to the exporter default placeholder', () => {
    const unhandled = ELEMENT_REGISTRY.map(entry => entry.type).filter(type => !handled.has(type));
    expect(unhandled.length).toBeGreaterThan(0);
    for (const type of unhandled) expect(supportLevel(type, 'word')).toBe('placeholder');
  });

  test('PDF output misses only Word-only elements', () => {
    expect(supportLevel('footnote', 'pdf')).toBe('missing');
    expect(supportLevel('text', 'pdf')).toBe('native');
  });

  test('report counts native elements and lists the others in document order', () => {
    const element = (id: string, type: string) => ({ id, type, x: 0, y: 0, width: 10, height: 10 }) as SimpleElement;
    const report = compatibilityReport([{ elements: [element('a', 'text'), element('b', 'signature')] }, { elements: [element('c', 'watermark')] }],
      [element('s', 'image')], 'word');
    expect(report.native).toBe(2);
    expect(report.issues.map(issue => [issue.element.id, issue.page, issue.level])).toEqual([['b', 0, 'simplified'], ['c', 1, 'placeholder']]);
  });
});
