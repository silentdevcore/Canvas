import type { ChartDefinition, PvadChartType } from './chart/types';
import { ELEMENT_TYPES, type RegisteredElementType } from './data/elementRegistry';

/**
 * Every element type the designer can place. This runtime array is the authoritative list — the
 * `ElementType` union is derived from it, and the documentation element catalog is drift-guarded
 * against it (see src/docs/elementCatalog.ts and its test).
 */
export { ELEMENT_TYPES };
export type ElementType = RegisteredElementType;

/** Transport-safe layout types shared by the Designer and headless consumers. */
export type Affine = [number, number, number, number, number, number];
export type LayerNode = { kind: 'element'; elementId: string } |
  { kind: 'group'; id: string; name: string; children: LayerNode[]; hidden?: boolean; locked?: boolean };

export interface AccessibilityProperties {
  role: 'Document' | 'Part' | 'Sect' | 'Div' | 'P' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6' | 'L' | 'LI' | 'Lbl' | 'LBody' | 'Table' | 'TR' | 'TH' | 'TD' | 'Span' | 'Link' | 'Figure' | 'Form';
  customRole?: string;
  namespaceUri?: string;
  isArtifact?: boolean;
  parentElementId?: string;
  readingOrder?: number;
  language?: string;
  alternateText?: string;
  actualText?: string;
  tableHeaderScope?: 'None' | 'Row' | 'Column' | 'Both';
  tableHeaderIds?: string[];
}

export interface CellBorderSide {
  color?: string;
  width?: number;
}

