/**
 * Sections of the "Create invoice" view and when a finding is shown.
 *
 * Validation itself is unchanged (`validateInvoice`); this module only decides presentation:
 * which section a finding belongs to, and whether the user should see it yet. A finding becomes
 * visible once its field was edited and left (touched), or once the user asked for a check.
 * Blocking still uses every finding, visible or not, so nothing can be generated early.
 */

import type { EInvoiceStandard } from './invoiceModel';
import type { InvoiceFinding } from './invoiceValidation';

export type InvoiceSectionId = 'standard' | 'document' | 'seller' | 'buyer' | 'lines' | 'layout';

export const INVOICE_SECTIONS: readonly InvoiceSectionId[] = [
  'standard', 'document', 'seller', 'buyer', 'lines', 'layout',
];

/** Maps an invoice path (as used in findings) onto its section. */
export function sectionOf(field: string): InvoiceSectionId {
  if (field.startsWith('seller')) return 'seller';
  if (field.startsWith('buyer.')) return 'buyer';
  if (field.startsWith('lines')) return 'lines';
  if (['standard', 'version', 'profile'].includes(field)) return 'standard';
  return 'document';
}

export interface SectionStatus {
  id: InvoiceSectionId;
  /** Blocking findings in this section, whether visible or not. */
  open: number;
  /** Warnings in this section. */
  warnings: number;
  complete: boolean;
}

export function sectionStatuses(
  findings: readonly InvoiceFinding[],
  hasLayout: boolean,
): SectionStatus[] {
  return INVOICE_SECTIONS.map(id => {
    if (id === 'layout') return { id, open: 0, warnings: 0, complete: hasLayout };
    const own = findings.filter(finding => sectionOf(finding.field) === id);
    const open = own.filter(finding => finding.severity === 'error').length;
    return {
      id,
      open,
      warnings: own.length - open,
      complete: open === 0,
    };
  });
}

/** Findings the user should see now. */
export function visibleFindings(
  findings: readonly InvoiceFinding[],
  touched: ReadonlySet<string>,
  revealAll: boolean,
): InvoiceFinding[] {
  if (revealAll) return [...findings];
  return findings.filter(finding => touched.has(finding.field));
}

/** The first blocking finding, in section order, for "show me what is missing". */
export function firstBlocking(findings: readonly InvoiceFinding[]): InvoiceFinding | undefined {
  const blocking = findings.filter(finding => finding.severity === 'error');
  return blocking.sort(
    (a, b) => INVOICE_SECTIONS.indexOf(sectionOf(a.field)) - INVOICE_SECTIONS.indexOf(sectionOf(b.field)),
  )[0];
}

/**
 * Maps an input id back onto the invoice path a finding uses, so leaving an input marks the
 * matching finding as touched. Inverse of `fieldInputId`.
 */
export function fieldFromInputId(id: string): string | null {
  if (!id.startsWith('einv-')) return null;
  const line = /^einv-line-(\d+)-(.+)$/.exec(id);
  if (line) return `lines[${line[1]}].${line[2] === 'taxCategory' ? 'taxCategoryCode' : line[2]}`;
  const rest = id.slice('einv-'.length);
  const party = /^(seller|buyer)-(.+)$/.exec(rest);
  if (party) return `${party[1]}.${party[2].replace(/-/g, '.')}`;
  return rest;
}

/** Recognises the standard of an invoice XML from its root, for the check and attach views. */
export function sniffInvoiceStandard(xml: string): EInvoiceStandard | null {
  const head = xml.slice(0, 4096);
  if (/CrossIndustryInvoice/.test(head)) {
    if (/xrechnung/i.test(head)) return 'XRechnung';
    return /zugferd/i.test(head) ? 'ZUGFeRD' : 'FacturX';
  }
  if (/<(?:\w+:)?(Invoice|CreditNote)\b[^>]*urn:oasis:names:specification:ubl/.test(head)) return 'XRechnung';
  return null;
}
