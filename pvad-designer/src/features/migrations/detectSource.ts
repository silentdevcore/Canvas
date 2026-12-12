/** Recognizes the migration source (framework) of a dropped file or pasted code on the client. */
export interface DetectableProvider {
  providerKey: string;
  displayName: string;
  domain: string;
  kind: string;
  inputs?: Array<{ id: string; fileExtensions: string[] }>;
}

export interface SourceDetection<P extends DetectableProvider> {
  /** Candidates, best first. Exactly one means the source was recognized. */
  candidates: P[];
  reason: 'namespace' | 'content' | 'extension' | 'none';
}

// C# namespaces that identify a library. More specific patterns come first where names overlap.
const NAMESPACE_PATTERNS: Array<[string, RegExp]> = [
  ['pdftools-toolbox', /\bPdfTools\.Toolbox\b/],
  ['pdftools', /\bPdfTools\b(?!\.Toolbox)/],
  ['active-pdf', /\bactivePDF\b/i],
  ['apryse', /\bpdftron\b|\bApryse\b/],
  ['aspose-pdf', /\bAspose\.Pdf\b/],
  ['devexpress-report', /\bDevExpress\.XtraReports\b/],
  ['devexpress-pdf', /\bDevExpress\.Pdf\b/],
  ['dspdf', /\bGrapeCity\.Documents\.Pdf\b|\bDs\.Documents\.Pdf\b/],
  ['foxit-pdf', /\busing\s+foxit\b/i],
  ['gembox-pdf', /\bGemBox\.Pdf\b/],
  ['iron-pdf', /\bIronPdf\b/],
  ['itext7', /\biText\.(Kernel|Layout|IO|Forms)\b/],
  ['leadtools-pdf', /\bLeadtools\.Pdf\b/],
  ['nutrient', /\bGdPicture\b|\busing\s+Nutrient\b/],
  ['pdfkitnet', /\bPdfKitNet\b|\bTallComponents\b/],
  ['spire-pdf', /\bSpire\.Pdf\b/],
  ['syncfusion-pdf', /\bSyncfusion\.Pdf\b/],
  ['aspose-cells', /\bAspose\.Cells\b/],
  ['closedxml', /\bClosedXML\b/],
  ['epplus', /\bOfficeOpenXml\b/],
  ['gembox-spreadsheet', /\bGemBox\.Spreadsheet\b/],
  ['npoi', /\bNPOI\b/],
  ['spire-xls', /\bSpire\.Xls\b/],
  ['spreadsheetlight', /\bSpreadsheetLight\b/],
  ['syncfusion-xlsio', /\bSyncfusion\.XlsIO\b/],
];

const extensionOf = (fileName: string) => {
  const dot = fileName.lastIndexOf('.');
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
};

export function detectMigrationSource<P extends DetectableProvider>(
  fileName: string | null,
  text: string | null,
  providers: readonly P[],
): SourceDetection<P> {
  const usable = providers.filter(provider => provider.providerKey !== 'auto');
  const byKey = (key: string) => usable.find(provider => provider.providerKey === key);

  if (text) {
    const head = text.slice(0, 200_000);
    // Instant JSON and ActiveReports JS share the .json extension; their content tells them apart.
    if (/"format"\s*:\s*"https:\/\/(pspdfkit\.com|nutrient\.io)\/instant-json/i.test(head) && byKey('nutrient-viewer'))
      return { candidates: [byKey('nutrient-viewer')!], reason: 'content' };
    if (/"ReportSections"\s*:|"\$schema"\s*:\s*"[^"]*activereports/i.test(head) && byKey('activereports-js'))
      return { candidates: [byKey('activereports-js')!], reason: 'content' };
    if (/\bPSPDFKit\.load\(|\bNutrientViewer\.load\(/.test(head) && byKey('nutrient-viewer'))
      return { candidates: [byKey('nutrient-viewer')!], reason: 'content' };
    const matches = NAMESPACE_PATTERNS
      .filter(([, pattern]) => pattern.test(head))
      .map(([key]) => byKey(key))
      .filter((provider): provider is P => !!provider);
    const unique = matches.filter((provider, index) => matches.indexOf(provider) === index);
    if (unique.length > 0) return { candidates: unique, reason: 'namespace' };
  }

  const extension = fileName ? extensionOf(fileName) : '';
  if (extension && extension !== '.pdf') {
    const byExtension = usable.filter(provider => (provider.inputs ?? [])
      .some(input => input.id !== 'pdf' && input.fileExtensions.some(value => value.toLowerCase() === extension)));
    if (byExtension.length > 0) return { candidates: byExtension, reason: 'extension' };
  }
  return { candidates: [], reason: 'none' };
}