/** Per-cell table styling. Sparse: addressed by row/col; unset properties fall back to table defaults. */
export interface CellStyle {
  row: number;
  col: number;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  borderColor?: string;
  borderWidth?: number;
  borderTop?: CellBorderSide;
  borderRight?: CellBorderSide;
  borderBottom?: CellBorderSide;
  borderLeft?: CellBorderSide;
  padding?: number;
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

export interface SimpleElement {
  layoutTransform?: Affine;
  id: string;
  type: ElementType;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  accessibility?: AccessibilityProperties;
  content?: string;
  style?: Record<string, any>;
  // Data binding (template engine)
  binding?: string;
  expression?: string;
  formatter?: string;
  /** `rowTemplateMode` (tables): repeat the row after the header per entry instead of the whole table. */
  repeat?: { dataPath: string; templateId: string; rowTemplateMode?: boolean };
  /** Data binding that differs for one document language (content, expression, condition, fallback, table cells). */
  dataOverrides?: Record<string, DataOverride>;
  // QR code
  qrValue?: string;
  qrSize?: number;
  // Barcode
  barcodeValue?: string;
  barcodeType?: string;
  // Signature
  signatureLabel?: string;
  // Rich text
  htmlContent?: string;
  // Form fields
  fieldLabel?: string;
  fieldName?: string;
  placeholder?: string;
  required?: boolean;
    // Chart
  chart?: ChartDefinition;
  chartType?: PvadChartType;
  chartData?: Record<string, any>;
  // Select / list / radio
  options?: string[];
  selectedValue?: string;
  multiSelect?: boolean;
  ordered?: boolean;
  listStyle?: string;
  // Link
  href?: string;
  linkTarget?: '_blank' | '_self';
  // Button action
  buttonAction?: string;
  // Number
  numberValue?: number;
  numberStyle?: 'decimal' | 'currency' | 'percent' | 'scientific' | 'ordinal';
  numberDecimals?: number;
  numberCurrency?: string;
  numberLocale?: string;
  // Image
  assetId?: string;
  fitMode?: 'contain' | 'cover' | 'fill' | 'none';
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
  focalX?: number;
  focalY?: number;
  preserveAspectRatio?: boolean;
  // Advanced document elements
  watermarkMode?: 'text' | 'image';
  pageScope?: 'current' | 'all' | 'first' | 'last' | 'range' | 'odd' | 'even';
  pageRange?: string;
  visibleExpression?: string;
  locked?: boolean;
  hidden?: boolean;
  noteTitle?: string;
  noteBody?: string;
  noteAuthor?: string;
  noteCollapsed?: boolean;
  arrowMode?: 'straight' | 'elbow' | 'curved';
  arrowDirection?: 'right' | 'left' | 'up' | 'down';
  arrowRotation?: number;
  startMarker?: 'none' | 'filled' | 'open' | 'dot' | 'diamond' | 'square' | 'circle' | 'arrow';
  endMarker?: 'none' | 'filled' | 'open' | 'dot' | 'diamond' | 'square' | 'circle' | 'arrow';
  drawTool?: 'pen' | 'highlighter' | 'eraser';
  pathData?: string;
  language?: string;          // BCP-47 tag: "ar", "zh", "en", "he", etc.
  textDirection?: 'ltr' | 'rtl';
  elementLanguage?: string;   // undefined = visible in all language tabs; set to BCP-47 tag = own element for that language only
  elementGroup?: string;      // shared ID between an element and its language mirrors — used to find/delete all siblings
  langOverrides?: Record<string, { x?: number; y?: number; width?: number; height?: number; rotation?: number }>; // per-language position/rotation overrides
  dateMode?: 'static' | 'render' | 'binding';
  dateFormat?: string;
  locale?: string;
  timezone?: string;
  fallbackText?: string;
  markMode?: 'rectangle' | 'text';
  checkState?: 'checked' | 'cross' | 'dot' | 'empty';
  pageBoundaryMode?: 'start' | 'end';
  numberingFormat?: 'current' | 'total' | 'pageOfTotal' | 'roman' | 'alphabetic';
  startNumber?: number;
  prefix?: string;
  suffix?: string;
  // Table
  headerRow?: boolean;
  footerRow?: boolean;
  headerBgColor?: string;
  zebraEnabled?: boolean;
  zebraColor?: string;
  columnWidths?: number[];
  cellData?: string[][];
  columnAlignments?: ('left' | 'center' | 'right')[];
  cellStyles?: CellStyle[];
  // Named style reference
  styleName?: string;
  characterStyle?: string;
  // Footnote / endnote
  footnoteText?: string;
  footnoteRef?: string;
  // Bookmark
  bookmarkName?: string;
  bookmarkTarget?: string;
  // Word-native comment
  commentAuthor?: string;
  commentDate?: string;
  commentText?: string;
  commentId?: string;
  // Content control
  contentControlType?: 'richText' | 'plainText' | 'datePicker' | 'comboBox' | 'picture';
  contentControlTag?: string;
  contentControlTitle?: string;
  contentControlPlaceholder?: string;
  // Track changes revision
  revisionType?: 'insert' | 'delete' | 'format';
  revisionAuthor?: string;
  revisionDate?: string;
  revisionId?: string;
  // Auto-hyphenation
  autoHyphenation?: boolean;
  // Heading level (for TOC generation)
  headingLevel?: 1 | 2 | 3 | null;
  // Form accessibility / ordering
  tabIndex?: number;
  // Per-field validation
  validationMin?: number;
  validationMax?: number;
  validationPattern?: string;
  // Table of contents element config
  tocEntries?: Array<{ text: string; level: 1 | 2 | 3; page: number }>;
  tocTitle?: string;
  tocShowPageNumbers?: boolean;
  tocShowLeaderDots?: boolean;
  tocMinLevel?: 1 | 2 | 3;
  tocMaxLevel?: 1 | 2 | 3;
}

export interface PageGuide { id: string; axis: 'x' | 'y'; position: number; locked?: boolean }

export interface Page {
  guides?: PageGuide[];
  layerTree?: LayerNode[];
  id: string;
  elements: SimpleElement[];
  layout?: PageLayoutSettings;
  extensionData?: Record<string, unknown>;
}

export interface PageLayoutSettings {
  width?: number;
  height?: number;
  orientation?: 'portrait' | 'landscape';
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundImageFit?: 'contain' | 'cover' | 'fill' | 'tile';
  margins?: { top: number; right: number; bottom: number; left: number };
  bleedSize?: number;
}

/**
 * The electronic-invoice document a template carries, when it is an invoice.
 *
 * It lives on the template rather than in its own store slice so the existing
 * Designer persistence and autosave pipeline carries it without a second code path:
 * `useDesignerTemplateAutosave` snapshots the whole template, so the invoice inherits
 * the two-second debounce, the revision conflict handling, the offline state and the
 * unsaved-changes warning. Reloading a server draft restores it the same way.
 *
 * The shape is deliberately structural (`unknown`-free but dependency-free) so
 * `types.ts` does not import the e-invoice feature module and create a cycle. The
 * authoritative types live in `features/e-invoice/invoiceModel.ts`, and
 * `features/e-invoice/designerDocument.ts` converts between the two.
 */
export interface TemplateEInvoiceState {
  /** The canonical invoice document. One copy; never duplicated for preview or export. */
  invoice: Record<string, any>;
  /** Selected standard, maintained version and profile. */
  settings: { standard: string; version: string; profile: string };
  /** Which maintained invoice template was inserted, if any. */
  templateId?: string;
  /** Stable Designer-only identities for invoice lines, kept parallel to `invoice.lines`. */
  lineIds?: string[];
  /** Schema version of this payload, so a later reader can migrate it. */
  schemaVersion: 1;
}

export interface ProjectCodeWorkspace {
  schemaVersion: '1.0';
  revision: number;
  baseTemplateRevision: number;
  jsonDraft: string;
  cSharpModelDraft: string;
  cSharpPdfDraft: string;
  cSharpBase64Draft: string;
  canonicalDesignJson: string;
  sourceMap?: unknown;
}

export interface Template {
  sharedLayerTree?: LayerNode[];
  id: string;
  name: string;
  category: string;
  thumbnail?: string;
  description: string;
  data?: Record<string, any>;
  persistence?: {
    id: string;
    revision: number;
    status: string;
  };
  eInvoice?: TemplateEInvoiceState;
  projectExtensionData?: Record<string, unknown>;
  projectCodeWorkspace?: ProjectCodeWorkspace;
}

export type LayerDirection = 'front' | 'forward' | 'backward' | 'back';

// ── Named Style System ───────────────────────────────────────────────────────

export type StyleType = 'paragraph' | 'character' | 'list' | 'table';

export interface NamedStyle {
  id: string;
  name: string;
  type: StyleType;
  basedOn?: string;
  nextStyle?: string;
  style: Record<string, any>;
}

// ── Document Protection ──────────────────────────────────────────────────────

export interface DocumentProtection {
  enabled: boolean;
  mode: 'readOnly' | 'comments' | 'trackedChanges' | 'formFields';
  passwordHash?: string;
}

// ── PDF Encryption (PVAD Standard Security Handler) ────────────────

export interface PdfEncryptionPermissions {
  print: boolean;
  modify: boolean;
  copy: boolean;
  annotate: boolean;
  fillForms: boolean;
  extractAccessibility: boolean;
  assemble: boolean;
  printHighResolution: boolean;
}

export interface PdfEncryption {
  enabled: boolean;
  userPassword: string;   // open-document password (empty = opens without a prompt)
  ownerPassword: string;  // required and distinct from userPassword when AES permissions are restricted
  algorithm: 'Aes256' | 'Rc4_128' | 'Aes128';
  permissions: PdfEncryptionPermissions;
}

// ── Custom Document Properties ───────────────────────────────────────────────

export interface CustomDocumentProperty {
  name: string;
  value: string;
  type: 'text' | 'number' | 'boolean' | 'date';
}

// ── Localized Properties ─────────────────────────────────────────────────────

/** Per-language replacement of an element's data binding; unset fields keep the element's own value. */
export interface DataOverride {
  content?: string;
  htmlContent?: string;
  expression?: string;
  visibleExpression?: string;
  fallbackText?: string;
  cellData?: string[][];
}

export type DataFieldType = 'text' | 'number' | 'date' | 'boolean' | 'list' | 'object';

/** A field of the document's data. List fields end in "[]"; their entries are "items[].qty". */
export interface DataField {
  path: string;
  type: DataFieldType;
  /** Text with one value per language: `{ "de": …, "en": … }`. */
  translatable?: boolean;
}

export interface DataSample { name: string; data: unknown }

/** The document's data: field schema and named sample data; stored with the document. */
export interface DataSource {
  name?: string;
  fields: DataField[];
  samples: DataSample[];
  activeSample: number;
}

export interface LocalizedProperty {
  key: string;           // template variable name without {{ }}, e.g. "SUBJECT"
  scope: 'global' | 'own';
  // 'global': placeholder appears in ALL language PDFs; each language fills its own value via localizedValues
  // 'own':    placeholder exists ONLY in the language identified by ownerLanguage
  ownerLanguage?: string;                   // set only when scope === 'own'
  localizedValues: Record<string, string>;  // { de: "Hallo Welt", ar: "مرحبا" }
}

export interface PageSettings {
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape';
  backgroundColor: string;
  backgroundImage: string;
  backgroundImageFit: 'contain' | 'cover' | 'fill' | 'tile';
  margins: { top: number; right: number; bottom: number; left: number };
  headerEnabled: boolean;
  headerHeight: number;
  headerFirstPageDifferent: boolean;
  headerOddEvenDifferent: boolean;
  footerEnabled: boolean;
  footerHeight: number;
  footerFirstPageDifferent: boolean;
  footerOddEvenDifferent: boolean;
  bleedSize: number;
  gridVisible: boolean;
  snapToGrid: boolean;
  gridSize: number;
  unit: 'px' | 'pt' | 'mm' | 'cm' | 'in';
  showMarginGuide: boolean;
  showSafeArea: boolean;
  pagination: {
    autoBreaks: boolean;
    repeatTableHeader: boolean;
    keepWithNext: boolean;
    sectionStartBehavior: 'continue' | 'new-page' | 'odd-page' | 'even-page';
    orphanLines: number;
    widowLines: number;
  };
  metadata: { title: string; author: string; subject: string; keywords: string };
  pageNumbering: {
    enabled: boolean;
    format: 'current' | 'total' | 'pageOfTotal' | 'roman' | 'alphabetic';
    startNumber: number;
    prefix: string;
    suffix: string;
    showOnFirstPage: boolean;
    placement: 'none' | 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  };
  globalWatermark: {
    enabled: boolean;
    mode: 'text' | 'image';
    content: string;
    opacity: number;
    rotation: number;
    scale: number;
    pageScope: 'all' | 'first' | 'last' | 'range' | 'odd' | 'even';
    pageRange: string;
    color: string;
    fontSize: number;
  };
  cropMarks: boolean;
  exportDefaults: {
    quality: 'screen' | 'ebook' | 'printer' | 'prepress';
    embedFonts: boolean;
    compressImages: boolean;
    accessibilityTagged: boolean;
  };
  // Named style system
  namedStyles?: NamedStyle[];
  // Document protection
  protection?: DocumentProtection;
  // PDF encryption (password protection + permissions)
  encryption?: PdfEncryption;
  // Archival PDF output. Encryption is incompatible with PDF/A.
  complianceProfile?: 'None' | 'PdfA2B' | 'PdfA3B';
  // Accessible PDF output. Export is blocked until required semantics are complete.
  accessibilityProfile?: 'None' | 'PdfUa1';
  // Custom document properties
  customProperties?: CustomDocumentProperty[];
  // Track changes
  trackChanges?: boolean;
  // Multi-language localization
  systemLanguage?: string;                // source/default language for fallback resolution
  activeLanguages?: string[];           // user-selected active BCP-47 language tags
  dataSource?: DataSource;              // field schema and sample data (data binding)
  localizedProperties?: LocalizedProperty[];
  extensionData?: Record<string, unknown>;
  targetLanguage?: string;                // selected export/preview language
}
