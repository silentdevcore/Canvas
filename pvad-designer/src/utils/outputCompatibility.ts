import { registryEntry, type RegisteredElementType } from '@/data/elementRegistry';
import type { SimpleElement } from '@/types';

export type OutputMode = 'pdf' | 'word';
/** native: same element in the output · simplified: reduced but meaningful · placeholder: text annotation only · missing: not rendered */
export type SupportLevel = 'native' | 'simplified' | 'placeholder' | 'missing';

/**
 * How WordDocumentExporter (src/Infrastructure/PVAD.Infrastructure.Word) renders each element type
 * with the default Word fidelity (WordFidelityV2 = true). Types without an entry fall into its
 * `default:` branch, which writes a textual placeholder. Kept in sync with the exporter by
 * outputCompatibility.test.ts, which reads the exporter's switch cases.
 */
export const WORD_SUPPORT: Readonly<Record<string, Exclude<SupportLevel, 'missing'>>> = {
  text: 'native', richtext: 'native', link: 'native', table: 'native', image: 'native', pagenumber: 'native',
  rect: 'native', shape: 'native', circle: 'native', line: 'native', arrow: 'native',
  footnote: 'native', endnote: 'native', bookmark: 'native', comment: 'native', toc: 'native', contentcontrol: 'native',
  date: 'native', dropdown: 'native',
  signature: 'simplified', field: 'simplified', textarea: 'simplified', checkbox: 'simplified', note: 'simplified',
  optionlist: 'simplified', number: 'simplified', qrcode: 'simplified', barcode: 'simplified',
  draw: 'placeholder', watermark: 'placeholder', highlight: 'placeholder', pageboundary: 'placeholder',
  area: 'placeholder', subsection: 'placeholder',
};

export function supportLevel(type: string, mode: OutputMode): SupportLevel {
  if (mode === 'word') return WORD_SUPPORT[type] ?? 'placeholder';
  const entry = registryEntry(type as RegisteredElementType);
  return entry && !(entry.supportedModes as readonly OutputMode[]).includes('pdf') ? 'missing' : 'native';
}

export interface CompatibilityIssue { element: SimpleElement; page: number | null; level: Exclude<SupportLevel, 'native'> }
export interface CompatibilityReport { mode: OutputMode; native: number; issues: CompatibilityIssue[] }

/** Elements whose output differs from the canvas in the chosen mode, in document order. */
export function compatibilityReport(pages: { elements: SimpleElement[] }[], shared: SimpleElement[], mode: OutputMode): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];
  let native = 0;
  const visit = (element: SimpleElement, page: number | null) => {
    const level = supportLevel(element.type, mode);
    if (level === 'native') native++; else issues.push({ element, page, level });
  };
  shared.forEach(element => visit(element, null));
  pages.forEach((page, index) => page.elements.forEach(element => visit(element, index)));
  return { mode, native, issues };
}
