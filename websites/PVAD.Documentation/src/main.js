import sharedElementFacts from '../../../docs/content/element-facts.json';
import { mountHandbookGuides } from './handbook.js';
import { manifest as handbookManifest, sources as handbookSources } from './handbook-content.js';
import './site.css';
import { initializeBrowserTelemetry } from '../../shared/browserTelemetry.js';
import { bindSiteHeader, icon, renderSiteFooter, renderSiteHeader, syncOnWideScreens } from '../../shared/siteChrome.js';
import { companyPage, siteLinks } from '../../shared/siteLinks.js';
import { pvadVersion } from '../../shared/buildInfo.js';
import { demoRoute } from '../../shared/demoRoutes.js';
import pvadReleaseManifest from '../../../product-metadata/pvad-releases.json';
import designerFeatureManifest from '../../../product-metadata/designer-features.json';
import { initializeStorageNotice } from '../../shared/storageNotice.js';
import { bindStatusPage, renderStatusPage } from '../../shared/statusPages.ts';
import { presentRelease } from '../../shared/diagnosticPresentation.ts';
import pdfTrustCatalog from './pdfTrustCatalog.json';

initializeBrowserTelemetry({ application: 'documentation' });

const pvadReleases = pvadReleaseManifest.releases.map(presentRelease);
const designerFeatures = designerFeatureManifest.features;

const editorSections = [
  {
    title: 'Designer',
    status: 'Ready',
    text: 'Create and inspect PVADE document templates in the visual designer, then preview output and review JSON.',
  },
  {
    title: 'Project Files',
    status: 'Ready',
    text: 'Save and reopen portable PVADP (.pvadp) and Spreadsheet (.pvads) projects with editable content and validated image assets.',
  },
  {
    title: 'Templates',
    status: 'Preview',
    text: 'Understand pages, shared elements, bindings, repeats, and template structure before connecting data.',
  },
  {
    title: 'Page Layout',
    status: 'Ready',
    text: 'Mix portrait, landscape, and custom page sizes while keeping Canvas, Preview, PDF, image, Word, ODT, and HTML output aligned.',
  },
  {
    title: 'Elements',
    status: 'Preview',
    text: 'Use text, tables, charts, images, forms, shapes, and layout primitives consistently across templates.',
  },
  {
    title: 'Element Library',
    status: 'Ready',
    text: 'Find elements, synchronize personal favorites, and insert reusable blocks or complete page kits.',
  },
  {
    title: 'Localization',
    status: 'Ready',
    text: 'Configure active languages, localized properties, RTL text, language-scoped elements, and multi-language export behavior.',
  },
  {
    title: 'Data Binding',
    status: 'Ready',
    text: 'Connect elements to runtime data through bindings, expressions, visibility conditions, repeats, and localized property values.',
  },
  {
    title: 'PDF Viewer',
    status: 'Preview',
    text: 'Review PDFs, forms, annotations, and browser-side inspection workflows connected to demos.',
  },
  {
    title: 'PDF Trust',
    status: 'Ready',
    text: 'Generate, inspect, migrate, and troubleshoot signed, redacted, encrypted, archival, and accessible PDFs with explicit evidence and limitations.',
  },
  {
    title: 'PDF/A compliance',
    status: 'Preview',
    text: 'Generate, preflight, convert, and independently validate exact PDF/A profiles with documented limitations.',
  },
  {
    title: 'PDF/UA accessibility',
    status: 'Preview',
    text: 'Create tagged PDF/UA-1 output, remediate semantics in Designer, and complete human accessibility checks.',
  },
  {
    title: 'Spreadsheet',
    status: 'Preview',
    text: 'Import, map, edit, and export workbook-driven data flows for document automation.',
  },
  {
    title: 'Importer',
    status: 'Preview',
    text: 'Normalize incoming PDF, Office, image, and document files before migration or generation.',
  },
  {
    title: 'Export',
    status: 'Preview',
    text: 'Generate final outputs, downloadable artifacts, JSON, and code-oriented handoff files.',
  },
];

const editorDocs = [
  {
    title: 'Designer',
    status: 'Ready',
    purpose:
      'Use PVADE Designer as the visual workspace for creating, inspecting, and validating document templates before they are generated or migrated into application workflows.',
    whenToUse: [
      'You need to create or inspect a document template visually.',
      'You want to preview migrated report output before committing it to code.',
      'You need JSON inspection for handoff between design and implementation.',
    ],
    concepts: ['Template canvas', 'Pages and margins', 'Preview output', 'Design JSON', 'Migration handoff'],
    tasks: ['Open the live designer', 'Create or load a template', 'Preview output', 'Inspect JSON', 'Open a migrated report in the designer'],
    related: [
      { label: 'Live designer', href: siteLinks.designer },
      { label: 'Designer product page', href: companyPage('products/designer') },
      { label: 'Master-detail demo', href: `${siteLinks.demo}#try/report?d=grouped&s=short` },
      { label: 'Designer template demo', href: `${siteLinks.demo}#try/designer` },
    ],
  },
  {
    title: 'Project Files',
    status: 'Ready',
    purpose:
      'Use PVADP and PVADS when editable Designer work must be transferred, reviewed, archived as a working project, or reopened on another authorized PVADE installation.',
    whenToUse: [
      'You want to continue editing a PDF Designer document later or on another device.',
      'You need to exchange a Spreadsheet Designer workbook without converting it to XLSX first.',
      'You need a validated portable package whose images do not depend on the source organization asset store.',
    ],
    concepts: ['PVADP Project (.pvadp)', 'PVADS Project (.pvads)', 'Editable document JSON', 'Optional Code Workspace', 'Package-local assets', 'SHA-256 integrity', 'Schema compatibility'],
    tasks: ['Save a PDF project', 'Preserve Code Workspace drafts', 'Open a PDF project', 'Save a Spreadsheet project', 'Open a Spreadsheet project', 'Validate or inspect a package', 'Troubleshoot project diagnostics'],
    related: [
      { label: 'Native format specification', href: '../../docs/native-designer-project-formats.md' },
      { label: 'Designer image assets', href: '../../docs/architecture/designer-assets.md' },
      { label: 'Open Designer', href: siteLinks.designer },
    ],
    examples: [
      {
        title: 'Choose the correct project type',
        json: '{"pdfDesigner":"report.pvadp","spreadsheetDesigner":"forecast.pvads","finalOutputs":["report.pdf","forecast.xlsx"]}',
        note: 'PVADP and PVADS are editable project packages. They are deliberately incompatible with each other and are not final PDF or Spreadsheet delivery files.',
      },
      {
        title: 'Open safely',
        json: '1. Choose Open project in the matching Designer.\n2. Select a .pvadp or .pvads file.\n3. PVADE validates the package before changing the current document.\n4. Packaged images receive fresh organization-owned asset IDs.\n5. Use Undo to return to the previous document.',
        note: 'Passwords, authentication data, tenant asset IDs, external image URLs, executable content, and unverified archive entries are not accepted as portable project content.',
      },
      {
        title: 'Preserve code without executing it',
        json: '{"path":"components/code-workspace.json","schemaVersion":"1.0","securityClassification":"confidential-source"}',
        note: 'PVADP can carry JSON and C# drafts plus source maps as an optional integrity-protected component. Opening or inspecting the project never compiles or executes those drafts.',
      },
    ],
  },
  {
    title: 'PDF/A compliance',
    status: 'Preview',
    purpose:
      'Use PDF/A when a document must remain self-contained and reproducible for long-term preservation. PVADE documents the exact profile, generated evidence, conversion risks, and the boundary between first-party checks and independent conformance validation.',
    whenToUse: [
      'You are generating an archive copy with a defined PDF/A profile.',
      'You need to preflight or convert an existing PDF before archival storage.',
      'You must verify a PDF/A claim without treating metadata alone as proof.',
      'You need to understand why encryption, forms, annotations, or attachments block a selected profile.',
    ],
    concepts: ['PDF/A-2b', 'PDF/A-3b', 'Self-contained files', 'Embedded fonts and ToUnicode', 'ICC output intent', 'Preflight versus conversion', 'veraPDF evidence', 'Conversion loss and signature invalidation'],
    tasks: ['Generate PDF/A-2b', 'Generate PDF/A-3b with controlled attachments', 'Validate a PDF/A profile in the Viewer', 'Preflight an existing PDF', 'Convert an eligible existing PDF', 'Review independent validator reports', 'Correct PDF/A findings after migration'],
    related: [
      { label: 'PDF Viewer trust workflow', href: '#pdf-viewer-details' },
      { label: 'PDF Trust roadmap', href: '#pdf-trust-details' },
      { label: 'Download external PDF/A evidence', href: '#test-files-external' },
      { label: 'PDF encryption documentation', href: '#pdf-trust-details' },
      { label: 'PDF/A demo', href: `${siteLinks.demo}#try/pdfa` },
    ],
    examples: [
      {
        title: 'Choose a profile and validate independently',
        json: '{"profile":"PDF/A-2b","generator":"PVAD.Generator","firstPartyEndpoint":"POST /api/pvad/v1/pdf/compliance/validate","independentEvidence":"tools/pdfa/validate-pdfa.sh --profile 2b archive.pdf"}',
        note: 'The Generator creates PDF/A-2b only when PdfA2B is explicitly selected and supports PDF/A-3b where attachments have valid relationships. Ordinary PDF output remains the default. The Viewer and API expose profile, status, validator, evidence, and diagnostics. A production conformance claim requires the pinned official veraPDF report and a recorded second independent validator result. PVADE does not claim PDF/A-4 support.',
      },
      {
        title: 'Preflight before converting an existing PDF',
        json: '{"preflight":"POST /api/pvad/v1/pdf/compliance/preflight","convert":"POST /api/pvad/v1/pdf/compliance/convert","profile":"PdfA2b","allowSignatureInvalidation":false}',
        note: 'Preflight is read-only and returns ready, reviewRequired, or unsupported with stable diagnostics. Conversion is a full rewrite and can invalidate signatures; it is blocked for unsupported encryption, fonts, actions, interactive content, unsafe colour spaces, and other structures named in the report. The original source is never replaced on failure.',
      },
    ],
  },
  {
    title: 'PDF/UA accessibility',
    status: 'Preview',
    purpose:
      'Use PDF/UA guidance to create tagged, navigable documents for assistive technology. PVADE carries semantic roles, reading order, language, alternatives, table associations, and accessible form metadata from Designer JSON into tagged PDF, while separating automated evidence from human accessibility review.',
    whenToUse: [
      'You need a tagged PDF/UA-1 document with a defined accessibility profile.',
      'You are remediating missing roles, alternatives, labels, language, or table headers in Designer.',
      'You are importing or migrating a document and need to review semantic structure.',
      'You must combine automated PDF/UA validation with keyboard and screen-reader checks.',
    ],
    concepts: ['PDF/UA-1', 'Structure tree and parent tree', 'Reading order and MCIDs', 'Role mapping and artifacts', 'Language and document title', 'Alt text and ActualText', 'Table header associations', 'Accessible form labels and focus order', 'Matterhorn Protocol review'],
    tasks: ['Set document title and language', 'Inspect and correct element roles and reading order', 'Add image and chart alternatives', 'Define table headers and form labels', 'Generate PDF/UA-1', 'Run accessibility preflight and veraPDF', 'Perform keyboard, reading-order, and screen-reader review', 'Review imported semantic loss'],
    related: [
      { label: 'PDF Viewer trust workflow', href: '#pdf-viewer-details' },
      { label: 'PDF Trust roadmap', href: '#pdf-trust-details' },
      { label: 'Accessibility element reference', href: '#element-reference' },
      { label: 'Download external PDF/UA evidence', href: '#test-files-external' },
      { label: 'PDF/UA manual evidence template', href: '/downloads/pdf-trust/matterhorn-evidence.template.json' },
    ],
    examples: [
      {
        title: 'Generate and validate PDF/UA-1',
        json: '{"accessibilityProfile":"PdfUa1","title":"Accessible invoice","language":"en","claimInspection":"POST /api/pvad/v1/pdf/compliance/validate","independentValidation":"tools/pdfua/validate-pdfua.sh document.pdf"}',
        note: 'The Generator preflight fails closed with accessibility diagnostics displayed as PVADPDFUA codes, page references, and element IDs when required title, language, tagging, alternatives, table semantics, embedded fonts, or supported annotation semantics are missing. The compliance endpoint only detects the PDF/UA metadata claim and reports it as indeterminate; it is not a PDF/UA validator. Use the pinned veraPDF ua1 wrapper, follow the PDF/UA manual evidence template, and complete manual assistive-technology review. Passing automated validation is evidence for the tested profile, not a guarantee of usable accessibility.',
      },
      {
        title: 'Remediate before export',
        json: '{"role":"H1","readingOrder":1,"language":"en","alternateText":"Revenue trend chart","tableHeaderScope":"Column"}',
        note: 'Use the Designer Accessibility Inspector to correct semantics before exporting. Then test keyboard focus, logical reading order, form labels, table navigation, link names, and image or chart alternatives with assistive technology. Imported or migrated structure that cannot be proven is reported for review rather than silently marked accessible.',
      },
    ],
  },
  {
    title: 'Templates',
    status: 'Preview',
    purpose:
      'Templates define the reusable document model: page setup, shared content, bindings, variables, repeats, and validation expectations.',
    whenToUse: [
      'You are building reusable layouts for invoices, reports, statements, or receipts.',
      'You need to connect structured data to document output.',
      'You want shared headers, footers, or repeated sections across pages.',
    ],
    concepts: ['Page settings', 'Margins', 'Shared elements', 'Bindings', 'Repeats', 'Validation'],
    tasks: ['Define page size and margins', 'Add shared header or footer content', 'Bind fields to data', 'Validate required template structure'],
    related: [
      { label: 'Generator product page', href: companyPage('products/generator') },
      { label: 'Invoice demo', href: `${siteLinks.demo}#try/invoice` },
      { label: 'Open designer', href: siteLinks.designer },
    ],
  },
  {
    title: 'Page Layout',
    status: 'Ready',
    purpose:
      'Configure the physical layout of each page independently. Document defaults remain available for legacy pages, while explicit overrides support mixed orientation, custom dimensions, margins, backgrounds, and bleed in one document.',
    whenToUse: [
      'A report combines portrait detail pages with a landscape summary table.',
      'A cover or certificate requires a custom size or background.',
      'Imported PDF, DOCX, or ODT pages expose different physical layouts.',
    ],
    concepts: ['Document default', 'This page override', 'Effective layout', 'Mixed orientation', 'Bleed and trim box', 'Overflow diagnostics'],
    tasks: ['Change the active page layout', 'Apply one layout to every page', 'Reset an override', 'Duplicate or add a page with inherited geometry', 'Review clipping warnings', 'Export mixed layouts'],
    related: [
      { label: 'Templates', href: '#templates-details' },
      { label: 'Export', href: '#export-details' },
      { label: 'Open designer', href: siteLinks.designer },
    ],
    image: {
      src: '/images/designer/mixed-page-layout.png',
      alt: 'PVADE Designer preview showing portrait, landscape, and custom-sized pages in one document',
      caption: 'Each page uses its own effective dimensions, orientation, margins, background, and bleed settings.',
    },
    examples: [
      {
        title: 'Portrait, landscape, and custom pages',
        json: `{
  "pageSettings": {
    "width": 595,
    "height": 842,
    "orientation": "portrait",
    "margins": { "top": 36, "right": 36, "bottom": 36, "left": 36 }
  },
  "pages": [
    { "id": "portrait", "elements": [] },
    { "id": "landscape", "layout": { "width": 842, "height": 595, "orientation": "landscape" }, "elements": [] },
    {
      "id": "custom",
      "layout": {
        "width": 420,
        "height": 420,
        "orientation": "portrait",
        "backgroundColor": "#f8fafc",
        "margins": { "top": 24, "right": 30, "bottom": 24, "left": 30 },
        "bleedSize": 9
      },
      "elements": []
    }
  ]
}`,
        note: 'Pages without layout inherit pageSettings. Width and height are canonical; orientation normalizes contradictory dimensions.',
      },
      {
        title: 'Designer workflow',
        json: `1. Select the page in the page strip.
2. Open Page Settings and edit Paper, Background, Margins, or Bleed.
3. Review the Override badge and any clipping warning.
4. Choose Apply to all pages to make this the document default, or Reset to document default to remove only this page override.
5. Preview and export; each page keeps its effective physical dimensions.`,
        note: 'Changing page geometry never scales or moves existing elements automatically. This makes clipping explicit and reversible.',
      },
    ],
  },
  {
    title: 'Elements',
    status: 'Preview',
    purpose:
      'Elements are the building blocks of a PVADE template: text, images, tables, charts, shapes, lines, form controls, and layout primitives.',
    whenToUse: [
      'You need to place content precisely on a document page.',
      'You are mapping report items from another designer into PVAD.',
      'You want consistent styling and layout behavior across generated output.',
    ],
    concepts: ['Text elements', 'Images', 'Tables', 'Charts', 'Shapes and lines', 'Forms', 'Absolute positioning'],
    tasks: ['Add and position elements', 'Style text and tables', 'Map charts from report designers', 'Use lines and shapes for report fidelity'],
    related: [
      { label: 'Element Reference', href: '#element-reference' },
      { label: 'Text element', href: '#text-block-element' },
      { label: 'Canvas and Live Preview guide', href: '../../docs/guides/PVAD.Designer-Preview.md' },
      { label: 'Chart report demo', href: `${siteLinks.demo}#try/report?d=chart&s=short` },
      { label: 'Designer product page', href: companyPage('products/designer') },
      { label: 'Report migration guide', href: '#report-designer-migration' },
    ],
  },
  {
    title: 'Element Library',
    status: 'Ready',
    purpose:
      'Use the Designer sidebar to find individual elements, keep personal favorites, and insert reusable content without rebuilding common document sections.',
    whenToUse: [
      'You repeatedly use the same text, field, table, chart, or layout elements.',
      'You want a prepared invoice, book, certificate, presentation, report, or form section.',
      'You need to add complete pages while preserving undo, autosave, bindings, localization, and RTL settings.',
    ],
    concepts: ['Elements mode', 'Content mode', 'Personal favorites', 'Blocks', 'Page kits', 'Safe insertion'],
    tasks: ['Search the element catalog', 'Add or remove favorites', 'Preview and insert a block', 'Insert a complete page kit', 'Review scaling warnings'],
    related: [
      { label: 'Element Reference', href: '#element-reference' },
      { label: 'Templates', href: '#templates-details' },
      { label: 'Open designer', href: siteLinks.designer },
    ],
  },
  {
    title: 'Localization',
    status: 'Ready',
    purpose:
      'Localization controls document language variants: active language tabs, localized property values, own-language content, RTL text direction, language-specific element positions, and single or multi-language export.',
    whenToUse: [
      'You need one template to produce multiple language versions.',
      'You need Arabic, Hebrew, Farsi, Urdu, or other RTL output.',
      'Some text, positions, or elements differ per language.',
    ],
    concepts: ['System language', 'Active languages', 'Localized properties', 'Global vs Own property scope', 'Element language scope', 'RTL direction', 'Multi-language ZIP export'],
    tasks: ['Enable active languages', 'Add localized properties', 'Use {{KEY}} placeholders in element content', 'Set language and textDirection on text elements', 'Export current language or all languages'],
    related: [
      { label: 'Localization guide', href: '#localization-details' },
      { label: 'Open designer', href: siteLinks.designer },
      { label: 'Export docs', href: '#export-details' },
    ],
    examples: [
      {
        title: 'Localized properties',
        json: `{
  "pageSettings": {
    "systemLanguage": "de",
    "activeLanguages": ["de", "en", "ar"],
    "localizedProperties": [
      {
        "key": "SUBJECT",
        "scope": "global",
        "localizedValues": {
          "de": "Rechnung",
          "en": "Invoice",
          "ar": "فاتورة"
        }
      },
      {
        "key": "LEGAL_NOTE",
        "scope": "own",
        "ownerLanguage": "de",
        "localizedValues": { "de": "Pflichtangabe fuer Deutschland" }
      }
    ]
  }
}`,
        note: 'Global means the placeholder exists in all languages, with one value per language. Own means the placeholder exists only for its owner language.',
      },
      {
        title: 'Localized element content',
        json: `{
  "type": "text",
  "content": "{{SUBJECT}} #1001",
  "language": "ar",
  "textDirection": "rtl",
  "elementLanguage": "ar",
  "langOverrides": {
    "ar": { "x": 330, "y": 40, "rotation": 0 }
  }
}`,
        note: 'The preview/export resolver replaces {{SUBJECT}} for the active language and hides own-language elements in other language tabs.',
      },
    ],
  },
  {
    title: 'Data Binding',
    status: 'Ready',
    purpose:
      'Data binding connects templates to runtime payloads. Elements can read values through binding paths, calculate values through expressions, hide or show through visibleExpression, and repeat tables or regions over collections.',
    whenToUse: [
      'Your template should render customer, invoice, order, report, or dataset values.',
      'A field needs formatting or conditional visibility.',
      'Tables or report sections should repeat for each row in a dataset.',
    ],
    concepts: ['binding path', 'expression', 'visibleExpression', 'repeat', 'localized property resolver', 'field and form binding', 'formatter locale'],
    tasks: ['Set binding on an element', 'Use expression for calculated content', 'Use visibleExpression for conditional rendering', 'Configure repeat for data-driven rows', 'Preview with representative data'],
    related: [
      { label: 'Templates docs', href: '#templates-details' },
      { label: 'Element Reference', href: '#element-reference' },
      { label: 'Generator docs', href: '#pdf-sdk' },
    ],
    examples: [
      {
        title: 'Bound text and conditional visibility',
        json: `{
  "type": "text",
  "content": "Customer: {{customer.name}}",
  "binding": "customer.name",
  "expression": "customer.name",
  "visibleExpression": "customer.active == true",
  "style": { "fontSize": 14, "fontWeight": "bold" }
}`,
        note: 'Use binding for the primary data path, expression for calculated values, and visibleExpression when output depends on runtime data.',
      },
      {
        title: 'Repeated table rows',
        json: `{
  "type": "table",
  "binding": "invoice.items",
  "repeat": {
    "dataPath": "invoice.items",
    "rowTemplate": ["{{name}}", "{{quantity}}", "{{total}}"]
  },
  "cellData": [["Item", "Qty", "Total"]],
  "headerRow": true
}`,
        note: 'Repeat configuration turns a single table template into data-driven rows while keeping header/style metadata on the element.',
      },
    ],
  },
  {
    title: 'PDF Viewer',
    status: 'Preview',
    purpose:
      'The PDF Viewer supports browser-side review workflows for generated or imported PDFs, including forms, annotations, signature validation, timestamps, certificate trust, and explicit revocation results. Server-saved annotations belong to the signed-in organization. When upgrading older installations, export existing annotation sidecars whose ownership is verified, then open the PDF, import the sidecar JSON and save it in the correct organization. Unassigned legacy server files require operator-assisted recovery.',
    whenToUse: [
      'You need to review generated PDF output before release.',
      'You want to inspect forms and annotations in a browser workflow.',
      'You need to distinguish cryptographic integrity from signer trust and revocation evidence.',
      'You are tracking viewer parity against established PDF viewer products.',
    ],
    concepts: ['PDF preview', 'Forms', 'Annotations', 'PAdES B-B, B-T, B-LT, and B-LTA', 'PDF/A-2b', 'Document timestamps', 'Certificate trust', 'Revocation policy', 'Review tools', 'Viewer parity'],
    tasks: ['Open a generated PDF preview', 'Inspect form fields', 'Generate and validate PDF/A-2b', 'Create or validate long-term signatures', 'Add an independent document timestamp', 'Interpret trust and revocation separately', 'Review annotation workflows', 'Track viewer feature gaps'],
    related: [
      { label: 'PDF Viewer product page', href: companyPage('products/pdf-viewer') },
      { label: 'Viewer demo', href: `${siteLinks.demo}#try/viewer` },
      { label: 'Viewer guide', href: '#pdf-viewer-details' },
      { label: 'PDF Trust roadmap', href: '#pdf-trust-details' },
      { label: 'Download synthetic PDF Trust corpus', href: '#test-files-synthetic' },
      { label: 'Download independently validated PAdES corpus', href: '#test-files-pades' },
      { label: 'Download PAdES negative trust corpus', href: '#test-files-negative' },
      { label: 'Download external producer corpus', href: '#test-files-external' },
    ],
    examples: [
      {
        title: 'Generate PDF/A-2b',
        json: `var document = Pdf.CreateDocument();
document.FontLoader = new PdfFontLoader("fonts");
document.Info.Title = "Archive copy";
document.AddPage().DrawText("Archived content", 40, 800, new PdfDrawTextOptions {
  Language = "en"
});

document.Save("archive.pdf", new PdfSaveOptions {
  ComplianceProfile = PdfComplianceProfile.PdfA2B
});`,
        note: 'PDF/A-2b output uses PDF 1.7, catalog-referenced XMP identification, an embedded RGB ICC output intent, ToUnicode mappings, and embedded fonts. Generation fails closed for encryption, unembedded text fonts, interactive form fields, and review annotations. Arbitrary attachments belong to a later PDF/A-3 workflow and are not accepted by this PDF/A-2b generator. Existing PDFs use the separate preflight and conversion workflow below.',
      },
      {
        title: 'Validate a PDF/A claim',
        json: `POST /api/pvad/v1/pdf/compliance/validate
Content-Type: multipart/form-data

file=@archive.pdf`,
        note: 'The Viewer and API report the exact profile, status, validator name, validation time, evidence, and stable rule diagnostics with PVAD display aliases. A metadata string outside the catalog is only an unverified claim. The current PVADE validator is structural. Run tools/pdfa/validate-pdfa.sh with profile 2b or 3b to retain a machine-readable report from the pinned official veraPDF container. A recorded pass from a second standards-based or commercial validator, such as Adobe Acrobat Preflight, is still required before making a production conformance claim; merely opening a PDF in a reader is not validation evidence.',
      },
      {
        title: 'Preflight and convert an existing PDF',
        json: `POST /api/pvad/v1/pdf/compliance/preflight
Content-Type: multipart/form-data

file=@source.pdf

POST /api/pvad/v1/pdf/compliance/convert
Content-Type: multipart/form-data

file=@source.pdf
allowSignatureInvalidation=false`,
        note: 'Preflight returns ready, reviewRequired, or unsupported without changing the source. The converter preserves visible PDF objects and replaces PDF/A identification metadata and the RGB output intent. It blocks encryption, unembedded fonts, unsupported color spaces, interactive forms, PDF/A-2 attachments, JavaScript and additional actions, forbidden Launch or multimedia actions, hidden or non-printing annotations, external stream dependencies, non-default transfer functions, and metadata that cannot be synchronized safely. URI, GoTo, and GoToR links are not rejected merely because they reference a destination. PDF/A-3 retains embedded files only when PVADE can establish valid file relationships and associations. Findings include stable diagnostics and affected PDF object numbers. A source with invisible signature fields is reviewRequired because the required full rewrite invalidates and removes those signatures; conversion proceeds only after explicit approval. Visible signature appearances remain unsupported until they can be flattened without visual loss. A blocked or failed conversion returns no PDF and the original remains unchanged. PVADE does not yet claim an exhaustive ISO rule implementation for every annotation appearance, optional-content, transparency-group, soft-mask, blend-space, and rendering-intent combination.',
      },
      {
        title: 'Inspect through a tenant-scoped job',
        json: `POST /api/pvad/v1/pdf/trust/inspect/jobs
Content-Type: multipart/form-data

file=@source.pdf

GET /api/pvad/v1/jobs/{jobId}
GET /api/pvad/v1/jobs/{jobId}/result
POST /api/pvad/v1/jobs/{jobId}/cancel`,
        note: 'The Viewer uses this asynchronous path. The upload, job, report, and immutable audit correlation are tenant-scoped. Inspection content expires after one hour by default and transient input and result objects are purged after the first successful result download. Cancelling the Viewer request also cancels queued work. The protected synchronous /api/pvad/v1/pdf/trust/inspect endpoint remains available for compatibility.',
      },
      {
        title: 'On-Premise trust policy',
        json: `{
  "PdfTrust": {
    "RevocationEvidence": {
      "Enabled": false,
      "AllowedHosts": ["pki.example.com"],
      "CrlPaths": ["App_Data/trust/company-root.crl"],
      "OcspResponsePaths": ["App_Data/trust/signer.ocsp"],
      "CacheDirectory": "App_Data/pdf-trust/revocation-cache",
      "MaximumResponseBytes": 4194304,
      "NetworkTimeoutSeconds": 10,
      "MaximumOcspAgeHours": 24
    },
    "ValidationPolicy": {
      "UseSystemTrustStore": true,
      "CustomTrustAnchorPaths": ["App_Data/trust/company-root.pem"],
      "IntermediateCertificatePaths": ["App_Data/trust/company-intermediates.pem"],
      "RevocationMode": "Offline",
      "RevocationFlag": "ExcludeRoot",
      "AllowCertificateDownloads": false,
      "NetworkTimeoutSeconds": 10
    }
  }
}`,
        note: 'Custom anchors are server configuration, never request input. Supplied CRLs and OCSP responses are server-owned configuration as well. NoCheck is the default. Offline uses configured or cached evidence. Online retrieval is disabled by default and accepts only certificate-declared HTTPS CRL and OCSP endpoints whose exact host is allowlisted. AIA issuer certificates use the same exact-host HTTPS policy. Redirects are rejected, responses are bounded, signatures, certificate binding, responder authorization, and validity windows are verified, and cache bytes are protected with ASP.NET Core Data Protection. Operating-system certificate downloads remain disabled; PVADE resolves AIA intermediates only through this controlled provider.',
      },
      {
        title: 'Interpret validation results',
        json: `{
  "integrityStatus": 0,
  "certificateStatus": 0,
  "revocationStatus": 2,
  "padesProfile": "B-LTA",
  "timestampStatus": 0,
  "timestampRevocationStatus": 2,
  "historicalRevocationStatus": 0,
  "timestampHistoricalRevocationStatus": 0,
  "isDocumentTimestamp": false,
  "archiveTimestampStatus": 0,
  "archiveTimestampTime": "2026-08-28T08:05:00Z",
  "archiveTimestampAuthoritySubject": "CN=PVADE Example TSA",
  "revocationEvidence": [{
    "kind": 0,
    "status": 0,
    "source": "cache:pki.example.com",
    "thisUpdate": "2026-08-28T08:00:00Z",
    "nextUpdate": "2026-08-29T08:00:00Z"
  }],
  "embeddedValidationMaterial": {
    "certificateCount": 3,
    "crlCount": 1,
    "ocspResponseCount": 2,
    "vriEntryCount": 1,
    "status": 0
  },
  "isCertification": true,
  "certificationStatus": 1,
  "certification": {
    "level": 2,
    "status": 1,
    "fieldLockStatus": 4,
    "disallowedChangeCount": 1,
    "disallowedChanges": [
      "Object 4 0 R: an object unrelated to form filling or signing was modified."
    ],
    "lockedFields": []
  }
}`,
        note: 'Status values are valid=0, invalid=1, indeterminate=2, unsupported=3, and notApplicable=4. Evidence kind 0 is CRL and 1 is OCSP. Valid integrity proves that signed bytes were not changed. It does not by itself prove signer identity or non-revocation. Indeterminate revocation must never be presented as valid. PVADE rejects malformed or overlapping byte ranges, signature gaps that do not match /Contents, and non-whitespace bytes after the final complete revision. It also rejects later revisions that redefine a signature object, remove it from the current AcroForm tree, bind one signature to multiple fields, or wrap an older signature in a newly introduced field. PVADE reports or creates B-LT only when a valid VRI key binds to the exact CMS signature value, the RFC 3161 signature timestamp is trusted, and embedded evidence validates every non-root signer and TSA certificate at that trusted time. B-LTA additionally requires a later trusted RFC 3161 document timestamp covering the B-LT revision. Independent document timestamps are created through POST /api/pvad/v1/pdf/signatures/timestamp and appear as separate DocTimeStamp entries in the Viewer. Long-term signing uses the server trust policy and fails closed when complete evidence is unavailable. A DocMDP certification signature must cover the first signed revision and must be the signature referenced by the catalog /Perms entry. PVADE then enforces the certified permission level against every later incremental revision: level 1 allows no changes, level 2 allows form filling and additional signatures, and level 3 additionally allows annotations. Malformed, duplicate, mismatched, or late DocMDP declarations invalidate certification rather than producing a warning-only result. Document timestamps and DSS long-term validation material stay permitted at every level so that archival extension does not break certification. FieldMDP locks are enforced separately, so filling a locked field is reported as a certification breach even when DocMDP would allow form filling. PVADE resolves objects the way a conforming reader does: it reads the trailer /XRefStm of hybrid-reference files, reports when the classic table and that stream disagree, and reports object definitions that no cross-reference revision references instead of treating appended bytes as document content. Parse limits bound nesting, collection sizes, object counts, decoded stream bytes, CCITT dimensions, and decompression ratio, and any document that trips a limit or contains unreferenced definitions is reported with an invalid structure rather than a valid one. Saving is an explicit choice between two strategies. An incremental update appends a revision and preserves the original bytes, which is what keeps existing signatures valid. A full rewrite emits a single revision containing the objects reachable from the trailer and removes orphaned payloads, which is the required strategy whenever earlier revisions or detached sensitive data must not survive; it renumbers objects deterministically, rebuilds the cross-reference table and /Size, derives /ID from the written body so the same input produces identical bytes, and refuses to run on a signed document unless the caller accepts that it invalidates those signatures. Both strategies reparse and validate their output before returning it. Redaction preflight is separate from applying a redaction. POST /api/pvad/v1/pdf/redactions/preflight never changes the uploaded document; it reports per region whether covered content is removable, reviewRequired, or unsupported, and it names what PVADE cannot account for: pages whose content the importer did not model, partially covered text runs, any covered image whose reusable pixels cannot yet be purged, overlapping annotations and form field widgets whose values are not interpreted content, optional content, and recognized document-level carriers such as metadata, attachments, catalog actions, and earlier revisions. Counts and measurements are reported as evidence; covered text is never echoed back. A preflight result is not a redaction, and a removable result is not a claim that a document has been redacted. POST /api/pvad/v1/pdf/redactions/apply performs the redaction and requires its own permission, separate from preflight. It refuses when preflight reports content that cannot be confidently removed: sanitization resolves the recognized carriers it explicitly reports, while geometric ambiguity, images, layers, and unsupported structures block. Apply is a bounded edit, not a regeneration: only pages carrying a region are reserialized, reachable unaffected objects are preserved, unreachable payloads are pruned, and the result is saved as a full rewrite so no earlier revision retains the removed content. The result is then reparsed and verified by re-running region intersection and re-extracting text across the whole document, and a failed verification returns an error instead of the file. Each apply produces an audit record carrying the source and result hashes, the regions, the actor, the reason, the sanitizations applied, and the verification outcome, hashed in its canonical form so later change is detectable; the removed content never appears in it. The Viewer uses the same gated path and maps marks through each page CropBox and rotation: POST /api/pdf-viewer/annotations/redact/preflight reports coverage for the current marks, and POST /api/pdf-viewer/annotations/redact fails closed with 409 and the preflight report rather than returning a file it cannot stand behind. The audit record is returned in the PVAD-Redaction-Audit and PVAD-Redaction-Result-Sha256 response headers rather than written into the redacted document, because the reason and the actor would otherwise be disclosed to everyone who receives a file that was redacted to limit disclosure. New encrypted output from PVAD.Pdf, the Designer, and the WebApi defaults to the PDF 2.0 Standard Security Handler at revision 6, using /V 5 /R 6, selected AESV3 crypt filters, and AES-256-CBC for strings and streams. RC4-128 remains available only through the explicit Rc4_128 legacy option; AES-128 is available as an interoperability bridge for older readers. X.509 recipient encryption uses Adobe.PubSec with the AESV2 public-key profile, and the matching private key is required to open the document. The typed existing-PDF reader opens legacy RC4 and AES-128 documents, then validates /StrF, /StmF, and /EFF, rejects unsupported explicit /Crypt configurations, decrypts object streams before expanding compressed objects, and leaves cross-reference streams unencrypted. Either a user or owner password can authenticate. A /Perms integrity mismatch rejects the document instead of returning untrusted rights, and restricted permissions require a distinct owner password. A wrong password is rejected without indicating which password check was closer. Revision-6 passwords use the RFC 4013 SASLprep mappings, Unicode 3.2 prohibited and unassigned tables, NFKC normalization, bidirectional checks, UTF-8 encoding, and the 127-byte limit in both writer and reader. The Designer evaluates password-strength guidance locally and does not transmit or log the entered value. Password-protected existing PDFs can be changed through a full rewrite when the owner password and replacement encryption settings are supplied; decrypted objects remain in memory, the old encryption dictionary is removed, and one fresh encrypted revision is emitted with a new file key. PVADE refuses missing output encryption rather than returning plaintext, and encrypted incremental updates remain unsupported. Encrypting a document that already contains signatures is refused because the required signature-value exemption is not implemented. All cryptography comes from the platform, transient key material is cleared where runtime APIs permit, and passwords never appear in a report, diagnostic, or audit record. Archival conversion targets PDF/A-2b by default and accepts PDF/A-3b through the profile field on the compliance preflight and convert endpoints. PDF/A-3b generation is available for new documents, while existing-PDF conversion retains arbitrary embedded source files and attachments and gives each file specification the /AFRelationship and catalog /AF association the standard requires, while PDF/A-2b continues to block embedded files because that part does not permit them. Device-dependent colour in page and form content is converted to sRGB only for supported deterministic paths: DeviceCMYK, Indexed, and Separation or DeviceN with a supported tint transform and alternate space. Sampled functions use multilinear interpolation, and unknown calculator operators fail closed. The same deterministic paths convert bounded 8-bit samples in losslessly decodable image XObjects to DeviceRGB. Stencil and soft masks are preserved; JPEG, JPX, colour-key masks, oversized images, unsupported bit depths, and image colour spaces without a complete conversion path fail closed. Colored tiling Pattern streams are traversed and their deterministic colours are converted while the Pattern selection remains intact. Missing, malformed, uncolored, and shading patterns remain blocked because flattening or remapping them could change appearance or semantics. ICCBased without an explicit supported alternate, CalGray, CalRGB, Lab, unsafe inline images, shading resources, and unknown named spaces remain blocked. Only affected colour operators, image streams, and colored tiling pattern streams are rewritten, so unrelated content is not disturbed. The DeviceCMYK conversion is the one specified in ISO 32000-1 8.6.4.4: reproducible, not colorimetrically exact. PDF/A-4 is not offered, because it requires a mature PDF 2.0 writer and an independently corroborated validator policy; claiming it from identification metadata alone is what the trust rules forbid. Redaction preflight narrows coverage by the clipping paths in force, including those inherited from enclosing groups, so clipped content is not reported as covered where it never paints. It reports soft and stencil masks on images, soft masks set in the graphics state, pattern resources, and page or form transparency groups, because none of those can be resolved to a per-region answer without evaluating pixels. Apply sanitizes the carriers of covered content that are not page content: actions and additional actions wherever they occur, form field values on every field rather than only overlapping widgets, alternate and accessible descriptions, optional content, non-normal appearance streams such as down and rollover states, and page thumbnails. Covered image pixels are still not removed, so a document whose region covers an image remains blocked rather than partially redacted. Verification runs each recovery route as its own named check: residual covered elements and images, retained thumbnails, retained optional content, retained non-normal appearance streams, more than one revision, re-extracted text across the whole document, and a scan of the result bytes and every decodable stream for the removed text. That byte scan can miss residue inside a stream it cannot decode, but it never reports residue that is not there. The audit record is signed with a detached CMS signature over its canonical hash, using a dedicated audit key configured per deployment and deliberately separate from any document signing key, so compromising one cannot forge the other. When no audit key is configured the record keeps its hash and the response reports PVAD-Redaction-Audit-Signed as false, because a hash detects change but does not prove origin. The Viewer presents the same three steps separately. Preflight reports coverage and findings without changing the document, apply stays disabled until preflight reports the marks as removable, and a refusal is shown as the structured report naming the content that blocked it rather than as a message string. After a successful apply the Viewer shows the verification outcome and whether the audit record was signed. The workflow is localized in all six Designer languages.',
      },
      {
        title: 'Understand archival color conversion boundaries',
        json: `{
  "targetProfile": "PdfA2b",
  "colorPolicy": "sRGB",
  "iccEngine": "LittleCMS2",
  "unsupported": [
    "DeviceCMYK mesh shading",
    "Separation mesh shading",
    "DeviceN mesh shading"
  ]
}`,
        note: 'PVADE converts valid CalGray, CalRGB, and Lab colors from their complete calibration parameters. Embedded Gray, RGB, and CMYK ICC source profiles use LittleCMS and fail closed when the profile or native runtime is unavailable. Colored tiling Pattern streams are traversed; uncolored tiling patterns retain their identity while the base color space and every scn or SCN use are remapped to DeviceRGB. DeviceGray, DeviceRGB, calibrated, and embedded-ICC shadings are preserved. DeviceCMYK, Separation, DeviceN, mesh, missing, and malformed shadings remain blocked until interpolation and sample domains can be transformed without visual loss. Untagged DeviceCMYK uses the documented ISO 32000-1 approximation and is reproducible, not colorimetrically exact, because a destination output intent cannot reconstruct a missing source profile.',
      },
    ],
  },
  {
    title: 'PDF Trust',
    status: 'Ready',
    purpose:
      'Use the PDF Trust workflows when document integrity, signer trust, irreversible redaction, AES encryption, archival conformance, or accessibility evidence matters. PVADE reports exact profiles and explicit valid, invalid, indeterminate, unsupported, or not-applicable outcomes instead of a generic secure or compliant label.',
    whenToUse: [
      'You need to create or validate PAdES B-B, B-T, B-LT, or B-LTA signatures.',
      'Sensitive content must be removed rather than covered with a visual rectangle.',
      'A generated or existing PDF requires AES-256 password protection and permissions.',
      'You need PDF/A-2b, PDF/A-3b, or PDF/UA-1 output with retained validation evidence.',
      'A provider migration contains security, signature, redaction, archival, or accessibility settings.',
    ],
    concepts: ['Generator trust settings', 'Viewer Trust panel', 'Migration diagnostics', 'Trust API', 'PAdES profiles', 'Applied redaction', 'AES-256 revision 6', 'PDF/A-2b and PDF/A-3b', 'PDF/UA-1', 'Fail-closed operations'],
    tasks: ['Generate trusted output', 'Inspect in the Viewer', 'Apply and verify a redaction', 'Validate signatures and revocation', 'Migrate provider settings', 'Call the Trust API', 'Resolve a diagnostic'],
    related: [
      { label: 'PDF Viewer workflow', href: '#pdf-viewer-details' },
      { label: 'PDF/A compliance', href: '#pdf-a-compliance-details' },
      { label: 'PDF/UA accessibility', href: '#pdf-ua-accessibility-details' },
      { label: 'Generator examples', href: '../../docs/guides/PVAD.Pdf-Trust-Generator-Examples.md' },
      { label: 'Migration examples', href: '../../docs/guides/PVAD.Pdf-Trust-Migration-Examples.md' },
      { label: 'Existing PDF boundaries', href: '../../docs/architecture/existing-pdf-boundaries.md' },
      { label: 'PDF Trust files', href: '#test-files' },
      { label: 'Redaction demo', href: `${siteLinks.demo}#try/redact` },
      { label: 'Signature demo', href: `${siteLinks.demo}#try/sign` },
    ],
    images: [
      {
        src: '/images/pdf-trust/viewer-trust-desktop.png',
        alt: 'PVADP Viewer Trust panel showing a synthetic document inspection result',
        caption: 'UI demonstration with synthetic API fixtures. Trust inspection reports structure, encryption, signatures, PDF/A, PDF/UA, revisions, and diagnostics separately.',
      },
      {
        src: '/images/pdf-trust/viewer-signature-desktop.png',
        alt: 'PVADP Viewer signing-result interface with synthetic API fixtures',
        caption: 'UI demonstration with synthetic API fixtures, not a real signature-validation result. Signing reports the operation result without treating the visible appearance as validation evidence.',
      },
      {
        src: '/images/pdf-trust/viewer-compliance-desktop.png',
        alt: 'PVADP Viewer after PDF/A preflight and conversion of a synthetic document',
        caption: 'UI demonstration with synthetic API fixtures, not independent conformance evidence. Compliance preflight and conversion remain distinct operations with an explicit target profile.',
      },
      {
        src: '/images/pdf-trust/viewer-redaction-review-desktop.png',
        alt: 'PVADP Viewer comparison interface using synthetic redaction-result API fixtures',
        caption: 'UI demonstration with synthetic API fixtures. Applied redaction exposes preflight, verification, audit status, and original-versus-result comparison; this screenshot is not a removal-verification artifact.',
      },
    ],
    examples: [
      {
        title: 'Generator path',
        json: `var document = Pdf.CreateDocument();
document.Info.Title = "Trusted example";
document.AddPage().DrawText("Approved content", 48, 760);
document.Save("trusted.pdf", new PdfSaveOptions {
  Encryption = PdfEncryptionOptions.Aes256(
    userPassword: "reader-password",
    ownerPassword: "owner-password",
    permissions: PdfPermissions.Print)
});`,
        note: 'New encrypted output uses the PDF 2.0 Standard Security Handler with AES-256 revision 6. Password encryption is incompatible with PDF/A. Signing, PDF/A, and PDF/UA use their dedicated typed options and preflight rules; PVADE refuses contradictory settings instead of silently weakening them.',
      },
      {
        title: 'Viewer path',
        json: `1. Open the PDF Viewer and choose PDF Trust.
2. Run Inspect trust before changing the document.
3. Review integrity, certificate trust, revocation, profile, and diagnostics separately.
4. Run redaction preflight before Apply.
5. Compare the verified result with the preserved original and download the evidence.`,
        note: 'A redaction mark is only an instruction. Applied redaction uses a full rewrite, sanitizes supported carriers, reparses the output, verifies the covered regions, and blocks delivery if verification fails. Signature appearance is not evidence of cryptographic integrity or certificate trust.',
      },
      {
        title: 'Migration path',
        json: `{
  "sourceProvider": "Nutrient",
  "target": "PVADE",
  "securityPolicy": "review",
  "expectedDiagnostics": [
    "unsupported provider-only trust-store behavior",
    "signature-invalidating full rewrite",
    "manual accessibility review required"
  ]
}`,
        note: 'Migration maps only behavior that PVADE can prove. Provider-specific trust stores, remote signing services, unsupported encryption modes, or inferred accessibility remain review diagnostics. Automatic conversion never upgrades a visual mark or metadata claim into a security or conformance claim.',
      },
      {
        title: 'API path',
        json: `POST /api/pvad/v1/pdf/trust/inspect/jobs
POST /api/pvad/v1/pdf/signatures/sign
POST /api/pvad/v1/pdf/signatures/timestamp
POST /api/pvad/v1/pdf/redactions/preflight
POST /api/pvad/v1/pdf/redactions/apply
POST /api/pvad/v1/pdf/compliance/preflight
POST /api/pvad/v1/pdf/compliance/convert
POST /api/pvad/v1/pdf/compliance/validate`,
        note: 'All mutation endpoints require an authenticated tenant, the corresponding permission, entitlement and feature gate. Trust policy, anchors, revocation sources, TSA credentials, audit keys, and private keys remain server-owned. Trust diagnostics use PVAD display aliases over stable technical identifiers and never echo passwords, keys, removed text, or document contents.',
      },
      {
        title: 'Troubleshooting path',
        json: `invalid       Evidence proves the requested property failed.
indeterminate  Available evidence cannot establish the result.
unsupported    PVADE cannot safely process the encountered structure.
notApplicable  The property does not apply to this document.`,
        note: 'Keep the original file and the complete diagnostic report. Confirm the exact profile and validator version, check whether a signed file would require a full rewrite, verify fonts and color spaces for PDF/A, repair semantic roles for PDF/UA, and retry only after the blocking diagnostic is resolved. Never convert indeterminate or unsupported into success at the UI boundary.',
      },
    ],
  },
  {
    title: 'Electronic invoicing',
    status: 'Preview',
    purpose:
      'Produce, embed, read and validate Factur-X, ZUGFeRD and XRechnung invoice documents. PVADE reports structural recognition, PVADE business validation and official conformance as three separate states and never presents one as another. Peppol transport, national tax submission, accounting, payment and legal retention are external integrations, not PDF-engine capabilities.',
    whenToUse: [
      'You must issue a hybrid invoice whose visible page and embedded XML carry the same values.',
      'An existing PDF has to carry invoice XML without its visible pages changing.',
      'You need to read an invoice back out of a PDF byte for byte.',
      'You have to prove later what a validator said about a specific document, and with which artifact set.',
      'A provider migration contains invoice, PDF/A-3 attachment or invoice-validation calls.',
    ],
    concepts: ['Three validation states', 'Structural recognition', 'Official artifact sets', 'PDF/A-3 hybrid invoice', 'Incremental attachment', 'PDF and XML consistency', 'Retained validation evidence', 'Unknown XML preservation', 'Canonical invoice values'],
    tasks: ['Generate invoice XML', 'Create a hybrid PDF', 'Attach to an existing PDF', 'Inspect and extract', 'Validate and revalidate', 'Bind an invoice in the Designer', 'Migrate provider invoice calls'],
    related: [
      { label: 'Electronic invoicing guide', href: '../../docs/guides/PVAD.EInvoicing.md' },
      { label: 'PDF Trust workflow', href: '#pdf-trust-details' },
      { label: 'PDF/A compliance', href: '#pdf-a-compliance-details' },
      { label: 'Provider coverage', href: '../../docs/guides/PVAD.Unified-Migration-Provider-Coverage.md' },
      { label: 'E-invoice demo', href: `${siteLinks.demo}#try/einvoice` },
    ],
    examples: [
      {
        title: 'Supported versions and profiles',
        json: `Factur-X   1.09.2  CII                       MINIMUM, BASIC WL, BASIC, EN 16931, EXTENDED, EXTENDED-CTC-FR  factur-x.xml
ZUGFeRD    2.5.2   CII                       MINIMUM, BASIC WL, BASIC, EN 16931, EXTENDED                     factur-x.xml
XRechnung  3.0.2   UBL Invoice, CreditNote   XRECHNUNG                                                        xrechnung.xml`,
        note: 'One version per standard is maintained; any other version is rejected with the diagnostic displayed as PVADEINV012 instead of being silently accepted. ZUGFeRD and Factur-X share one technical hybrid format while keeping separate product identities, so ZUGFeRD 2.5.2 output uses the harmonized factur-x.xml filename and the Factur-X XMP namespace. Embedding XRechnung XML in a PDF/A-3 document is a PVADE workflow, not a claim that an XRechnung exchange requires a PDF.',
      },
      {
        title: 'The three validation states',
        json: `isStructurallyValid      Parsed under a bounded DTD-free reader and recognised as CII or UBL. Not a conformance claim.
display codes PVADEINV...   PVADE business validation: standard and profile agreement, arithmetic totals, required fields.
isConformanceValidated   Official conformance only, from a pinned artifact set.
conformanceStatus        validated | invalid | notEvaluated
validatorArtifactSetId   Which pinned official artifact set produced the verdict.
validatorArtifactSetSha256`,
        note: 'conformanceStatus notEvaluated means no artifact set was configured for that standard, version, profile and syntax. It does not mean the invoice is fine. An invoice is never reported as conformant on the strength of structural validation alone. No official FeRD/FNFE or KoSIT artifact is shipped yet, so every profile currently reports notEvaluated, and no independent validation result is asserted anywhere.',
      },
      {
        title: 'Designer path',
        json: `/pdf/e-invoice

Permission   designer.pdf.e-invoices.read (plus generate, create and validate per action)
Entitlement  generator
Feature gate designer.e-invoice
Saving       the existing Designer template pipeline: two-second autosave, revision conflict,
             offline state and unsaved-changes warning
Actions      Validate, Generate XML, Create PDF/A-3 hybrid invoice, Download, Open in PVADE Viewer`,
        note: 'The workspace edits one canonical invoice. The page elements the Canvas, the Live Preview and the exported PDF render are a projection of that object: regenerated whenever it changes, each keeping the binding path it came from, and never read back into the invoice. Tax groups and totals are read-only outputs computed by the same exact-decimal arithmetic the generator uses, because a total a user could overtype would be a second source of truth. Selecting a standard pins its maintained version and filters the profile list. Inserting a maintained layout is a single undoable transaction. Structural recognition, PVADE business validation and official conformance appear as three separate rows, and only a backend valid verdict - which comes only from a pinned official artifact set - reads as validated. The workspace is localized in English, German, French, Spanish, Italian and Arabic, with Arabic rendering right-to-left.',
      },
      {
        title: 'Generator path',
        json: `var options = new PvadEInvoiceOptions {
  Standard = PvadEInvoiceStandard.FacturX,
  Version = EInvoice.CurrentFacturXVersion,
  Profile = "EN 16931",
};
var xml = EInvoice.GenerateXml(invoice, options);
var hybrid = EInvoice.CreatePdf(invoice, options, fontLoader);`,
        note: 'PVADE calculates line nets, tax groups and totals: it rounds half away from zero at the currency minor-unit scale, groups tax by category code and rate, and orders the groups by rate then category. Choosing a rate, claiming an exemption and deciding what is taxable stay with the caller, because those are billing-domain decisions and PVADE does not make them for you.',
      },
      {
        title: 'Attach to an existing PDF',
        json: `POST /api/pvad/v1/pdf/e-invoices/attach/preflight
POST /api/pvad/v1/pdf/e-invoices/attach

allowArchiveConversion       rewrite a source that is not PDF/A-3b
allowSignatureInvalidation   accept removing existing signatures
replaceExistingInvoice       replace an invoice the PDF already carries
allowInconsistentPdf         values were not found in the visible page
preserveUnrecognized         store XML PVADE does not recognise, byte for byte`,
        note: 'A source that already identifies PDF/A-3b receives an incremental update, so the original bytes become the prefix of the result and no visible page can change. A source whose archival identification forbids embedded files is converted first, which is a rewrite and needs explicit approval. Every attachment is verified after it is written: the invoice is re-extracted byte for byte, the per-page content digests are compared, and the result is revalidated. A blocked operation returns 409 with the full preflight report and never modifies the source.',
      },
      {
        title: 'Inspect, extract and consistency',
        json: `POST /api/pvad/v1/pdf/e-invoices/inspect
POST /api/pvad/v1/pdf/e-invoices/extract

pdfConsistency.status  consistent | reviewRequired | notEvaluated
recognitionStatus      recognized | unrecognized | notXml
isEditable             false for preserved unknown XML`,
        note: 'A scanned or text-inaccessible PDF stays at notEvaluated. Missing text extraction is never treated as agreement, because that is the one false positive a reader could not detect. Amount matching covers the value own minor-unit scale as well as two-digit and thousand-separated forms, so an invoice in a currency with zero or three minor units is not flagged merely because of its scale. Extraction verifies the declared size and PDF checksum before returning any bytes.',
      },
      {
        title: 'Retained validation evidence',
        json: `GET  /api/pvad/v1/pdf/e-invoices/validations
GET  /api/pvad/v1/pdf/e-invoices/validations/{id}
GET  /api/pvad/v1/pdf/e-invoices/validations/export
POST /api/pvad/v1/pdf/e-invoices/validations/{id}/revalidate`,
        note: 'Each record is append-only and carries the tenant, actor, document checksum, container checksum, standard, version, profile, the three states, the validator artifact-set identifier and hash, the diagnostics as reported, and both timestamps. The database rejects an UPDATE outright and permits a DELETE only through the bounded retention path. Revalidation runs the currently configured artifact set over the same document bytes, proven identical by checksum, and stores the new verdict beside the old one so both remain provable. The evidence retention period has a separate configurable 3650-day default; active Legal Holds and later revalidation references preserve records from expiration cleanup. Production retention periods require approval.',
      },
      {
        title: 'Known limits',
        json: `No official FeRD/FNFE or KoSIT artifacts are shipped yet.
Independent validation results are not published yet.
Encrypted sources must be decrypted before an attachment.
An incremental attachment leaves earlier revisions intact.
notEvaluated consistency is not agreement.
100 MiB source PDF, 10 MiB invoice XML, 120 MiB output, 2000 synchronous lines.`,
        note: 'Peppol transport, national tax submission, accounting, payment and legal retention are external integrations, not PDF-engine capabilities. PVADE hands you an invoice document and an honest account of what it checked; sending it to an access point, filing it with a tax authority, posting it to a ledger, settling it or retaining it for a statutory period are things your own systems do. PVADE deliberately has no API for any of them.',
      },
    ],
  },
  {
    title: 'Spreadsheet',
    status: 'Preview',
    purpose:
      'Spreadsheet workflows connect workbook data, sheets, formulas, and mappings to document automation and export scenarios.',
    whenToUse: [
      'Your document output depends on workbook data.',
      'You need to import, map, or inspect spreadsheet structures.',
      'You are planning spreadsheet provider migration or export workflows.',
    ],
    concepts: ['Workbook import', 'Sheets', 'Cells', 'Formulas', 'Data mapping', 'Export flows'],
    tasks: ['Import workbook data', 'Inspect mapped sheets', 'Plan formula handling', 'Connect workbook data to document output'],
    related: [
      { label: 'Spreadsheet product page', href: companyPage('products/spreadsheet') },
      { label: 'Spreadsheet demo', href: `${siteLinks.demo}#try/spreadsheet` },
      { label: 'Migration guide', href: '#spreadsheet-code-migration' },
    ],
  },
  {
    title: 'Importer',
    status: 'Preview',
    purpose:
      'Importer workflows normalize incoming files so PDF, Office, image, and document inputs can enter designer, migration, or generation flows.',
    whenToUse: [
      'You need to accept existing customer or internal files.',
      'You want diagnostics for files that cannot map cleanly.',
      'You are preparing imported content for designer or migration handoff.',
    ],
    concepts: ['File detection', 'Normalization', 'Importer diagnostics', 'PDF chart confidence', 'Format-specific importers', 'Designer handoff'],
    tasks: ['Choose an input format', 'Select off, safe, or review for PDF chart recognition', 'Normalize the file', 'Review chart confidence and diagnostics', 'Compare or restore the original visual when available', 'Send imported content to Designer or Migration'],
    related: [
      { label: 'Importer product page', href: companyPage('products/importer') },
      { label: 'PVAD.Importer', href: '#api-reference' },
      { label: 'Convert to PDF demo', href: `${siteLinks.demo}#try/convert` },
      { label: 'PDF import demo', href: `${siteLinks.demo}#try/import` },
    ],
    examples: [
      {
        title: 'PDF chart recognition modes',
        json: `POST /api/document/import-pdf-engine?chartRecognition=safe
Content-Type: multipart/form-data

file=@report.pdf`,
        note: 'safe converts confidence 0.85+ candidates. review also returns marked candidates from 0.60 to 0.849. off retains ordinary PDF primitives.',
      },
      {
        title: 'Recognition result',
        json: `{
  "type": "chart",
  "chart": {
    "schemaVersion": 2,
    "type": "bar",
    "recognition": {
      "status": "reviewRequired",
      "confidence": 0.72,
      "sourceKind": "pdfVector",
      "diagnosticCode": "PVAD-PDF-CHART-102"
    }
  }
}`,
        note: 'The diagnostic code above is its display alias; established machine-readable identifiers remain stable. PVADE metadata round trips return confidence 1.0. Heuristic recognition is local and best effort.',
      },
    ],
  },
  {
    title: 'Export',
    status: 'Preview',
    purpose:
      'Export workflows turn designs, migrated reports, and generated document models into JSON, PDF output, demo artifacts, or code-oriented handoff files.',
    whenToUse: [
      'You need to download generated output or design JSON.',
      'You want to compare input, output, and source artifacts from demos.',
      'You need handoff artifacts for implementation or review.',
    ],
    concepts: ['Design JSON', 'PDF output', 'Demo artifacts', 'Code handoff', 'Download flows'],
    tasks: ['Export design JSON', 'Download generated output', 'Compare demo input and output', 'Use exported artifacts for implementation handoff'],
    related: [
      { label: 'Demo examples', href: '#demo-examples' },
      { label: 'Generator product page', href: companyPage('products/generator') },
      { label: 'API Reference', href: '#api-reference' },
    ],
  },
];

const pdfTrustDocumentation = editorDocs.find(({ title }) => title === 'PDF Viewer');
const pdfTrustValidationExample = pdfTrustDocumentation?.examples?.find(
  ({ title }) => title === 'Interpret validation results',
);
if (pdfTrustValidationExample) {
  pdfTrustValidationExample.note = pdfTrustValidationExample.note
    .replace(
      'partially covered text runs',
      'partially covered text runs whose original glyph bytes and positions cannot be resolved safely',
    )
    .replace(
      'Missing, malformed, uncolored, and shading patterns remain blocked because flattening or remapping them could change appearance or semantics.',
      'Uncolored tiling patterns retain their identity while their base color operands and resource declaration are converted atomically. DeviceGray, DeviceRGB, calibrated, and embedded-ICC shadings are preserved; DeviceCMYK, Separation, DeviceN, mesh, missing, and malformed shadings remain blocked.',
    )
    .replace(
      'ICCBased without an explicit supported alternate, CalGray, CalRGB, Lab, unsafe inline images, shading resources, and unknown named spaces remain blocked.',
      'Valid CalGray, CalRGB, and Lab spaces use their complete calibration parameters, and embedded Gray, RGB, and CMYK ICC profiles are transformed through LittleCMS. Invalid profiles, an unavailable native runtime, unsafe inline images, and unknown named spaces fail closed.',
    )
    .replace(
      'PVADE does not yet claim an exhaustive ISO rule implementation for every annotation appearance, optional-content, transparency-group, soft-mask, blend-space, and rendering-intent combination.',
      'The bounded PVADE structural validator checks annotation normal appearances, static AcroForm behavior, optional-content configuration names and order, ISO rendering intents, ISO blend modes, and decodable Form content used by transparency and soft masks. PDF/A-2 and PDF/A-3 transparency is preserved rather than incorrectly prohibited, and the required RGB output intent supplies the document blending colour space. Standards-level release evidence still comes from the pinned veraPDF profile and a recorded second independent validator, not from the first-party structural result alone.',
    )
    .replace(
      'The result is then reparsed and verified by re-running region intersection and re-extracting text across the whole document, and a failed verification returns an error instead of the file.',
      'The result is then reparsed and verified by re-running region intersection and re-extracting text inside each redacted region; equal text elsewhere remains legitimate. A failed verification returns an error instead of the file.',
    )
    .replace(
      'Verification runs each recovery route as its own named check: residual covered elements and images, retained thumbnails, retained optional content, retained non-normal appearance streams, more than one revision, re-extracted text across the whole document, and a scan of the result bytes and every decodable stream for the removed text. That byte scan can miss residue inside a stream it cannot decode, but it never reports residue that is not there.',
      'Verification runs supported recovery routes as named checks: residual covered elements and images, retained thumbnails, retained optional content, retained non-normal appearance streams, more than one revision, and re-extracted text inside each redacted region. PVADE does not use global raw-string equality as proof because PDF encodings can hide text and an equal string outside the region is not residue. The independently maintained recovery corpus pins externally produced Chrome and LibreOffice PDFs by SHA-256 and exercises encoded glyphs, compressed content, reusable resources, and malformed Flate payloads. Poppler pdftotext, Poppler pdfimages, and POSIX strings independently probe supported redacted output. Chrome clipping groups, unresolved reusable resources, and malformed streams fail closed; the no-recovery guarantee applies only to the documented supported corpus.',
    )
    .replace(
      'The audit record is returned in the PVAD-Redaction-Audit and PVAD-Redaction-Result-Sha256 response headers rather than written into the redacted document, because the reason and the actor would otherwise be disclosed to everyone who receives a file that was redacted to limit disclosure.',
      'The response returns the audit-record and result hashes, signed and timestamped status, and an authenticated retrieval location rather than writing audit data into the redacted document. PVADE persists the complete bounded record as append-only tenant evidence. When an RFC 3161 authority is configured, it timestamps the audit CMS signature and a timestamp failure prevents delivery of the redacted PDF. GET /api/pvad/v1/pdf/redactions/audits/{recordSha256} returns the evidence only within the active organization after rechecking its canonical hash, CMS signature, timestamp imprint, TSA signature, timestamping EKU, and recorded TSA identity; responses are never cached.',
    )
    .replace(
      'any covered image whose reusable pixels cannot yet be purged',
      'partially covered images whose samples, masks, filters, or colour spaces cannot be decoded and rewritten safely',
    )
    .replace(
      'while geometric ambiguity, images, layers, and unsupported structures block',
      'while malformed or oversized image codecs, unsupported JPX component layouts, unresolved graphics-state masks, malformed selected patterns, layers, and unsupported structures block',
    )
    .replace(
      'It reports soft and stencil masks on images, soft masks set in the graphics state, pattern resources, and page or form transparency groups, because none of those can be resolved to a per-region answer without evaluating pixels.',
      'It evaluates image masks and pattern selections only for paint operations that intersect a region. Bounded, decodable soft-mask and explicit-mask streams are cloned and scrubbed together with the main image; stencil images and colour-key masks are preserved safely. Valid tiling and shading pattern uses are removed with the containing paint element, and a pattern stream is pruned when its last use is removed. Unused patterns and uses outside the region do not block. Bounded grayscale/RGB JPX and embedded JBIG2 streams are decoded by bundled managed codecs; PVADE validates dimensions, segment boundaries, and JBIG2Globals before rewriting them as lossless data. Unsupported JPX component layouts, malformed codec data, unresolved graphics-state masks, malformed selected patterns, and page or form transparency groups remain blocked.',
    )
    .replace(
      'Covered image pixels are still not removed, so a document whose region covers an image remains blocked rather than partially redacted.',
      'Fully contained images are removed with their unreachable resources. For bounded 1-, 2-, 4-, 8-, and 16-bit images in resolvable named or custom colour spaces using raw, Flate, LZW, RunLength, or DCT/JPEG data, and for bounded grayscale/RGB JPX or embedded JBIG2 data, PVADE clones shared resources and zeroes only covered samples. Attached mask streams are cloned and scrubbed in the same region; inline replacements use an unambiguous ASCIIHex payload. Verification decodes the image and every attached mask and checks covered samples rather than trusting a marker. Malformed, mismatched, oversized, or unsupported codec cases fail closed.',
    );
}

if (pdfTrustDocumentation?.examples) {
  pdfTrustDocumentation.examples.push({
    title: 'Understand image redaction boundaries',
    json: `{
  "supportedPartialImages": [
    "Raw 1-, 2-, 4-, 8-, and 16-bit samples",
    "Resolvable named and custom colour spaces",
    "Flate, LZW, RunLength",
    "DCT/JPEG",
    "JPX with grayscale or RGB components",
    "Embedded JBIG2, including bounded JBIG2Globals",
    "Inline images without external mask streams",
    "Stencil, colour-key, soft-mask, and explicit-mask images"
  ],
  "blocked": [
    "JPX with unsupported component layouts",
    "standalone, malformed, or oversized JBIG2 data",
    "unresolvable colour spaces",
    "inline images with external mask streams",
    "recursive or malformed masks"
  ]
}`,
    note: 'A fully contained image is removed. A supported partially covered image is decoded locally, copied when its resource is shared, rewritten with zero-valued covered samples, and decoded again during verification. JPX and JBIG2 input is bounded and structurally checked before the managed codecs run; the original compressed payload is never copied into the replacement. The opt-in recovery harness checks supported text and masked-image output with pdftotext, pdfimages, and strings, while immutable external PDFs verify fail-closed behavior for unsupported structures. PVADE blocks apply when it cannot prove that the covered pixels can be removed safely.',
  });
}

const designerWorkflowSteps = [
  {
    title: 'Create or open a template',
    description: 'Start from an empty page, a gallery template, imported file, or migrated report output.',
    actions: ['Open PVADE Designer', 'Choose blank template, gallery item, import result, or migration handoff', 'Confirm page size and margins before placing content'],
    result: 'A template with at least one page and known page settings.',
  },
  {
    title: 'Add elements',
    description: 'Use the toolbar groups to place text, images, tables, charts, forms, shapes, and document helpers.',
    actions: ['Open the toolbar group', 'Click an element type', 'Place it on the active page', 'Use Element Reference when unsure about properties'],
    result: 'Editable elements are visible on the page and selectable.',
  },
  {
    title: 'Position and resize',
    description: 'Move elements using the design surface, then set exact x/y/width/height for predictable output.',
    actions: ['Drag the element on the page', 'Resize handles or edit geometry values', 'Use locked state for stable guides and shared elements'],
    result: 'The element layout matches the expected document geometry.',
  },
  {
    title: 'Edit properties',
    description: 'Use the properties panel for content, style, data binding, visibility, language, and element-specific options.',
    actions: ['Select an element', 'Edit content or element value', 'Set typography, color, border, and alignment', 'Add binding or visibleExpression when data-driven'],
    result: 'The selected element has the right visual style and data behavior.',
  },
  {
    title: 'Preview output',
    description: 'Preview often, especially after migration or when using bindings, tables, charts, forms, and page-level settings.',
    actions: ['Open preview', 'Check page flow and alignment', 'Review warnings/diagnostics if output differs', 'Return to Designer for corrections'],
    result: 'The visual output is close enough for export or review.',
  },
  {
    title: 'Export or hand off',
    description: 'Export JSON, generate PDF/output artifacts, or pass the design to code and demo workflows.',
    actions: ['Export design JSON', 'Generate PDF or selected output format', 'Download artifacts', 'Use source/output links in demos when available'],
    result: 'A portable design or generated artifact is ready for implementation or QA.',
  },
  {
    title: 'Open migrated report output',
    description: 'Report migrations produce editable PVADE design JSON; use Designer to verify layout fidelity and finish manual follow-ups.',
    actions: ['Run report designer migration', 'Review diagnostics', 'Click Open in Designer', 'Compare original report layout with converted PVADE design'],
    result: 'Migrated content is editable and remaining differences are visible.',
  },
];

const designerPanelReference = [
  ['Element Library', 'Switches between individual Elements and reusable Content blocks or page kits.'],
  ['Canvas / page surface', 'Shows the active page. Drag, resize, select, and inspect positioned elements.'],
  ['Properties panel', 'Edits geometry, content, style, binding, visibility, language, and element-specific fields.'],
  ['Preview', 'Renders the template output so layout, bindings, and export behavior can be checked.'],
  ['JSON / Export', 'Turns the design into handoff JSON or generated output artifacts.'],
  ['Migration handoff', 'Loads converted report designs so users can correct layout and complete manual follow-ups.'],
];

const elementLibraryGroups = [
  ['Favorites', 'Personal shortcuts synchronized across devices and organizations. The original category entry remains available.'],
  ['Text and Data', 'Text, rich text, numbers, dates, lists, variables, and data-oriented output.'],
  ['Forms and Input', 'Text fields, text areas, checkboxes, radio buttons, dropdowns, signatures, and form helpers.'],
  ['Tables and Charts', 'Tables, charts, repeat regions, and structured visual data.'],
  ['Media and Codes', 'Images, barcodes, QR codes, and media-oriented elements.'],
  ['Shapes and Layout', 'Lines, arrows, rectangles, shapes, guides, and layout regions.'],
  ['Document and Navigation', 'Links, bookmarks, comments, table of contents, page numbers, and document helpers.'],
  ['Word Elements', 'Word-specific elements. This group is shown only when the document mode supports it.'],
];

const contentLibraryReference = [
  ['Forms', 'Address, contact, personal, configurable field blocks, and a complete form page.'],
  ['Invoices', 'Header, customer details, item table, totals, and a complete invoice page.'],
  ['Books', 'Chapter title, body, bibliography, and a multi-page chapter kit.'],
  ['Certificates', 'Recipient, award text, signatures, and a complete certificate page.'],
  ['Presentations', 'Title, content, chart blocks, and a small slide deck.'],
  ['Reports', 'Report header, KPI, table, chart sections, and multi-page report kits.'],
];

const commonElementAttributes = sharedAttributeRows(sharedElementFacts.commonProperties);
const commonAttributeNotes = [['id', 'Unique id of the element inside the page. Generated by the designer.'],
  ['type', 'Element kind, for example "text", "image", "table", "chart", or "field".'],
  ['x / y', 'Position in page units from the top-left page corner. Defaults to points.'],
  ['width / height', 'Element box size in page units.'],
  ['name', 'Optional human-readable label for selection, search, and handoff.'],
  ['hidden', 'Keeps the element in the design but hides it from output.'],
  ['locked', 'Prevents accidental movement or editing in the designer.'],
  ['binding', 'Data path used to replace the value at render time.'],
  ['expression', 'Template expression evaluated during rendering.'],
  ['visibleExpression', 'Condition that decides whether the element is rendered.'],
  ['style', 'CSS-like style map. Unsupported keys are ignored by renderers.']];

const commonStyleAttributes = sharedAttributeRows(sharedElementFacts.styleProperties);
const styleAttributeNotes = [['fontSize', 'Font size in points.'],
  ['fontFamily', 'Font family name, for example Arial or Times New Roman.'],
  ['fontWeight', 'normal or bold.'],
  ['fontStyle', 'normal or italic.'],
  ['color', 'Text or foreground color as hex, rgb(), hsl(), or CSS color name.'],
  ['textAlign', 'left, center, right, or justify where supported.'],
  ['backgroundColor', 'Element fill/background color.'],
  ['borderColor / borderWidth', 'Border color and thickness.'],
  ['borderRadius', 'Corner radius in points where supported.'],
  ['padding', 'Inner spacing in points.'],
  ['lineHeight', 'Line height multiplier for text-like elements.'],
  ['opacity', 'Opacity from 0 to 1 where supported.'],
  ['rotation', 'Rotation in degrees.']];

const elementReferenceDocs = [
  {
    title: 'Text Block',
    type: 'text',
    category: 'Text Elements',
    status: 'Ready',
    description: 'Single- or multi-line text for headings, labels, paragraphs, totals, and migrated report textboxes.',
    addSteps: ['Open PVADE Designer.', 'In the toolbar open Text Elements.', 'Click Text.', 'Drag the element to the required position and resize the box.', 'Edit Content and typography in the properties panel.'],
    usage: ['Static label such as "Invoice".', 'Dynamic value with {{Customer.Name}} tokens.', 'Heading with headingLevel for Table of Contents generation.', 'Multi-line paragraph when the box height and lineHeight allow wrapping.'],
    attributeNotes: [['content', 'Text to render. Can contain {{tokens}}.'],
  ['headingLevel', 'Marks text as a heading for the TOC element.'],
  ['style.fontSize', "Value form: number. Font size in points."],
  ['style.fontFamily', "Value form: string. Font family."],
  ['style.fontWeight', "Value form: normal | bold. Text weight."],
  ['style.fontStyle', "Value form: normal | italic. Italic handling."],
  ['style.color', "Value form: string. Text color."],
  ['style.textAlign', "Value form: left | center | right | justify. Horizontal alignment inside the box."],
  ['style.lineHeight', "Value form: number. Useful for multi-line text."]],
    example: `{
  "id": "invoice-title",
  "type": "text",
  "x": 40,
  "y": 40,
  "width": 300,
  "height": 32,
  "content": "Invoice {{Number}}",
  "style": {
    "fontSize": 18,
    "fontWeight": "bold",
    "color": "#111827"
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Text',
      properties: ['Content', 'Font family', 'Font size', 'Weight', 'Alignment', 'Line height'],
      preview: 'Invoice 1001',
    },
  },
  {
    title: 'Rich Text',
    type: 'richtext',
    category: 'Text Elements',
    status: 'Ready',
    description: 'HTML-formatted text for paragraphs with bold, italic, lists, and inline emphasis.',
    addSteps: ['Open Text Elements.', 'Click Rich Text.', 'Paste or edit restricted HTML content.', 'Resize the element to fit the expected text flow.'],
    usage: ['Terms paragraphs.', 'Formatted notes.', 'Imported DOCX/HTML text blocks.', 'Mixed inline styles that should stay together.'],
    attributeNotes: [['htmlContent', 'Restricted inline HTML rendered as rich text.'],
  ['style.fontSize', "Value form: number. Base font size for the block."],
  ['style.color', "Value form: string. Default text color."],
  ['style.lineHeight', "Value form: number. Paragraph line height."]],
    example: `{
  "id": "payment-note",
  "type": "richtext",
  "x": 40,
  "y": 92,
  "width": 360,
  "height": 80,
  "htmlContent": "<p>Payment due within <b>30 days</b>.</p>"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Rich Text',
      properties: ['HTML content', 'Base font size', 'Color', 'Line height'],
      preview: 'Payment due within 30 days.',
    },
  },
  {
    title: 'Image',
    type: 'image',
    category: 'Visual Elements',
    status: 'Ready',
    description: 'Raster or vector image element for logos, signatures, imported images, stamps, and product visuals.',
    addSteps: ['Open Visual Elements.', 'Click Image.', 'Set the image URL or data URI in Content.', 'Choose fit mode and crop settings when needed.'],
    usage: ['Company logo in a header.', 'Imported PDF/image content.', 'Product picture in a quote.', 'Image watermark source.'],
    attributeNotes: [['content', 'Image URL or data URI.'],
  ['fitMode', 'How the image fits the element box.'],
  ['preserveAspectRatio', 'Keeps image proportions when resizing.'],
  ['cropX / cropY / cropWidth / cropHeight', "Value form: number. Optional crop rectangle."],
  ['focalX / focalY', "Value form: number. Focal point for cover/crop workflows."]],
    example: `{
  "id": "logo",
  "type": "image",
  "x": 40,
  "y": 28,
  "width": 120,
  "height": 48,
  "content": "https://example.com/logo.png",
  "fitMode": "contain",
  "preserveAspectRatio": true
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Visual Elements -> Image',
      properties: ['Image URL/data URI', 'Fit mode', 'Crop', 'Aspect ratio'],
      preview: 'Logo image box',
    },
  },
  {
    title: 'Table',
    type: 'table',
    category: 'Tables and Charts',
    status: 'Ready',
    description: 'Fixed-column table with header rows, cell data, column widths, per-cell styling, and optional repeated data.',
    addSteps: ['Open Tables and Charts in the Elements sidebar.', 'Click Table and select it on the page.', 'Set Rows and Columns in the Inspector, then edit the cell-content grid.', 'Choose a cell using its row and column selectors to change its color, font, padding, alignment, or border sides.', 'Enable a header, footer, or alternating row colors as needed.', 'Check Live Preview and export PDF to verify the same cell formatting.'],
    usage: ['Invoice line items.', 'Report detail rows.', 'Summary totals.', 'Migrated RDL tablix/table output.'],
    attributeNotes: [['cellData', 'Rows and cells. Cells may contain {{tokens}}.'],
  ['columnWidths', 'Positive relative column weights, scaled to the table width; [2, 1] gives a 2:1 split.'],
  ['columnAlignments', 'Per-column text alignment.'],
  ['headerRow', 'Treats first row as table header.'],
  ['footerRow', 'Treats last row as footer/total row.'],
  ['zebraEnabled / zebraColor', "Value form: boolean / string. Alternating row backgrounds."],
  ['cellStyles', 'Sparse overrides with zero-based row and col; indexes address data rows even when migration inserts matrix headers.'],
  ['cellStyles[].backgroundColor / color', "Value form: hex color. Cell background and text color; unset values inherit table defaults."],
  ['cellStyles[].fontFamily / fontSize / bold / italic', "Value form: string / number / boolean. Cell typography. Explicit false can remove a header or footer bold style."],
  ['cellStyles[].padding / textAlign', "Value form: number / left | center | right. Cell padding in points and horizontal alignment. Rows grow when larger fonts or padding require more height."],
  ['cellStyles[].borderColor / borderWidth', "Value form: hex color / number. Uniform cell border; zero width hides it."],
  ['cellStyles[].borderTop / borderRight / borderBottom / borderLeft', "Value form: { color?, width? }. Per-side overrides. Explicit cell borders replace defaults; shared edges prefer explicit rules, then the greater width, then the right/bottom cell on a tie."],
  ['repeat', 'Dataset repeat configuration for data-driven rows.']],
    example: `{
  "id": "items",
  "type": "table",
  "x": 40,
  "y": 180,
  "width": 500,
  "height": 120,
  "headerRow": true,
  "cellData": [
    ["Item", "Qty", "Total"],
    ["{{Name}}", "{{Qty}}", "{{Total}}"]
  ],
  "columnAlignments": ["left", "right", "right"],
  "cellStyles": [
    { "row": 0, "col": 0, "bold": false, "italic": true },
    { "row": 1, "col": 2, "backgroundColor": "#dcfce7", "bold": true,
      "padding": 8, "borderBottom": { "color": "#16a34a", "width": 2 } }
  ]
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Tables and Charts -> Table',
      properties: ['Rows/cells', 'Header row', 'Column widths', 'Cell styles', 'Repeat'],
      preview: 'Item | Qty | Total',
    },
  },
  {
    title: 'Chart',
    type: 'chart',
    category: 'Visual Elements',
    status: 'Ready',
    description: 'Professional multi-series bar, line, area, pie, doughnut, stacked-bar, and combo charts rendered consistently in the Designer and vector PDF output.',
    addSteps: ['Open Visual Elements.', 'Click Chart.', 'Edit categories and values under Data.', 'Configure series, appearance, axes, or binding.', 'Resize the chart and verify it in Live Preview.'],
    usage: ['Sales by period.', 'Report dashboard charts.', 'Migrated report charts.', 'Editable charts recovered from supported PDFs.'],
    attributeNotes: [['chart.schemaVersion', "Value form: 2. Version of the typed chart contract."],
  ['chart.type', 'Chart kind.'],
  ['chart.categories', 'Labels on the category axis or circular slices.'],
  ['chart.series', 'Stable series with values, color, type, axis, and stack group.'],
  ['chart.binding', 'Optional data path and category/series/value field mapping.'],
  ['chart.recognition', "Value form: object. Confidence and review state for charts recovered from PDFs."],
  ['chartType / chartData', "Value form: legacy. Read for compatibility and normalized to chart schema version 2."]],
    example: `{
  "id": "sales-chart",
  "type": "chart",
  "x": 40,
  "y": 340,
  "width": 320,
  "height": 200,
  "chart": {
    "schemaVersion": 2,
    "type": "combo",
    "title": "Quarterly performance",
    "categories": ["Q1", "Q2", "Q3"],
    "series": [
      { "id": "sales", "name": "Sales", "type": "bar", "values": [10, 20, 16], "color": "#2563eb" },
      { "id": "margin", "name": "Margin", "type": "line", "values": [3, 5, 4], "color": "#16a34a" }
    ]
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Visual Elements -> Chart',
      properties: ['Data', 'Series', 'Appearance', 'Axes', 'Binding', 'Advanced'],
      preview: 'Multi-series chart preview',
    },
  },
  {
    title: 'Line and Shapes',
    type: 'line',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Layout primitives for dividers, boxes, circles, backgrounds, report separators, and visual grouping.',
    addSteps: ['Open Shapes & Layout.', 'Choose Line, Shape, Rectangle, or Circle.', 'Place and resize on the canvas.', 'Set border, fill, opacity, and rotation.'],
    usage: ['Receipt separators.', 'Report boxes.', 'Background bands.', 'Migrated XRLine/RDL Line/FastReport LineObject output.'],
    attributeNotes: [['type', "Value form: line | shape | rect | circle. Specific primitive type."],
  ['style.borderColor', "Value form: string. Stroke color."],
  ['style.borderWidth', "Value form: number. Stroke width."],
  ['style.backgroundColor', "Value form: string. Fill color for boxes/shapes."],
  ['style.opacity', "Value form: number. Transparency from 0 to 1."],
  ['style.rotation', "Value form: number. Rotation in degrees."]],
    example: `{
  "id": "section-rule",
  "type": "line",
  "x": 40,
  "y": 156,
  "width": 500,
  "height": 1,
  "style": {
    "borderColor": "#9ca3af",
    "borderWidth": 1
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Line / Rectangle / Circle',
      properties: ['Stroke color', 'Stroke width', 'Fill', 'Opacity', 'Rotation'],
      preview: 'Horizontal divider line',
    },
  },
  {
    title: 'Form Fields',
    type: 'field',
    category: 'Form Elements',
    status: 'Preview',
    description: 'Interactive form controls: text fields, text areas, checkboxes, radio groups, dropdowns, option lists, buttons, and signatures.',
    addSteps: ['Open Form Elements.', 'Choose Field, Checkbox, Dropdown, Radio, Button, or Signature.', 'Set fieldName and visible label.', 'Configure options or required state.', 'Preview/export through PDF/Word-capable workflows.'],
    usage: ['Customer input forms.', 'Approval checklists.', 'Signature placeholders.', 'PDF viewer form review workflows.'],
    attributeNotes: [['fieldName', 'Machine-readable field identifier.'],
  ['fieldLabel', 'Visible label.'],
  ['placeholder', 'Placeholder text for text input.'],
  ['required', 'Marks input as required.'],
  ['options', "Value form: string[]. Dropdown, option list, or radio values."],
  ['selectedValue', "Value form: string. Initial selected value."],
  ['checkState', "Value form: checked | cross | dot | empty. Checkbox/checkmark visual state."],
  ['buttonAction', "Value form: string. URL or internal action for button elements."],
  ['signatureLabel', "Value form: string. Caption below signature line."]],
    example: `{
  "id": "customer-name",
  "type": "field",
  "x": 40,
  "y": 420,
  "width": 240,
  "height": 28,
  "fieldLabel": "Customer name",
  "fieldName": "customerName",
  "placeholder": "Enter name",
  "required": true
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Field / Checkbox / Dropdown / Signature',
      properties: ['Field name', 'Label', 'Placeholder', 'Required', 'Options'],
      preview: 'Customer name input',
    },
  },
  {
    title: 'Date',
    type: 'date',
    category: 'Text Elements',
    status: 'Ready',
    description: 'Static, render-time, or bound date value with locale and timezone-aware formatting.',
    addSteps: ['Open Text Elements.', 'Click Date.', 'Choose dateMode.', 'Set dateFormat, locale, timezone, and fallback text as needed.'],
    usage: ['Invoice date.', 'Generated-at timestamp.', 'Bound order date.', 'Locale-aware report date.'],
    attributeNotes: [['dateMode', 'Controls whether the value is fixed, generated at render time, or read from binding.'],
  ['dateFormat', 'Format pattern such as dd.MM.yyyy.'],
  ['locale', 'BCP-47 locale such as de-DE.'],
  ['timezone', 'IANA timezone such as Europe/Berlin.'],
  ['fallbackText', 'Shown when no value resolves.']],
    example: `{
  "id": "invoice-date",
  "type": "date",
  "x": 420,
  "y": 40,
  "width": 120,
  "height": 20,
  "dateMode": "render",
  "dateFormat": "dd.MM.yyyy",
  "locale": "de-DE"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Date',
      properties: ['Date mode', 'Format', 'Locale', 'Timezone', 'Fallback'],
      preview: '15.07.2026',
    },
  },
  {
    title: 'Page Number',
    type: 'pagenumber',
    category: 'Text Elements',
    status: 'Ready',
    description: 'Automatic page number element for current page, total pages, page-of-total, roman, or alphabetic numbering.',
    addSteps: ['Open Text Elements.', 'Click Page Number.', 'Choose numberingFormat.', 'Set prefix, suffix, and startNumber when needed.'],
    usage: ['Footer page labels.', 'Page X of Y.', 'Appendix pages with roman numbering.', 'Migrated report footer page info.'],
    attributeNotes: [['numberingFormat', 'What the element displays.'],
  ['startNumber', 'Number assigned to the first page.'],
  ['prefix', 'Text before the generated number.'],
  ['suffix', 'Text after the generated number.']],
    example: `{
  "id": "page-number",
  "type": "pagenumber",
  "x": 430,
  "y": 810,
  "width": 90,
  "height": 16,
  "numberingFormat": "pageOfTotal",
  "prefix": "Page "
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Page Number',
      properties: ['Format', 'Start number', 'Prefix', 'Suffix'],
      preview: 'Page 1 of 3',
    },
  },
  {
    title: 'Number',
    type: 'number',
    category: 'Text Elements',
    status: 'Ready',
    description: 'Formatted numeric value for currency, percent, decimal, scientific, or ordinal output.',
    addSteps: ['Open Text Elements.', 'Click Number.', 'Set numberValue or binding.', 'Choose numberStyle, decimals, currency, and locale.'],
    usage: ['Currency totals.', 'Percent KPIs.', 'Localized amounts.', 'Bound numeric report fields.'],
    attributeNotes: [['numberValue', 'Value to format.'],
  ['numberStyle', 'Formatting style.'],
  ['numberDecimals', 'Fraction digits.'],
  ['numberCurrency', 'ISO currency code such as EUR.'],
  ['numberLocale', 'Locale for grouping and decimal separators.']],
    example: `{
  "id": "total",
  "type": "number",
  "x": 430,
  "y": 300,
  "width": 110,
  "height": 20,
  "numberValue": 1234.5,
  "numberStyle": "currency",
  "numberCurrency": "EUR",
  "numberLocale": "de-DE"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Number',
      properties: ['Value', 'Style', 'Decimals', 'Currency', 'Locale'],
      preview: '1.234,50 EUR',
    },
  },
  {
    title: 'Table of Contents',
    type: 'toc',
    category: 'Text Elements',
    status: 'Ready',
    description: 'Generated table of contents based on text elements that define headingLevel.',
    addSteps: ['Create heading Text elements and set headingLevel.', 'Open Text Elements.', 'Click Table of Contents.', 'Set TOC title, page numbers, leader dots, and heading level range.'],
    usage: ['Long documents.', 'Books and manuals.', 'Generated report packages.', 'Word/PDF navigation output.'],
    attributeNotes: [['tocTitle', 'Heading shown above generated entries.'],
  ['tocShowPageNumbers', 'Shows page numbers.'],
  ['tocShowLeaderDots', 'Shows dotted leaders.'],
  ['tocMinLevel / tocMaxLevel', "Value form: number. Heading levels included."],
  ['tocPlacement', 'Where generated TOC pages are inserted.']],
    example: `{
  "id": "contents",
  "type": "toc",
  "x": 40,
  "y": 80,
  "width": 460,
  "height": 220,
  "tocTitle": "Contents",
  "tocShowPageNumbers": true,
  "tocShowLeaderDots": true
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Table of Contents',
      properties: ['Title', 'Page numbers', 'Leader dots', 'Min/max level', 'Placement'],
      preview: 'Contents ...... 1',
    },
  },
  {
    title: 'Text Area',
    type: 'textarea',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Multi-line fillable text input for notes, comments, descriptions, and long form answers.',
    addSteps: ['Open Form Elements.', 'Click Text Area.', 'Set fieldName and placeholder.', 'Resize height for expected lines.'],
    usage: ['Comments field.', 'Customer notes.', 'Approval remarks.', 'PDF form long answer input.'],
    attributeNotes: [['fieldName', 'Machine-readable form field id.'],
  ['placeholder', 'Placeholder shown before input.'],
  ['required', "Value form: boolean. Marks the field as required where supported."],
  ['style.fontSize', "Value form: number. Input text size."]],
    example: `{
  "id": "comments",
  "type": "textarea",
  "x": 40,
  "y": 460,
  "width": 300,
  "height": 90,
  "fieldName": "comments",
  "placeholder": "Notes..."
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Text Area',
      properties: ['Field name', 'Placeholder', 'Required', 'Size'],
      preview: 'Notes...',
    },
  },
  {
    title: 'Checkbox',
    type: 'checkbox',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Interactive boolean checkbox field with an initial visual state.',
    addSteps: ['Open Form Elements.', 'Click Checkbox.', 'Set fieldName.', 'Choose checkState for the initial value.'],
    usage: ['Terms accepted.', 'Approval flags.', 'Checklist rows.', 'Migrated yes/no report controls.'],
    attributeNotes: [['fieldName', 'Machine-readable field id.'],
  ['checkState', 'Initial checkbox glyph/state.'],
  ['required', "Value form: boolean. Marks the checkbox as required where supported."]],
    example: `{
  "id": "approved",
  "type": "checkbox",
  "x": 40,
  "y": 560,
  "width": 16,
  "height": 16,
  "fieldName": "approved",
  "checkState": "checked"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Checkbox',
      properties: ['Field name', 'Check state', 'Required'],
      preview: '[x] Approved',
    },
  },
  {
    title: 'Radio Group',
    type: 'radio',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Single-select radio group for mutually exclusive options.',
    addSteps: ['Open Form Elements.', 'Click Radio.', 'Add options.', 'Set selectedValue if one option should be preselected.'],
    usage: ['Yes/no/maybe choices.', 'Shipping method.', 'Priority selection.', 'Survey answers.'],
    attributeNotes: [['options', 'Available radio values.'],
  ['selectedValue', 'Currently selected option.'],
  ['fieldName', "Value form: string. Shared field id for the radio group."]],
    example: `{
  "id": "priority",
  "type": "radio",
  "x": 40,
  "y": 590,
  "width": 220,
  "height": 60,
  "fieldName": "priority",
  "options": ["Low", "Normal", "High"],
  "selectedValue": "Normal"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Radio',
      properties: ['Field name', 'Options', 'Selected value'],
      preview: '( ) Low  (o) Normal',
    },
  },
  {
    title: 'Dropdown',
    type: 'dropdown',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Combo box / dropdown field with configurable choices.',
    addSteps: ['Open Form Elements.', 'Click Dropdown.', 'Set fieldName.', 'Add options and selectedValue.'],
    usage: ['Country selection.', 'Status values.', 'Predefined categories.', 'Provider-generated choice fields.'],
    attributeNotes: [['fieldName', 'Machine-readable field id.'],
  ['options', 'Dropdown choices.'],
  ['selectedValue', 'Initial selected value.']],
    example: `{
  "id": "country",
  "type": "dropdown",
  "x": 40,
  "y": 650,
  "width": 180,
  "height": 24,
  "fieldName": "country",
  "options": ["DE", "FR", "US"],
  "selectedValue": "DE"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Dropdown',
      properties: ['Field name', 'Options', 'Selected value'],
      preview: 'DE v',
    },
  },
  {
    title: 'Option List',
    type: 'optionlist',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Static or form-oriented ordered/unordered option list.',
    addSteps: ['Open Form Elements.', 'Click Option List.', 'Add options.', 'Choose ordered and listStyle.'],
    usage: ['Checklist text.', 'Selectable-looking static lists.', 'Numbered instructions.', 'Migrated option groups.'],
    attributeNotes: [['options', 'List entries.'],
  ['ordered', 'Numbered when true, bulleted when false.'],
  ['listStyle', 'Marker style.']],
    example: `{
  "id": "steps",
  "type": "optionlist",
  "x": 300,
  "y": 590,
  "width": 220,
  "height": 80,
  "options": ["Review", "Approve", "Archive"],
  "ordered": true,
  "listStyle": "decimal"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Option List',
      properties: ['Options', 'Ordered', 'List style'],
      preview: '1. Review',
    },
  },
  {
    title: 'Button',
    type: 'button',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Clickable button area that links to a URL or internal page action. The example uses a proposed documentation host; replace it with your deployed URL.',
    addSteps: ['Open Form Elements.', 'Click Button.', 'Set content as the caption.', 'Set buttonAction to a URL or internal page target.'],
    usage: ['Open external resource.', 'Jump to internal page.', 'Call-to-action in HTML/PDF contexts.', 'Interactive form navigation.'],
    attributeNotes: [['content', 'Button caption.'],
  ['buttonAction', 'URL or internal action such as page:2.'],
  ['style.backgroundColor', "Value form: string. Button fill."],
  ['style.color', "Value form: string. Caption color."]],
    example: `{
  "id": "open-docs",
  "type": "button",
  "x": 40,
  "y": 700,
  "width": 120,
  "height": 32,
  "content": "Open docs",
  "buttonAction": "https://docs.pvade.com"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Button',
      properties: ['Caption', 'Action', 'Fill', 'Text color'],
      preview: 'Open docs',
    },
  },
  {
    title: 'Signature',
    type: 'signature',
    category: 'Form Elements',
    status: 'Ready',
    description: 'Signature line placeholder for manual or digital signing workflows.',
    addSteps: ['Open Form Elements.', 'Click Signature.', 'Resize the line area.', 'Set signatureLabel.'],
    usage: ['Approval forms.', 'Contracts.', 'Delivery confirmation.', 'Generated sign-off pages.'],
    attributeNotes: [['signatureLabel', 'Caption under the signature line.'],
  ['width / height', "Value form: number. Signature area size."],
  ['style.borderColor', "Value form: string. Line color where supported."]],
    example: `{
  "id": "signature",
  "type": "signature",
  "x": 320,
  "y": 700,
  "width": 220,
  "height": 50,
  "signatureLabel": "Authorized signature"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Form Elements -> Signature',
      properties: ['Signature label', 'Line size', 'Style'],
      preview: '________________',
    },
  },
  {
    title: 'QR Code',
    type: 'qrcode',
    category: 'Visual Elements',
    status: 'Ready',
    description: 'Generated QR code from a URL, id, or data string.',
    addSteps: ['Open Visual Elements.', 'Click QR Code.', 'Set qrValue.', 'Resize the square element.'],
    usage: ['Payment URL.', 'Verification link.', 'Ticket code.', 'Customer portal link.'],
    attributeNotes: [['qrValue', 'Encoded value.'],
  ['qrSize', 'Module size hint.'],
  ['width / height', "Value form: number. Rendered QR box size."]],
    example: `{
  "id": "payment-qr",
  "type": "qrcode",
  "x": 430,
  "y": 360,
  "width": 96,
  "height": 96,
  "qrValue": "https://pay.example/invoice/1001"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Visual Elements -> QR Code',
      properties: ['QR value', 'Size', 'Position'],
      preview: 'QR',
    },
  },
  {
    title: 'Barcode',
    type: 'barcode',
    category: 'Visual Elements',
    status: 'Ready',
    description: 'Linear barcode generated from a value and symbology.',
    addSteps: ['Open Visual Elements.', 'Click Barcode.', 'Set barcodeValue.', 'Choose barcodeType.', 'Resize for scanner readability.'],
    usage: ['Shipping labels.', 'SKU labels.', 'Receipt codes.', 'Inventory forms.'],
    attributeNotes: [['barcodeValue', 'Encoded value.'],
  ['barcodeType', 'Barcode symbology.'],
  ['width / height', "Value form: number. Barcode box size."]],
    example: `{
  "id": "sku-barcode",
  "type": "barcode",
  "x": 330,
  "y": 470,
  "width": 200,
  "height": 60,
  "barcodeValue": "4006381333931",
  "barcodeType": "EAN13"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Visual Elements -> Barcode',
      properties: ['Barcode value', 'Barcode type', 'Size'],
      preview: '|||| ||| ||||',
    },
  },
  {
    title: 'Shape',
    type: 'shape',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Generic filled or stroked background/container block.',
    addSteps: ['Open Shapes & Layout.', 'Click Shape.', 'Resize the block.', 'Set fill, border, radius, opacity, and layering.'],
    usage: ['Section background.', 'Callout block.', 'Report band background.', 'Grouped visual container.'],
    attributeNotes: [['style.backgroundColor', "Value form: string. Fill color."],
  ['style.borderColor', "Value form: string. Stroke color."],
  ['style.borderWidth', "Value form: number. Stroke thickness."],
  ['style.borderRadius', "Value form: number. Corner radius."],
  ['style.opacity', "Value form: number. Transparency."]],
    example: `{
  "id": "callout-bg",
  "type": "shape",
  "x": 40,
  "y": 120,
  "width": 500,
  "height": 80,
  "style": {
    "backgroundColor": "#f3f8ff",
    "borderColor": "#2468b2",
    "borderWidth": 1
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Shape',
      properties: ['Fill', 'Border', 'Radius', 'Opacity'],
      preview: 'Background block',
    },
  },
  {
    title: 'Rectangle',
    type: 'rect',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Specific rectangle primitive for boxes, borders, and report frames.',
    addSteps: ['Open Shapes & Layout.', 'Click Rectangle.', 'Position and resize.', 'Set border and fill style.'],
    usage: ['Table frame.', 'Input box outline.', 'Migrated rectangle/report frame.', 'Visual separator.'],
    attributeNotes: [['style.borderColor', "Value form: string. Rectangle stroke."],
  ['style.borderWidth', "Value form: number. Stroke thickness."],
  ['style.backgroundColor', "Value form: string. Optional fill."]],
    example: `{
  "id": "total-box",
  "type": "rect",
  "x": 380,
  "y": 300,
  "width": 160,
  "height": 52,
  "style": {
    "borderColor": "#111827",
    "borderWidth": 1
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Rectangle',
      properties: ['Border color', 'Border width', 'Fill'],
      preview: 'Rectangle frame',
    },
  },
  {
    title: 'Circle',
    type: 'circle',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Ellipse/circle primitive for badges, markers, and decorative report shapes.',
    addSteps: ['Open Shapes & Layout.', 'Click Circle.', 'Resize the ellipse.', 'Set fill and border.'],
    usage: ['Status badge.', 'Bullet marker.', 'Seal placeholder.', 'Chart legend marker.'],
    attributeNotes: [['style.backgroundColor', "Value form: string. Circle fill."],
  ['style.borderColor', "Value form: string. Circle stroke."],
  ['style.borderWidth', "Value form: number. Stroke thickness."]],
    example: `{
  "id": "status-dot",
  "type": "circle",
  "x": 40,
  "y": 330,
  "width": 18,
  "height": 18,
  "style": {
    "backgroundColor": "#0f766e"
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Circle',
      properties: ['Fill', 'Border', 'Size'],
      preview: 'Circle marker',
    },
  },
  {
    title: 'Arrow',
    type: 'arrow',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Directional arrow with straight, elbow, or curved path and marker configuration.',
    addSteps: ['Open Shapes & Layout.', 'Click Arrow.', 'Choose arrowMode.', 'Configure startMarker and endMarker.'],
    usage: ['Process flows.', 'Callouts.', 'Diagram annotations.', 'Review explanations.'],
    attributeNotes: [['arrowMode', 'Path style.'],
  ['startMarker', 'Start marker.'],
  ['endMarker', 'End marker.'],
  ['style.borderColor', "Value form: string. Stroke color."]],
    example: `{
  "id": "flow-arrow",
  "type": "arrow",
  "x": 80,
  "y": 240,
  "width": 180,
  "height": 2,
  "arrowMode": "straight",
  "endMarker": "filled"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Arrow',
      properties: ['Arrow mode', 'Start marker', 'End marker', 'Stroke'],
      preview: 'Start -> End',
    },
  },
  {
    title: 'Drawing',
    type: 'draw',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Freehand SVG-style stroke drawn with pen, highlighter, or eraser tools.',
    addSteps: ['Open Shapes & Layout.', 'Click Drawing.', 'Draw on the canvas.', 'Adjust drawTool, pathData, and stroke style.'],
    usage: ['Hand annotations.', 'Sketches.', 'Markup highlights.', 'Imported ink paths.'],
    attributeNotes: [['drawTool', 'Drawing tool.'],
  ['pathData', 'SVG path data.'],
  ['style.borderColor', "Value form: string. Stroke color."],
  ['style.borderWidth', "Value form: number. Stroke thickness."]],
    example: `{
  "id": "ink-note",
  "type": "draw",
  "x": 40,
  "y": 500,
  "width": 120,
  "height": 60,
  "drawTool": "pen",
  "pathData": "M0,60 C40,0 80,120 120,40"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Drawing',
      properties: ['Tool', 'Path data', 'Stroke color', 'Stroke width'],
      preview: 'Freehand path',
    },
  },
  {
    title: 'Subsection',
    type: 'subsection',
    category: 'Shapes & Layout',
    status: 'Preview',
    description: 'Non-rendered designer guide used to group related content on the design surface.',
    addSteps: ['Open Shapes & Layout.', 'Click Subsection.', 'Place it around related elements.', 'Use content as a guide label.'],
    usage: ['Address block guide.', 'Report section guide.', 'Template authoring organization.', 'Non-output design notes.'],
    attributeNotes: [['content', 'Optional guide label.'],
  ['hidden', "Value form: boolean. Can be hidden from the designer view."],
  ['locked', "Value form: boolean. Locks the guide."]],
    example: `{
  "id": "address-zone",
  "type": "subsection",
  "x": 40,
  "y": 120,
  "width": 300,
  "height": 160,
  "content": "Address block"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Subsection',
      properties: ['Label', 'Position', 'Size', 'Locked'],
      preview: 'Address block guide',
    },
  },
  {
    title: 'Area',
    type: 'area',
    category: 'Shapes & Layout',
    status: 'Preview',
    description: 'Non-rendered layout region that reserves or documents an intended content area.',
    addSteps: ['Open Shapes & Layout.', 'Click Area.', 'Place it where dynamic content should stay.', 'Label the area with content.'],
    usage: ['Reserved space.', 'Data repeat region.', 'Import/migration layout planning.', 'Designer handoff note.'],
    attributeNotes: [['content', 'Optional region label.'],
  ['x / y / width / height', "Value form: number. Reserved region geometry."],
  ['locked', "Value form: boolean. Prevents accidental edits."]],
    example: `{
  "id": "details-area",
  "type": "area",
  "x": 40,
  "y": 220,
  "width": 500,
  "height": 280,
  "content": "Line items"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Area',
      properties: ['Label', 'Geometry', 'Locked'],
      preview: 'Reserved area',
    },
  },
  {
    title: 'Highlight',
    type: 'highlight',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Translucent rectangle or text-marker highlight for emphasizing existing content.',
    addSteps: ['Open Shapes & Layout.', 'Click Highlight.', 'Choose markMode.', 'Set translucent background color.'],
    usage: ['Review markup.', 'Important totals.', 'Imported PDF highlights.', 'Training/documentation examples.'],
    attributeNotes: [['markMode', 'Highlight region or text-run mode.'],
  ['style.backgroundColor', "Value form: string. Usually translucent highlight color."],
  ['style.opacity', "Value form: number. Transparency."]],
    example: `{
  "id": "total-highlight",
  "type": "highlight",
  "x": 380,
  "y": 300,
  "width": 160,
  "height": 22,
  "markMode": "rectangle",
  "style": {
    "backgroundColor": "rgba(255,235,59,0.5)"
  }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Highlight',
      properties: ['Mode', 'Color', 'Opacity'],
      preview: 'Highlighted total',
    },
  },
  {
    title: 'Check Mark',
    type: 'checkmark',
    category: 'Shapes & Layout',
    status: 'Ready',
    description: 'Static check/cross/dot mark used as a decorative mark, not an interactive field.',
    addSteps: ['Open Shapes & Layout.', 'Click Check Mark.', 'Choose checkState.', 'Set stroke color and size.'],
    usage: ['Static approval indicator.', 'Migrated check mark glyph.', 'Status summary.', 'Checklist output.'],
    attributeNotes: [['checkState', 'Displayed glyph.'],
  ['style.color', "Value form: string. Glyph color."],
  ['style.strokeWidth', "Value form: number. Glyph thickness where supported."]],
    example: `{
  "id": "paid-mark",
  "type": "checkmark",
  "x": 500,
  "y": 120,
  "width": 18,
  "height": 18,
  "checkState": "checked",
  "style": { "color": "#0f766e" }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Shapes & Layout -> Check Mark',
      properties: ['State', 'Color', 'Stroke width'],
      preview: 'Check',
    },
  },
  {
    title: 'Watermark',
    type: 'watermark',
    category: 'Document',
    status: 'Ready',
    description: 'Text or image watermark with page scope, opacity, and rotation.',
    addSteps: ['Open Document Elements.', 'Click Watermark.', 'Choose text or image mode.', 'Set pageScope, opacity, and rotation.'],
    usage: ['Draft watermark.', 'Confidential stamp.', 'Brand watermark.', 'Page range-specific marks.'],
    attributeNotes: [['content', 'Watermark text or image source depending on mode.'],
  ['watermarkMode', 'Watermark source type.'],
  ['pageScope', 'Pages where the watermark appears.'],
  ['pageRange', 'Range expression for range scope.'],
  ['style.opacity / style.rotation', "Value form: number. Transparency and angle."]],
    example: `{
  "id": "draft",
  "type": "watermark",
  "x": 100,
  "y": 350,
  "width": 400,
  "height": 120,
  "content": "DRAFT",
  "watermarkMode": "text",
  "pageScope": "all",
  "style": { "opacity": 0.15, "rotation": -45 }
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Watermark',
      properties: ['Mode', 'Scope', 'Range', 'Opacity', 'Rotation'],
      preview: 'DRAFT',
    },
  },
  {
    title: 'Sticky Note',
    type: 'note',
    category: 'Document',
    status: 'Ready',
    description: 'Review note or callout with title, body, author, and collapsed state.',
    addSteps: ['Open Document Elements.', 'Click Sticky Note.', 'Set noteTitle, noteBody, and noteAuthor.', 'Use collapsed mode for compact review notes.'],
    usage: ['Review comment.', 'Internal instruction.', 'Migration diagnostic note.', 'Template handoff reminder.'],
    attributeNotes: [['noteTitle', 'Note heading.'],
  ['noteBody', 'Note content.'],
  ['noteAuthor', 'Author label.'],
  ['noteCollapsed', "Value form: boolean. Compact/collapsed state."]],
    example: `{
  "id": "qa-note",
  "type": "note",
  "x": 360,
  "y": 120,
  "width": 180,
  "height": 90,
  "noteTitle": "QA",
  "noteBody": "Verify totals before sending.",
  "noteAuthor": "Reviewer"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Sticky Note',
      properties: ['Title', 'Body', 'Author', 'Collapsed'],
      preview: 'QA note',
    },
  },
  {
    title: 'Link',
    type: 'link',
    category: 'Document',
    status: 'Ready',
    description: 'Clickable hyperlink region with visible text and target URL.',
    addSteps: ['Open Document Elements.', 'Click Link.', 'Set content and href.', 'Choose linkTarget for HTML workflows.'],
    usage: ['External docs link.', 'Customer portal link.', 'Internal navigation target.', 'Clickable support URL.'],
    attributeNotes: [['content', 'Visible link text.'],
  ['href', 'Destination URL.'],
  ['linkTarget', 'HTML target behavior.']],
    example: `{
  "id": "portal-link",
  "type": "link",
  "x": 40,
  "y": 760,
  "width": 180,
  "height": 18,
  "content": "Open customer portal",
  "href": "https://example.com/portal",
  "linkTarget": "_blank"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Link',
      properties: ['Text', 'Href', 'Target'],
      preview: 'Open customer portal',
    },
  },
  {
    title: 'Bookmark',
    type: 'bookmark',
    category: 'Document',
    status: 'Preview',
    description: 'Named anchor for navigation outlines and cross-reference workflows.',
    addSteps: ['Open Document Elements.', 'Click Bookmark.', 'Set bookmarkName.', 'Place it near the target content.'],
    usage: ['Chapter anchor.', 'PDF outline target.', 'Cross-reference destination.', 'Word navigation marker.'],
    attributeNotes: [['bookmarkName', 'Anchor/outline name.'],
  ['bookmarkTarget', 'Optional explicit target reference.'],
  ['x / y', "Value form: number. Anchor location."]],
    example: `{
  "id": "chapter-1-bookmark",
  "type": "bookmark",
  "x": 40,
  "y": 80,
  "width": 10,
  "height": 10,
  "bookmarkName": "chapter-1"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Bookmark',
      properties: ['Name', 'Target', 'Position'],
      preview: 'Bookmark anchor',
    },
  },
  {
    title: 'Comment',
    type: 'comment',
    category: 'Document',
    status: 'Preview',
    description: 'Review comment element with author, body, and timestamp metadata.',
    addSteps: ['Open Document Elements.', 'Click Comment.', 'Set commentAuthor and commentText.', 'Use commentDate for imported or audited comments.'],
    usage: ['Reviewer feedback.', 'DOCX comment migration.', 'QA notes.', 'Approval trace.'],
    attributeNotes: [['commentAuthor', 'Reviewer/author.'],
  ['commentText', 'Comment body.'],
  ['commentDate', 'ISO timestamp.']],
    example: `{
  "id": "legal-comment",
  "type": "comment",
  "x": 380,
  "y": 220,
  "width": 180,
  "height": 60,
  "commentAuthor": "Legal",
  "commentText": "Confirm this clause."
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Comment',
      properties: ['Author', 'Text', 'Date'],
      preview: 'Legal comment',
    },
  },
  {
    title: 'Footnote',
    type: 'footnote',
    category: 'Document',
    status: 'Preview',
    description: 'Inline footnote reference with note body; strongest native support is in DOCX.',
    addSteps: ['Open Text or Document Elements.', 'Click Footnote.', 'Set footnoteText and optional footnoteRef.', 'Place next to referenced content.'],
    usage: ['Legal/source reference.', 'Book manuscript notes.', 'Academic-style documents.', 'DOCX import/export fidelity.'],
    attributeNotes: [['footnoteText', 'Footnote body.'],
  ['footnoteRef', 'Optional marker/reference.']],
    example: `{
  "id": "source-footnote",
  "type": "footnote",
  "x": 240,
  "y": 210,
  "width": 160,
  "height": 16,
  "footnoteText": "Source: internal data."
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Footnote',
      properties: ['Text', 'Reference', 'Position'],
      preview: 'Footnote ref',
    },
  },
  {
    title: 'Endnote',
    type: 'endnote',
    category: 'Document',
    status: 'Preview',
    description: 'Inline endnote reference collected at the end of the document where supported.',
    addSteps: ['Open Text or Document Elements.', 'Click Endnote.', 'Set footnoteText as the endnote body.', 'Place next to referenced content.'],
    usage: ['Long-form references.', 'Book endnotes.', 'DOCX-native note workflows.', 'PDF fallback note rendering.'],
    attributeNotes: [['footnoteText', 'Endnote body.'],
  ['footnoteRef', "Value form: string. Optional marker/reference."]],
    example: `{
  "id": "appendix-endnote",
  "type": "endnote",
  "x": 260,
  "y": 260,
  "width": 160,
  "height": 16,
  "footnoteText": "Published reference."
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Text Elements -> Endnote',
      properties: ['Text', 'Reference', 'Position'],
      preview: 'Endnote ref',
    },
  },
  {
    title: 'Content Control',
    type: 'contentcontrol',
    category: 'Document',
    status: 'Preview',
    description: 'Structured Word content control with PDF fallback box for template-driven content.',
    addSteps: ['Open Document Elements.', 'Click Content Control.', 'Choose contentControlType.', 'Set tag and title for code integration.'],
    usage: ['Word SDT fields.', 'Template placeholders.', 'Structured authoring.', 'DOCX import/export workflows.'],
    attributeNotes: [['contentControlType', 'Control kind.'],
  ['contentControlTag', 'Programmatic tag.'],
  ['contentControlTitle', 'Visible title in Word.']],
    example: `{
  "id": "customer-control",
  "type": "contentcontrol",
  "x": 40,
  "y": 520,
  "width": 240,
  "height": 24,
  "contentControlType": "plainText",
  "contentControlTag": "customer",
  "contentControlTitle": "Customer"
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Content Control',
      properties: ['Type', 'Tag', 'Title'],
      preview: 'Customer control',
    },
  },
  {
    title: 'Page Boundary',
    type: 'pageboundary',
    category: 'Document',
    status: 'Preview',
    description: 'Designer guide for page edges or margin boundaries; not rendered to final output.',
    addSteps: ['Open Document Elements.', 'Click Page Boundary.', 'Place or resize it to mark page regions.', 'Use locked mode to keep it stable.'],
    usage: ['Margin guide.', 'Import diagnostics.', 'Layout debugging.', 'Page-edge planning.'],
    attributeNotes: [['x / y / width / height', "Value form: number. Boundary geometry."],
  ['locked', "Value form: boolean. Prevents accidental movement."],
  ['hidden', "Value form: boolean. Hides the guide from designer view."]],
    example: `{
  "id": "print-boundary",
  "type": "pageboundary",
  "x": 0,
  "y": 0,
  "width": 595,
  "height": 842,
  "locked": true
}`,
    visual: {
      title: 'Designer usage',
      toolbar: 'Document Elements -> Page Boundary',
      properties: ['Geometry', 'Locked', 'Hidden'],
      preview: 'Page edge guide',
    },
  },
].map(item => {
  const contract = sharedElementFacts.elements.find(element => element.type === item.type);
  if (!contract) throw new Error(`Missing shared element contract ${item.type}`);
  return { ...item, attributes: sharedAttributeRows(contract.properties) };
});

const codeSdkExamples = [
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Text',
    status: 'Ready',
    description: 'Draw headings, labels, paragraphs, totals, and bound text values from C#.',
    preview: { kind: 'text', value: 'Invoice #1001' },
    csharp: `var document = PvadDocument.Create();
var page = document.Pages.Add();

page.Text("Invoice #1001")
    .At(40, 40)
    .Size(300, 32)
    .FontSize(18)
    .Bold()
    .Color("#111827");`,
    json: `{
  "type": "text",
  "x": 40,
  "y": 40,
  "width": 300,
  "height": 32,
  "content": "Invoice #1001",
  "style": { "fontSize": 18, "fontWeight": "bold", "color": "#111827" }
}`,
    model: 'Document -> Page -> TextElement -> TextStyle',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Image',
    status: 'Ready',
    description: 'Place logos, stamps, imported image assets, and document visuals.',
    preview: { kind: 'image', value: 'LOGO' },
    csharp: `var document = PvadDocument.Create();
var page = document.Pages.Add();

page.Image("https://example.com/logo.png")
    .At(40, 28)
    .Size(120, 48)
    .Fit(ImageFit.Contain)
    .PreserveAspectRatio();`,
    json: `{
  "type": "image",
  "x": 40,
  "y": 28,
  "width": 120,
  "height": 48,
  "content": "https://example.com/logo.png",
  "fitMode": "contain",
  "preserveAspectRatio": true
}`,
    model: 'Document -> Page -> ImageElement -> ImageFit',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Table',
    status: 'Ready',
    description: 'Create invoice lines, report detail rows, totals, and data-driven tabular output. For native C# automatic page breaks, see the <a href="../../docs/guides/PVAD.Styled-Table-Pagination.md">styled-table pagination guide</a>. Designer tables remain explicitly positioned.',
    preview: { kind: 'table', value: 'Item | Qty | Total' },
    csharp: `var table = page.Table()
    .At(40, 180)
    .Size(500, 120)
    .HeaderRow(true)
    .Columns(300, 80, 120);

table.Row("Item", "Qty", "Total");
table.Row("Coffee", "2", "19.80");`,
    json: `{
  "type": "table",
  "x": 40,
  "y": 180,
  "width": 500,
  "height": 120,
  "headerRow": true,
  "cellData": [["Item", "Qty", "Total"], ["Coffee", "2", "19.80"]]
}`,
    model: 'Document -> Page -> TableElement -> Rows -> Cells',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Chart',
    status: 'Preview',
    description: 'Render typed multi-series charts as sharp PDF vectors with a controlled raster fallback.',
    preview: { kind: 'chart', value: 'Q1 Q2' },
    csharp: `page.Chart(ChartType.Bar)
    .At(40, 340)
    .Size(320, 200)
    .Labels("Q1", "Q2")
    .Dataset("Sales", 10, 20);`,
    json: `{
  "type": "chart",
  "x": 40,
  "y": 340,
  "width": 320,
  "height": 200,
  "chart": {
    "schemaVersion": 2,
    "type": "bar",
    "categories": ["Q1", "Q2"],
    "series": [{ "id": "sales", "name": "Sales", "values": [10, 20], "color": "#2563eb" }]
  }
}`,
    model: 'Document -> Page -> ChartElement -> ChartDefinition -> Series',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Barcode and QR',
    status: 'Ready',
    description: 'Generate machine-readable codes for invoices, tickets, labels, and verification workflows.',
    preview: { kind: 'barcode', value: '4006381333931' },
    csharp: `page.Barcode("4006381333931", BarcodeType.Ean13)
    .At(330, 470)
    .Size(200, 60);

page.QrCode("https://pay.example/invoice/1001")
    .At(430, 360)
    .Size(96, 96);`,
    json: `{
  "type": "barcode",
  "x": 330,
  "y": 470,
  "width": 200,
  "height": 60,
  "barcodeValue": "4006381333931",
  "barcodeType": "EAN13"
}`,
    model: 'Document -> Page -> BarcodeElement / QrCodeElement',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Form Field',
    status: 'Preview',
    description: 'Add fillable fields, required input, placeholders, and form metadata.',
    preview: { kind: 'field', value: 'Customer name' },
    csharp: `page.TextField("customerName")
    .At(40, 420)
    .Size(240, 28)
    .Label("Customer name")
    .Placeholder("Enter name")
    .Required();`,
    json: `{
  "type": "field",
  "x": 40,
  "y": 420,
  "width": 240,
  "height": 28,
  "fieldName": "customerName",
  "fieldLabel": "Customer name",
  "placeholder": "Enter name",
  "required": true
}`,
    model: 'Document -> Page -> FormFieldElement -> Validation',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Page Content',
    title: 'Line and Shape',
    status: 'Ready',
    description: 'Draw dividers, boxes, backgrounds, status markers, and report frames.',
    preview: { kind: 'shape', value: 'Divider + box' },
    csharp: `page.Line()
    .From(40, 156)
    .To(540, 156)
    .Stroke("#9ca3af", 1);

page.Rectangle()
    .At(40, 120)
    .Size(500, 80)
    .Fill("#f3f8ff")
    .Stroke("#2468b2", 1);`,
    json: `{
  "type": "line",
  "x": 40,
  "y": 156,
  "width": 500,
  "height": 1,
  "style": { "borderColor": "#9ca3af", "borderWidth": 1 }
}`,
    model: 'Document -> Page -> LineElement / ShapeElement -> StrokeStyle',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Styling',
    title: 'Watermark',
    status: 'Preview',
    description: 'Apply document-level watermark behavior before generated PDF output is saved or streamed.',
    preview: { kind: 'watermark', value: 'DRAFT' },
    csharp: `var document = PvadDocument.Create();

document.Watermark("DRAFT")
    .AllPages()
    .Opacity(0.15)
    .Rotate(-45);`,
    json: `{
  "type": "watermark",
  "content": "DRAFT",
  "watermarkMode": "text",
  "pageScope": "all",
  "style": { "opacity": 0.15, "rotation": -45 }
}`,
    model: 'Document -> WatermarkElement -> PageScope -> Style',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Generator',
    title: 'Document Setup and Save',
    status: 'Ready',
    description: 'Create a PDF document, configure page size, metadata, viewer preferences, encryption, and save or stream the result.',
    preview: { kind: 'text', value: 'A4 invoice.pdf' },
    csharp: `var document = PVAD.Generator.Pdf.CreateDocument();
document.Info.Title = "Invoice #1001";
document.Info.Author = "PVADE";

var page = document.AddPage(PdfPagePreset.A4);
page.DrawTextFromTop("Invoice #1001", 40, 40, 18);

var bytes = document.ToBytes(new PdfSaveOptions
{
    Encryption = new PdfEncryptionOptions
    {
        UserPassword = "view",
        OwnerPassword = "owner"
    }
});`,
    json: `{
  "type": "pdfDocument",
  "pagePreset": "A4",
  "metadata": { "title": "Invoice #1001", "author": "PVADE" },
  "save": { "target": "bytes", "encryption": true }
}`,
    model: 'PdfDocument -> Info -> Page -> PdfSaveOptions -> Bytes',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Styling',
    title: 'Colors Fonts and Strokes',
    status: 'Ready',
    description: 'Use standard fonts, RGB/CMYK/gray colors, opacity, line joins, caps, stroke width, and text alignment.',
    preview: { kind: 'shape', value: 'Styled text + frame' },
    csharp: `var page = document.AddPage();

page.DrawTextFromTop(
    "Styled headline",
    40,
    56,
    20,
    new PdfDrawTextOptions
    {
        FillColor = PdfColor.FromRgb(17, 24, 39),
        Font = PdfStandardFonts.FromStyle(PdfFontFamily.Helvetica, bold: true)
    });

page.DrawRectangle(
    40,
    96,
    240,
    80,
    fill: true,
    strokeColor: new PdfCmykColor(1, 0.4, 0, 0),
    fillColor: new PdfGrayColor(0.95),
    strokeStyle: new PdfStrokeStyle
    {
        LineWidth = 1.5,
        LineJoin = PdfLineJoinStyle.Round
    });`,
    json: `{
  "type": "style",
  "text": { "font": "Helvetica-Bold", "color": "#111827", "fontSize": 20 },
  "shape": { "stroke": "cmyk(1,0.4,0,0)", "fill": "gray(0.95)", "width": 1.5 }
}`,
    model: 'PdfPage -> Text/Shape -> PdfDrawTextOptions/PdfStrokeStyle -> Color/Font',
  },
  {
    category: 'PDF SDK',
    subcategory: 'PDF Analysis / Diagnostics',
    title: 'Analysis and Diagnostics',
    status: 'Ready',
    description: 'Inspect generated documents for pages with text, images, links, shapes, rotations, watermarks, and generation diagnostics.',
    preview: { kind: 'table', rows: [['Query', 'Result'], ['Pages with text', '1, 2'], ['Pages with links', '2']] },
    csharp: `var document = PVAD.Generator.Pdf.CreateDocument();
var page = document.AddPage();
page.DrawTextFromTop("Diagnostics sample", 40, 40, 12);

IReadOnlyList<int> textPages = document.GetPagesWithText();
IReadOnlyList<int> linkPages = document.GetPagesWithLinks();
IReadOnlyList<int> shapePages = document.GetPagesWithShapes();

_ = document.ToBytes(new PdfSaveOptions { CollectDiagnostics = true });
PdfGenerationDiagnostics? diagnostics = document.LastDiagnostics;`,
    json: `{
  "type": "diagnostics",
  "queries": ["GetPagesWithText", "GetPagesWithLinks", "GetPagesWithShapes"],
  "result": { "textPages": [1], "linkPages": [], "shapePages": [] }
}`,
    model: 'PdfDocument -> PageCoverageQueries -> PdfGenerationDiagnostics',
  },
  {
    category: 'Template SDK',
    subcategory: 'Data Binding and Localization',
    title: 'Page Settings and Metadata',
    status: 'Ready',
    description: 'Configure page size, orientation, units, margins, background, page numbers, metadata, watermark, and custom properties from C#.',
    preview: { kind: 'table', rows: [['Setting', 'Value'], ['Size', 'A4 portrait'], ['Margins', '36 pt'], ['Metadata', 'Invoice']] },
    csharp: `var design = new DesignExportDto
{
    Name = "Invoice template",
    PageSettings = new PageSettingsDto
    {
        Width = 595,
        Height = 842,
        Orientation = "portrait",
        Unit = "pt",
        BackgroundColor = "#ffffff",
        Margins = new MarginsDto
        {
            Top = 36,
            Right = 36,
            Bottom = 42,
            Left = 36
        },
        PageNumbering = new PageNumberingDto
        {
            Format = "current-total",
            Prefix = "Page ",
            Placement = "bottom-center",
            ShowOnFirstPage = true
        },
        Metadata = new PdfMetadataDto
        {
            Title = "Invoice #1001",
            Author = "PVADE",
            Subject = "Customer invoice",
            Keywords = "invoice,pdf,pvad"
        },
        GlobalWatermark = new GlobalWatermarkDto
        {
            Mode = "text",
            Content = "DRAFT",
            PageScope = "all",
            Rotation = -45,
            FontSize = 48,
            Color = "#9ca3af"
        },
        CustomProperties =
        [
            new CustomDocumentPropertyDto
            {
                Name = "Department",
                Value = "Finance",
                Type = "text"
            }
        ]
    }
};`,
    json: `{
  "pageSettings": {
    "width": 595,
    "height": 842,
    "orientation": "portrait",
    "unit": "pt",
    "margins": { "top": 36, "right": 36, "bottom": 42, "left": 36 },
    "pageNumbering": { "format": "current-total", "placement": "bottom-center" },
    "metadata": { "title": "Invoice #1001", "author": "PVADE" },
    "globalWatermark": { "mode": "text", "content": "DRAFT" }
  }
}`,
    model: 'DesignExportDto -> PageSettingsDto -> Margins/PageNumbering/Metadata/Watermark',
  },
  {
    category: 'Template SDK',
    subcategory: 'Data Binding and Localization',
    title: 'Document Encryption and Protection',
    status: 'Ready',
    description: 'Configure PDF encryption permissions and document protection settings from C# before export. The Designer also provides local password-strength guidance without sending the password to the server.',
    preview: { kind: 'table', rows: [['Security', 'Value'], ['Encryption', 'AES256'], ['Print', 'allowed'], ['Copy', 'blocked']] },
    csharp: `var design = new DesignExportDto
{
    Name = "Protected invoice",
    PageSettings = new PageSettingsDto
    {
        Encryption = new PdfEncryptionDto
        {
            Enabled = true,
            Algorithm = "Aes256",
            UserPassword = "view",
            OwnerPassword = "owner",
            Permissions = new PdfEncryptionPermissionsDto
            {
                Print = true,
                PrintHighResolution = false,
                Modify = false,
                Copy = false,
                Annotate = false,
                FillForms = true,
                ExtractAccessibility = true,
                Assemble = false
            }
        },
        Protection = new DocumentProtectionDto
        {
            Enabled = true,
            Mode = "readOnly",
            PasswordHash = "stored-password-hash"
        }
    }
};`,
    json: `{
  "pageSettings": {
    "encryption": {
      "enabled": true,
      "algorithm": "Aes256",
      "userPassword": "view",
      "ownerPassword": "owner",
      "permissions": {
        "print": true,
        "modify": false,
        "copy": false,
        "annotate": false,
        "fillForms": true
      }
    },
    "protection": {
      "enabled": true,
      "mode": "readOnly"
    }
  }
}`,
    model: 'DesignExportDto -> PageSettingsDto -> PdfEncryptionDto/DocumentProtectionDto',
  },
  {
    category: 'Template SDK',
    subcategory: 'Data Binding and Localization',
    title: 'Localized Template Properties',
    status: 'Ready',
    description: 'Create a localized design model from C# with active languages, localized placeholders, RTL text, and target-language export settings.',
    preview: { kind: 'table', rows: [['Language', 'SUBJECT'], ['de', 'Rechnung'], ['en', 'Invoice'], ['ar', 'فاتورة']] },
    csharp: `var design = new DesignExportDto
{
    Name = "Localized invoice",
    PageSettings = new PageSettingsDto
    {
        SystemLanguage = "de",
        ActiveLanguages = ["de", "en", "ar"],
        TargetLanguage = "ar",
        LocalizedProperties =
        [
            new LocalizedPropertyDto
            {
                Key = "SUBJECT",
                Scope = "global",
                LocalizedValues =
                {
                    ["de"] = "Rechnung",
                    ["en"] = "Invoice",
                    ["ar"] = "فاتورة"
                }
            }
        ]
    },
    Pages =
    [
        new PageDto
        {
            Id = "page-1",
            Elements =
            [
                new ElementDto
                {
                    Id = "headline",
                    Type = "text",
                    Content = "{{SUBJECT}} #1001",
                    Language = "ar",
                    TextDirection = "rtl",
                    ElementLanguage = "ar",
                    X = 330,
                    Y = 40,
                    Width = 220,
                    Height = 32
                }
            ]
        }
    ]
};`,
    json: `{
  "pageSettings": {
    "systemLanguage": "de",
    "activeLanguages": ["de", "en", "ar"],
    "targetLanguage": "ar",
    "localizedProperties": [{ "key": "SUBJECT", "scope": "global" }]
  },
  "element": {
    "content": "{{SUBJECT}} #1001",
    "language": "ar",
    "textDirection": "rtl",
    "elementLanguage": "ar"
  }
}`,
    model: 'DesignExportDto -> PageSettingsDto -> LocalizedPropertyDto -> ElementDto',
  },
  {
    category: 'Template SDK',
    subcategory: 'Data Binding and Localization',
    title: 'RTL and LTR Text Direction',
    status: 'Ready',
    description: 'Create left-to-right and right-to-left text elements from C# with explicit language tags, text direction, and language-scoped positioning.',
    preview: { kind: 'table', rows: [['Direction', 'Example'], ['LTR', 'Invoice #1001'], ['RTL', 'فاتورة #1001']] },
    csharp: `var design = new DesignExportDto
{
    Name = "Direction-aware invoice",
    PageSettings = new PageSettingsDto
    {
        SystemLanguage = "en",
        ActiveLanguages = ["en", "ar"]
    },
    Pages =
    [
        new PageDto
        {
            Id = "page-1",
            Elements =
            [
                new ElementDto
                {
                    Id = "headline-en",
                    Type = "text",
                    Content = "Invoice #1001",
                    Language = "en",
                    TextDirection = "ltr",
                    ElementLanguage = "en",
                    X = 40,
                    Y = 40,
                    Width = 240,
                    Height = 32
                },
                new ElementDto
                {
                    Id = "headline-ar",
                    Type = "text",
                    Content = "فاتورة #1001",
                    Language = "ar",
                    TextDirection = "rtl",
                    ElementLanguage = "ar",
                    X = 315,
                    Y = 40,
                    Width = 240,
                    Height = 32,
                    LangOverrides = new Dictionary<string, LangOverrideDto>
                    {
                        ["ar"] = new() { X = 315, Y = 40, Rotation = 0 }
                    }
                }
            ]
        }
    ]
};`,
    json: `{
  "ltr": {
    "language": "en",
    "textDirection": "ltr",
    "elementLanguage": "en"
  },
  "rtl": {
    "language": "ar",
    "textDirection": "rtl",
    "elementLanguage": "ar",
    "langOverrides": { "ar": { "x": 315, "y": 40, "rotation": 0 } }
  }
}`,
    model: 'DesignExportDto -> ElementDto.Language/TextDirection/ElementLanguage/LangOverrides',
  },
  {
    category: 'Template SDK',
    subcategory: 'Data Binding and Localization',
    title: 'Bound Elements and Repeated Rows',
    status: 'Ready',
    description: 'Create data-bound element definitions from C# with binding paths, expressions, conditional visibility, and repeat metadata.',
    preview: { kind: 'table', rows: [['Binding', 'Use'], ['customer.name', 'Text'], ['invoice.items', 'Repeat']] },
    csharp: `var design = new DesignExportDto
{
    Name = "Bound invoice",
    Pages =
    [
        new PageDto
        {
            Id = "page-1",
            Elements =
            [
                new ElementDto
                {
                    Id = "customer-name",
                    Type = "text",
                    Content = "Customer: {{customer.name}}",
                    Binding = "customer.name",
                    Expression = "customer.name",
                    VisibleExpression = "customer.active == true",
                    X = 40,
                    Y = 64,
                    Width = 260,
                    Height = 24
                },
                new ElementDto
                {
                    Id = "items",
                    Type = "table",
                    Binding = "invoice.items",
                    Repeat = new RepeatDto
                    {
                        DataPath = "invoice.items",
                        TemplateId = "item-row-template"
                    },
                    CellData = [["Item", "Qty", "Total"]],
                    HeaderRow = true,
                    X = 40,
                    Y = 120,
                    Width = 500,
                    Height = 160
                }
            ]
        }
    ]
};`,
    json: `{
  "text": {
    "binding": "customer.name",
    "expression": "customer.name",
    "visibleExpression": "customer.active == true"
  },
  "table": {
    "binding": "invoice.items",
    "repeat": {
      "dataPath": "invoice.items",
      "rowTemplate": ["{{name}}", "{{quantity}}", "{{total}}"]
    }
  }
}`,
    model: 'DesignExportDto -> ElementDto.Binding/Expression/VisibleExpression/Repeat',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Workbook and Sheet Authoring',
    title: 'Workbook and Cells',
    status: 'Ready',
    description: 'Create workbooks, sheets, cells, values, styles, hyperlinks, comments, and number formats from C#.',
    preview: { kind: 'spreadsheet', value: 'Invoice workbook', rows: [['A1', 'Invoice #1001'], ['B2', '19.80']] },
    csharp: `var workbook = PVAD.Generator.Spreadsheet.CreateWorkbook("Invoice workbook");
var sheet = workbook.AddSheet("Invoice");

sheet.Cell("A1")
    .Value("Invoice #1001")
    .Style(style => style.Bold().FontSize(16));

sheet.Cell("B2")
    .Value(19.80)
    .NumberFormat("#,##0.00");`,
    json: `{
  "type": "spreadsheet",
  "name": "Invoice workbook",
  "sheets": [
    {
      "name": "Invoice",
      "cells": [
        { "address": "A1", "value": "Invoice #1001", "style": { "bold": true, "fontSize": 16 } },
        { "address": "B2", "value": 19.8, "numberFormat": "#,##0.00" }
      ]
    }
  ]
}`,
    model: 'Workbook -> Worksheet -> Cell -> Value -> Style',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Cells Styles and Columns',
    title: 'Cell Styling and Columns',
    status: 'Ready',
    description: 'Style individual cells and configure worksheet columns with width, hidden state, and outline levels. The hyperlink illustrates the selected PVADE domain, not a verified deployment.',
    preview: { kind: 'spreadsheet', value: 'Styled sheet', rows: [['A1', 'Header'], ['Column B', 'Hidden'], ['Column C', 'Outline 1']] },
    csharp: `var workbook = PVAD.Generator.Spreadsheet.CreateWorkbook("Styled workbook");
var sheet = workbook.AddSheet("Styled");

sheet.Cell("A1")
    .Value("Header")
    .Style(style => style
        .Bold()
        .Italic()
        .Font("Inter")
        .FontSize(14)
        .Color("#111827")
        .Background("#e8f2ff")
        .Align("center"));

sheet.Cell("A2").Comment("Review this value");
sheet.Cell("A3").Hyperlink("https://pvade.com");
sheet.Column(2).Width(24).Hidden();
sheet.Column(3).OutlineLevel(1);`,
    json: `{
  "type": "spreadsheetStyle",
  "cell": {
    "address": "A1",
    "style": {
      "bold": true,
      "italic": true,
      "fontFamily": "Inter",
      "fontSize": 14,
      "color": "#111827",
      "backgroundColor": "#e8f2ff",
      "textAlign": "center"
    }
  },
  "columns": [
    { "index": 2, "width": 24, "hidden": true },
    { "index": 3, "outlineLevel": 1 }
  ]
}`,
    model: 'Worksheet -> Cell/Column -> Style/Comment/Hyperlink/Layout',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Formulas Layout and Ranges',
    title: 'Formula and Layout',
    status: 'Ready',
    description: 'Use formulas, merged ranges, frozen panes, column widths, and XLSX export from C#.',
    preview: { kind: 'spreadsheet', value: 'Summary sheet', rows: [['A1:C1', 'Merged title'], ['C4', '=SUM(C2:C3)']] },
    csharp: `var workbook = PVAD.Generator.Spreadsheet.CreateWorkbook("Monthly summary");
var sheet = workbook.AddSheet("Summary");

sheet.Range("A1:C1").Merge();
sheet.Cell("A1").Value("Monthly summary");
sheet.Cell("C4").Formula("SUM(C2:C3)");
sheet.Column(1).Width(24);
sheet.Freeze(1, 0);

var xlsx = workbook.ToXlsx(recalculate: true);`,
    json: `{
  "type": "spreadsheet",
  "name": "Monthly summary",
  "sheets": [
    {
      "name": "Summary",
      "merges": ["A1:C1"],
      "frozenRows": 1,
      "columns": [{ "index": 1, "width": 24 }],
      "cells": [
        { "address": "A1", "value": "Monthly summary" },
        { "address": "C4", "formula": "SUM(C2:C3)" }
      ]
    }
  ]
}`,
    model: 'Workbook -> Worksheet -> Range/Column/Cell -> XlsxExport',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Import Export and File IO',
    title: 'Import Export and Save',
    status: 'Ready',
    description: 'Import XLSX/XLS/CSV content, export workbook bytes, or save as XLSX, XLS, CSV, or TSV by file extension.',
    preview: { kind: 'spreadsheet', value: 'File IO', rows: [['Format', 'API'], ['XLSX', 'ToXlsx / Save'], ['CSV', 'CsvSheetIo']] },
    csharp: `var workbook = PVAD.Generator.Spreadsheet.CreateWorkbook("Export sample");
var sheet = workbook.AddSheet("Data");
sheet.Cell("A1").Value("Customer");
sheet.Cell("B1").Value("Total");

byte[] xlsx = workbook.ToXlsx(recalculate: true);
workbook.Save("report.xlsx");
workbook.Save("report.xls");
workbook.Save("report.csv");
workbook.Save("report.tsv");

var importedXlsx = new ExcelWorkbookImporter().Import(stream, "source.xlsx");
var importedXls = new XlsWorkbookIo().Import(stream, "source.xls");
var csvSheet = CsvSheetIo.FromCsv(csvText, "CsvData");`,
    json: `{
  "type": "spreadsheetFileIo",
  "export": ["xlsx", "xls", "csv", "tsv"],
  "import": ["xlsx", "xls", "csv"],
  "apis": ["ToXlsx", "Save", "ExcelWorkbookImporter", "XlsWorkbookIo", "CsvSheetIo"]
}`,
    model: 'PvadWorkbook -> SpreadsheetDto -> Import/Export IO',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Operations Validation and Calculation',
    title: 'Validate Calculate and Sort',
    status: 'Ready',
    description: 'Validate workbook structure, calculate formulas, sort ranges, and run find/replace operations.',
    preview: { kind: 'spreadsheet', value: 'Workbook checks', rows: [['Task', 'API'], ['Validate', 'SpreadsheetValidator'], ['Sort', 'SortRange'], ['Replace', 'FindReplace']] },
    csharp: `SpreadsheetDto model = workbook.ToWorkbook();

var validation = new SpreadsheetValidator().Validate(model);
SpreadsheetDto calculated = new SpreadsheetCalculator().Calculate(model);

var operations = new SpreadsheetOperations();
operations.SortRange(model.Sheets[0], "A2:C20", keyColumnOffset: 2, ascending: false);
int replacements = operations.FindReplace(model, "Draft", "Final", matchCase: false);`,
    json: `{
  "type": "spreadsheetOperations",
  "validation": "SpreadsheetValidator.Validate",
  "calculation": "SpreadsheetCalculator.Calculate",
  "operations": ["SortRange", "FindReplace"]
}`,
    model: 'SpreadsheetDto -> Validator/Calculator/Operations -> Updated Workbook',
  },
  {
    category: 'Spreadsheet SDK',
    subcategory: 'Data and Design Conversion',
    title: 'Rows Fill and Design Conversion',
    status: 'Ready',
    description: 'Create sheets from row data, fill workbook placeholders from data, and convert a sheet into editable PVADE design output.',
    preview: { kind: 'spreadsheet', value: 'Data mapping', rows: [['Source', 'Output'], ['Rows', 'SheetDto'], ['Workbook', 'DesignExportDto']] },
    csharp: `var data = new SpreadsheetData();
SheetDto sheet = data.FromRows(rows, "Orders");

SpreadsheetDto workbookModel = workbook.ToWorkbook();
int filledCells = data.Fill(workbookModel, payload);

DesignExportDto design = new SpreadsheetToDesignConverter()
    .Convert(workbookModel, sheetIndex: 0, gridlines: true);`,
    json: `{
  "type": "spreadsheetDataConversion",
  "fromRows": "SheetDto",
  "fill": "Dictionary data to workbook cells",
  "convert": "SpreadsheetDto to DesignExportDto"
}`,
    model: 'Rows/Data -> SheetDto/SpreadsheetDto -> DesignExportDto',
  },
];

const pdfSdkSubgroups = [
  {
    title: 'PDF Generator',
    description: 'Document creation, page setup, metadata, viewer preferences, encryption, save options, streaming, bookmarks, sections, named destinations, table of contents, headers, footers, page numbers, watermarks, and flow layout.',
  },
  {
    title: 'PDF Page Content',
    description: 'Page-level content: text, paragraphs, lists, tables, images, charts, barcodes, QR codes, form fields, annotations, links, lines, rectangles, circles, polygons, and Bezier curves.',
  },
  {
    title: 'PDF Styling',
    description: 'Fonts, embedded fonts, RGB/CMYK/gray colors, opacity, stroke styles, line caps, line joins, alignment, vertical alignment, text decorations, RTL helpers, and layout styling.',
  },
  {
    title: 'PDF Analysis / Diagnostics',
    description: 'Coverage and diagnostics queries for pages with text, images, links, shapes, rotations, transparency, boundaries, bookmarks, named destinations, watermarks, headers, footers, and generation diagnostics.',
  },
].map((subgroup) => ({
  ...subgroup,
  examples: codeSdkExamples.filter((item) => item.category === 'PDF SDK' && item.subcategory === subgroup.title),
}));

const spreadsheetSdkSubgroups = [
  {
    title: 'Workbook and Sheet Authoring',
    description: 'Workbook creation, naming, sheet creation, sheet lookup by index/name, sheet count, defined names, JSON model access, and workbook save/export entry points.',
  },
  {
    title: 'Cells Styles and Columns',
    description: 'A1 and row/column cell access, values, formulas, number formats, comments, hyperlinks, bold/italic, font, font size, text color, background color, alignment, column width, hidden columns, and outline levels.',
  },
  {
    title: 'Formulas Layout and Ranges',
    description: 'Formula cells, merged ranges, range helpers, frozen rows/columns, column layout, and recalculated XLSX export.',
  },
  {
    title: 'Import Export and File IO',
    description: 'XLSX export/import, XLS export/import, CSV/TSV save, CSV parsing, and extension-based workbook saving.',
  },
  {
    title: 'Operations Validation and Calculation',
    description: 'Workbook validation, formula calculation, range sorting, and workbook-wide find/replace operations.',
  },
  {
    title: 'Data and Design Conversion',
    description: 'Sheet creation from row data, data fill into workbook cells, and conversion from SpreadsheetDto into editable PVADE design output.',
  },
].map((subgroup) => ({
  ...subgroup,
  examples: codeSdkExamples.filter((item) => item.category === 'Spreadsheet SDK' && item.subcategory === subgroup.title),
}));

const templateSdkSubgroups = [
  {
    title: 'Data Binding and Localization',
    description: 'C# construction of localized DesignExportDto models, language-scoped elements, binding paths, expressions, visibility conditions, and repeat metadata.',
  },
].map((subgroup) => ({
  ...subgroup,
  examples: codeSdkExamples.filter((item) => item.category === 'Template SDK' && item.subcategory === subgroup.title),
}));

const codeSdkGroups = [
  {
    title: 'PDF SDK',
    description: 'PDF generation comes first: page setup, content elements, forms, annotations, document navigation, watermarks, and save options.',
    subgroups: pdfSdkSubgroups,
    examples: codeSdkExamples.filter((item) => item.category === 'PDF SDK'),
  },
  {
    title: 'Spreadsheet SDK',
    description: 'Spreadsheet examples come after PDF: workbook creation, cells, formulas, ranges, formatting, validation, calculation, import, and XLSX export.',
    subgroups: spreadsheetSdkSubgroups,
    examples: codeSdkExamples.filter((item) => item.category === 'Spreadsheet SDK'),
  },
  {
    title: 'Template SDK',
    description: 'Template model examples for data binding, localization, language-specific elements, expressions, visibility rules, and repeat metadata.',
    subgroups: templateSdkSubgroups,
    examples: codeSdkExamples.filter((item) => item.category === 'Template SDK'),
  },
];

const exportSdkDocs = [
  {
    title: 'Word / Export',
    status: 'Ready',
    text: 'Document export covers DOCX generation, rich text, comments, footnotes, custom properties, document protection, and digital signing.',
    points: ['PVAD.Generator.Word.Export(design)', 'WordDocumentExporter', 'DigitalSigningService', 'DocumentProtectionService'],
    examples: [
      {
        title: 'Export DOCX from Design JSON',
        csharp: `DesignExportDto design = LoadDesign();

byte[] docx = PVAD.Generator.Word.Export(
    design,
    new ExportOptions
    {
        Format = "docx",
        FileName = "invoice.docx"
    });

File.WriteAllBytes("invoice.docx", docx);`,
        output: 'DOCX bytes with pages, text, tables, images, rich text where supported, comments, footnotes, custom properties, protection, and named styles.',
        model: 'DesignExportDto -> PVAD.Generator.Word.Export -> DOCX',
      },
      {
        title: 'Use WordDocumentExporter directly',
        csharp: `DesignExportDto design = LoadDesign();

var exporter = new WordDocumentExporter();
byte[] docx = exporter.Export(design);

IExporterCapabilities capabilities = exporter.Capabilities;`,
        output: 'Direct exporter access when the application needs capabilities or dependency-injected exporter boundaries.',
        model: 'DesignExportDto -> WordDocumentExporter -> IExporterCapabilities/DOCX',
      },
      {
        title: 'Sign generated DOCX',
        csharp: `using var docxStream = File.OpenRead("invoice.docx");
byte[] pfx = File.ReadAllBytes("certificate.pfx");

byte[] signedDocx = DigitalSigningService.SignDocx(
    docxStream,
    pfx,
    pfxPassword: "secret");

File.WriteAllBytes("invoice.signed.docx", signedDocx);`,
        output: 'Signed DOCX package after generation. Use after export, because signing is applied to the final document package.',
        model: 'DOCX stream + PFX -> DigitalSigningService -> signed DOCX',
      },
    ],
  },
  {
    title: 'Converter / Exporter',
    status: 'Ready',
    text: 'Converter/exporter documentation belongs beside export workflows and explains DesignExportDto output into PDF, DOCX, HTML, Markdown, XML, CSV, SVG, Image, TIFF, ODT, and Excel.',
    points: ['DocumentExporter', 'HtmlDocumentExporter', 'MarkdownDocumentExporter', 'SvgDocumentExporter', 'ImageDocumentExporter', 'ExcelDocumentExporter'],
    examples: [
      {
        title: 'Export HTML Markdown XML and CSV',
        csharp: `DesignExportDto design = LoadDesign();

byte[] html = new HtmlDocumentExporter().Export(design);
byte[] markdown = new MarkdownDocumentExporter().Export(design);
byte[] xml = new XmlDocumentExporter().Export(design);
byte[] csv = new CsvDocumentExporter().Export(design);`,
        output: 'Text-oriented output for web previews, documentation, data extraction, interchange, and lightweight automation.',
        model: 'DesignExportDto -> Text/document exporters -> HTML/Markdown/XML/CSV',
      },
      {
        title: 'Export SVG Image JPEG TIFF and ODT',
        csharp: `DesignExportDto design = LoadDesign();

byte[] svg = new SvgDocumentExporter().Export(design);
byte[] png = new ImageDocumentExporter().Export(design);
byte[] jpeg = new JpegDocumentExporter().Export(design);
byte[] tiff = new TiffDocumentExporter().Export(design);
byte[] odt = new OdtDocumentExporter().Export(design);`,
        output: 'Visual and office-document output for previews, thumbnails, archive workflows, print workflows, and OpenDocument consumers.',
        model: 'DesignExportDto -> Visual/document exporters -> SVG/PNG/JPEG/TIFF/ODT',
      },
      {
        title: 'Check exporter capabilities',
        csharp: `IDocumentExporter exporter = new ImageDocumentExporter();
IExporterCapabilities capabilities = exporter.Capabilities;

if (!capabilities.SupportsFormFields)
{
    // Render form fields as visual elements or choose PDF/DOCX output.
}

byte[] output = exporter.Export(design);`,
        output: 'Capability-aware export flow for formats that do not support every design feature.',
        model: 'IDocumentExporter -> IExporterCapabilities -> Export decision',
      },
    ],
  },
];

const migrationGuides = [
  {
    title: 'PDF Code Migration',
    status: 'Preview',
    text: 'Map third-party PDF SDK calls into PVADE code patterns and track missing API parity explicitly.',
  },
  {
    title: 'Nutrient Viewer to Designer Migration',
    status: 'Beta',
    text: 'Combine an original PDF with Nutrient Web SDK or PSPDFKit source and produce one editable PVADE design with preview and Open in Designer.',
  },
  {
    title: 'Report Designer Migration',
    status: 'Ready',
    text: 'Convert DevExpress, RDL/RDLC, ActiveReports, FastReport, Telerik, JasperReports, and Stimulsoft reports into editable PVADE designs.',
  },
  {
    title: 'Spreadsheet Code Migration',
    status: 'Preview',
    text: 'Plan spreadsheet provider migrations and workbook-driven automation paths.',
  },
  {
    title: 'Provider Taxonomy',
    status: 'Ready',
    text: 'Use the PVADE migration namespace taxonomy to distinguish domain, migration kind, and provider.',
  },
  {
    title: 'Migration Diagnostics',
    status: 'Ready',
    text: 'Understand severity, manual migration notes, and stable diagnostic IDs.',
  },
];

const migrationWorkflowSteps = [
  ['Choose the migration path', 'PDF Code, Report Designer, Spreadsheet Code, or Provider Taxonomy.'],
  ['Select provider/framework', 'Use the original technology, for example iText7, DevExpress XtraReport, RDL, ClosedXML, or Aspose.Cells.'],
  ['Submit source', 'Paste source code, upload a report designer file, or provide the original PDF together with Nutrient Viewer source.'],
  ['Review converted output', 'PDF and spreadsheet code produce PVAD-compatible code; Designer migration produces one editable design JSON document.'],
  ['Read diagnostics', 'Warnings identify unsupported patterns, manual follow-ups, or API areas outside deterministic migration.'],
  ['Open or export result', 'Open report output in PVADE Designer, copy generated code, generate preview, or download artifacts.'],
];

const pdfCodeMigrationProviders = [
  ['Nutrient .NET (formerly GdPicture.NET)', 'beta', 'Document creation, file/stream existing-PDF load, status-preserving control flow, page move/delete/clone/blank insert, CropBox read/set/reset, append-compatible one-based page-range extraction/split, path and loaded-document merge, static page selection, rotation, content, basic forms and annotations, AES-256 output, save, and disposal.', 'Encrypted cross-document sources, unsupported page-box kinds, bookmark/barcode/repeating-content split modes, rich appearance details, runtime signing, irreversible-redaction orchestration, PDF OCR, scanning, conversion, advanced permissions, and certificate security.'],
  ['Syncfusion PDF', 'full', 'Document/page/text/line/rectangle/image/save with top-left coordinate adapter.', 'Complex tables, forms, signatures, existing-PDF editing.'],
  ['iText7', 'full', 'PdfWriter/PdfDocument/Document, Paragraph, ShowTextAligned, PdfCanvas text/line/rectangle.', 'Advanced layout renderer model, forms, tagged PDF, signatures.'],
  ['Apryse (PDFTron)', 'full', 'PDFDoc creation, PageCreate/PagePushBack, document save.', 'ElementBuilder rich graphics, editing workflows, annotations.'],
  ['Aspose.PDF', 'full', 'Document, Pages.Add, TextFragment/TextBuilder positioned text.', 'Advanced DOM editing, forms, compliance, optimization.'],
  ['DsPdf (GrapeCity)', 'full', 'GcPdfDocument, NewPage, DrawString/DrawLine/DrawRectangle/FillRectangle, Save.', 'Advanced graphics, AcroForms, image processing.'],
  ['Foxit PDF SDK', 'full', 'PDFDoc, InsertPage/CreatePage, graphics draw calls, Save/SaveAs.', 'Runtime/library setup, editing APIs, rich annotations.'],
  ['DevExpress PDF', 'full', 'PdfDocumentProcessor, RenderNewPage, draw calls, SaveDocument.', 'Forms/signatures/report export produce follow-up diagnostics.'],
  ['Spire.PDF', 'full', 'PdfDocument, Pages.Add, Canvas.DrawString/DrawLine/DrawRectangle/FillRectangle, SaveToFile.', 'Tables, forms, annotations produce warnings.'],
  ['GemBox.Pdf', 'full', 'PdfDocument, Pages.Add, Content.DrawText/DrawLine/DrawRectangle, ComponentInfo.SetLicense removal.', 'Forms, encryption, annotations produce warnings.'],
  ['PDFKit.NET', 'full', 'Document/NewPage/Pages.Add, DrawText/DrawString/DrawLine/DrawRectangle, Save/Render.', 'Package identity must be manually verified; forms/encryption/annotations warning path.'],
  ['LEADTOOLS', 'full', 'PDFDocument, AddPage/Pages.Add, DrawText/DrawString/DrawLine/DrawRectangle, Save/Export.', 'Raster/OCR/barcode/conversion APIs are manual.'],
  ['IronPDF', 'pilot', 'ChromePdfRenderer scaffold, SaveAs to Save.', 'HTML/URL/Razor rendering converted to manual diagnostics.'],
  ['ActivePDF', 'pilot', 'Likely Toolkit-style generation only.', 'DocConverter, WebGrabber, COM/server, printer, merge, stamp workflows are manual.'],
  ['PDFTools / Pdftools SDK', 'pilot', 'Sdk.Initialize removal and cautious processing diagnostics.', 'SDK conversion/processing workflows remain manual; Toolbox direct generation is separate.'],
  ['PDF Toolbox SDK', 'pilot', 'Document.Create/Page.Create/TextGenerator.ShowLine to PVAD-compatible code.', 'Existing-PDF editing and rich styling remain manual.'],
];

const reportDesignerProviders = [
  ['DevExpress XtraReport', '.Designer.cs / C# report class', 'Bands, labels, lines, tables, charts, barcodes, images, page header/footer.', 'PVAD.Migration.Report.Designer.DevExpress'],
  ['RDL/RDLC / Syncfusion / Bold Reports', '.rdl / .rdlc', 'Textbox, tablix/table, line, rectangle, image, page header/footer, field bindings.', 'PVAD.Migration.Report.Designer.Rdl'],
  ['ActiveReports RPX', '.rpx', 'Section bands, labels, textboxes, line, barcode, page header/footer, DataField binding.', 'PVAD.Migration.Report.Designer.Rpx'],
  ['ActiveReportsJS', 'JSON report definition', 'Designer JSON report items where supported by the converter.', 'PVAD.Migration.Report.Designer.ActiveReportsJs'],
  ['FastReport', '.frx', 'Bands, TextObject, LineObject, BarcodeObject, style/font/color basics.', 'PVAD.Migration.Report.Designer.FastReport'],
  ['Telerik Reporting', '.trdx', 'Sections, named styles, text boxes, barcodes, page header/footer.', 'PVAD.Migration.Report.Designer.Telerik'],
  ['JasperReports', '.jrxml', 'Bands, staticText/textField, images, charts where mapping is available, $F{} bindings.', 'PVAD.Migration.Report.Designer.JasperReports'],
  ['Stimulsoft Reports', '.mrt', 'Bands, text, horizontal lines, page footer/header, {Source.Field} bindings.', 'PVAD.Migration.Report.Designer.Stimulsoft'],
];

const spreadsheetCodeMigrationProviders = [
  ['Aspose.Cells', 'full', 'PVAD.Migration.Spreadsheet.Code.Aspose', 'Workbook, Worksheets, Cells, values, styles, formulas.'],
  ['ClosedXML', 'full', 'PVAD.Migration.Spreadsheet.Code.ClosedXml', 'Reference implementation for workbook/sheet/cell/range authoring.'],
  ['EPPlus', 'full', 'PVAD.Migration.Spreadsheet.Code.Epplus', 'ExcelPackage, Worksheets, Cells indexers, values, formulas, styles.'],
  ['GemBox.Spreadsheet', 'full', 'PVAD.Migration.Spreadsheet.Code.GemBox', 'ExcelFile authoring and SetLicense removal.'],
  ['NPOI', 'full', 'PVAD.Migration.Spreadsheet.Code.Npoi', 'Workbook/sheet/row/cell creation patterns.'],
  ['Spire.XLS', 'full', 'PVAD.Migration.Spreadsheet.Code.Spire', 'Workbook/worksheet/range authoring patterns.'],
  ['SpreadsheetLight', 'full', 'PVAD.Migration.Spreadsheet.Code.SpreadsheetLight', 'SLDocument cells, formulas, styles where deterministic.'],
  ['Syncfusion XlsIO', 'full', 'PVAD.Migration.Spreadsheet.Code.Syncfusion', 'ExcelEngine, IWorkbook/IWorksheet/range authoring patterns.'],
];

const taxonomyRows = [
  ['PDF code migration', 'PVAD.Migration.Pdf.Code.<Provider>', 'Provider-specific C# PDF SDK code to PVADP generator code.'],
  ['PDF Viewer migration', 'PVAD.Migration.Pdf.Viewer.<Provider>', 'Viewer configuration and interchange data to PVADE Viewer integration artifacts.'],
  ['Report designer migration', 'PVAD.Migration.Report.Designer.<Provider>', 'Report designer files/classes to editable PVADE design JSON.'],
  ['Spreadsheet code migration', 'PVAD.Migration.Spreadsheet.Code.<Provider>', 'Spreadsheet library C# code to PVADE spreadsheet API code.'],
  ['Reserved spreadsheet datasource migration', 'PVAD.Migration.Spreadsheet.Datasource.<Provider>', 'Reserved for concrete datasource/file migration providers; not fake-created.'],
  ['Shared abstractions', 'PVAD.Migration.Abstractions', 'Common contracts and migration result shape.'],
  ['Roslyn infrastructure', 'PVAD.Migration.Roslyn', 'Shared C# source rewriting infrastructure.'],
];

const migrationApiRows = [
  ['Catalog', 'GET /api/pvad/v1/migrations/catalog', 'Discover providers and filter by domain and kind.'],
  ['Provider', 'GET /api/pvad/v1/migrations/{domain}/{kind}/{provider}', 'Read inputs, artifacts, status, limits, permissions, and Documentation ID.'],
  ['Examples', 'GET /api/pvad/v1/migrations/{domain}/{kind}/{provider}/examples', 'Load a safe backend-owned example when the provider publishes one.'],
  ['Convert', 'POST /api/pvad/v1/migrations/{domain}/{kind}/{provider}/convert', 'Return the common envelope and typed provider artifacts.'],
  ['Preview', 'POST /api/pvad/v1/migrations/{domain}/{kind}/{provider}/preview', 'Render a preview only when the catalog declares preview support.'],
];

const nutrientViewerConfigurationMappings = [
  ['NutrientViewer.load / PSPDFKit.load', 'Generated typed PVADE Viewer adapter', 'JavaScript is parsed as source and is never executed.'],
  ['container', 'mountSelector', 'Literal CSS selectors are preserved. Dynamic expressions require review.'],
  ['document', 'documentSource', 'Safe application-owned paths are retained. Local paths and remote customer URLs are removed.'],
  ['initialViewState.currentPageIndex', 'initialPageNumber', 'The zero-based Nutrient index becomes a one-based PVADE page number.'],
  ['initialViewState.zoom / FIT_TO_WIDTH', 'fit', 'Supported literal fit values are normalized to the typed Viewer handoff.'],
  ['locale / theme', 'normalized settings', 'Literal values are retained for application integration.'],
  ['toolbarItems', 'requested toolbar capabilities', 'PVADE permissions and entitlements remain authoritative.'],
  ['licenseKey / jwt / authPayload / serverUrl', 'omitted', 'Secrets and Document Engine authentication are never copied.'],
  ['event callbacks and custom UI', 'review diagnostic', 'Application-owned callback logic is not regenerated.'],
];

const nutrientCodeMappings = [
  ['NewPDF / NewPage / SelectPage', 'PdfDocument / AddPage / generated page variable', 'Static page selections are deterministic; dynamic and forward selections remain review items.'],
  ['DrawText / DrawTextBox', 'DrawText or DrawTextBoxFromTop', 'Measurement units, origin, standard font, size, and supported alignment are retained.'],
  ['DrawLine / DrawRectangle', 'DrawLine or DrawRectangle with origin-aware variants', 'Stateful line width, line color, fill color, and fill are retained; unsupported right-side origins and no-stroke rectangles receive review diagnostics.'],
  ['AddJpegImageFromFile + DrawImage', 'Image path + DrawImage', 'PVADE loads the original local image path; opaque GdPicture image resource IDs are not guessed.'],
  ['AddLinkToWebAnnotation', 'AddWebLink', 'Geometry and URI are retained; source border appearance is reported when it cannot be represented.'],
  ['AddTextFormField / AddCheckBoxFormField', 'AddTextField, AddMultilineTextField, or AddCheckBox', 'Geometry, name, value, multiline state, size, and checked state are retained; provider-specific appearance requires review.'],
  ['AddStickyNoteAnnotation', 'AddStickyNoteAnnotation', 'Position, contents, color, and opacity are retained; icon, author, subject, and popup details are reported as gaps.'],
  ['Encrypt(owner, user)', 'PdfSaveOptions.Encryption with AES-256', 'Literal passwords are removed and replaced by runtime secret lookups. PDF/A combined with encryption fails closed and requires a policy decision.'],
  ['OcrPage / TwainAcquire', 'Explicit application-service or hardware action', 'PVADE does not misrepresent image-to-design OCR as searchable-PDF OCR, and scanner acquisition remains customer-side.'],
  ['Aliases, fields, and parameters', 'Symbol-aware Roslyn evidence', 'Supported Nutrient/GdPicture symbols are resolved through aliases, fields, and method parameters; source locations are retained for review.'],
  ['ApplyRedaction', 'PVADE Trust review evidence', 'The recognized call is reported with source location and a safe next action. Migration does not execute irreversible redaction, copy PFX paths or passwords, or claim that content was removed.'],
  ['SignPDF / signature APIs', 'PVADE Trust review evidence', 'The recognized call is reported with source location and a safe next action. Migration does not sign, validate certificates, copy private-key material, PFX paths, passwords, or credentials.'],
];

const nutrientAnnotationMappings = [
  ['note, free text, stamp, image', 'Mapped', 'Bounds, page, identity, author, dates, opacity, lock state, and safe metadata are retained where valid.'],
  ['line, rectangle, ellipse', 'Mapped', 'Stroke, fill, width, opacity, and supported line caps are normalized.'],
  ['ink', 'Mapped', 'Independent point lines are retained with bounded point counts. Signature ink is omitted.'],
  ['highlight, underline, strikeout', 'Mapped', 'Text rectangles are converted to page-relative quad geometry.'],
  ['redaction mark', 'Review required', 'The visual mark is retained; PVADE does not claim that source content was irreversibly removed.'],
  ['comments, attachments, actions', 'Omitted with diagnostic', 'Threading, binary attachments, URI, launch, form, and JavaScript actions are not copied.'],
  ['unknown annotation types', 'Omitted with diagnostic', 'The result never reports exact fidelity for omitted behavior.'],
];

const nutrientFormMappings = [
  ['Text / multiline text', 'Mapped', 'String values plus required, read-only, and default-value metadata.'],
  ['Checkbox', 'Mapped with review for groups', 'Boolean values are supported; multi-widget checkbox groups are reduced explicitly.'],
  ['Radio button', 'Mapped', 'Selected option values and option metadata are retained.'],
  ['Combo box', 'Mapped as dropdown', 'String value, options, required, read-only, and default value are retained.'],
  ['List box', 'Mapped as list', 'String or string-array values and options are retained.'],
  ['Signature / push button', 'Omitted with diagnostic', 'Saved signatures, biometric data, credentials, and active button behavior are never exported.'],
];

const nutrientDiagnosticRows = [
  ['CANMIGNUTWEB002-006', 'Source size, language, syntax, and Viewer bootstrap validation.'],
  ['CANMIGNUTWEB020-035', 'Dynamic values, unsafe document sources, removed credentials, toolbar requests, events, and configuration review.'],
  ['CANMIGNUTJSON001-013', 'Instant JSON size, format, page, annotation, geometry, and identifier validation.'],
  ['CANMIGNUTJSON020-037', 'Redaction, signature ink, actions, comments, attachments, ink limits, quad geometry, and line-cap review.'],
  ['CANMIGNUTJSON040-048', 'Form metadata, values, unsupported fields, duplicates, and checkbox-group review.'],
];

const diagnosticRows = [
  ['Info', 'Converted deterministic pattern, removed provider setup, or noted compatibility behavior.'],
  ['Warning', 'Output is usable, but a source pattern needs review or manual parity check.'],
  ['Error', 'Conversion could not produce a reliable target for that input.'],
  ['Migrate manually', 'The source feature is outside deterministic conversion, for example signatures, existing-PDF editing, advanced HTML rendering, or provider-specific runtime services.'],
  ['Stable diagnostic IDs', 'Existing CANMIG... IDs remain stable for compatibility while namespace names move to PVAD.'],
];

const cookbook = [
  {
    title: 'PDF generation',
    status: 'Ready',
    text: 'Create business documents from structured data and reusable layout primitives.',
    tasks: ['Choose a template or code model', 'Bind data', 'Render or export output'],
    href: `${siteLinks.demo}#try/invoice`,
  },
  {
    title: 'Edit PDF',
    status: 'Planned',
    text: 'Track planned editing workflows for existing PDFs and imported document surfaces.',
    tasks: ['Import source file', 'Inspect mapped objects', 'Export edited output'],
    href: companyPage('products/pdf-viewer'),
  },
  {
    title: 'Forms',
    status: 'Preview',
    text: 'Plan form review and field workflows through the PDF Viewer and generated outputs.',
    tasks: ['Open viewer workflow', 'Inspect form fields', 'Connect to review scenarios'],
    href: `${siteLinks.demo}#try/viewer`,
  },
  {
    title: 'Annotations',
    status: 'Preview',
    text: 'Review annotation workflows and viewer feature gaps before implementation.',
    tasks: ['Open viewer demo', 'Review planned tools', 'Track parity gaps'],
    href: `${siteLinks.demo}#try/viewer`,
  },
  {
    title: 'Reports',
    status: 'Ready',
    text: 'Work with migrated report layouts, report sections, grouped data, charts, and designer handoff.',
    tasks: ['Choose report provider', 'Run designer migration', 'Open output in PVADE Designer'],
    href: `${siteLinks.demo}#try/report?d=grouped&s=short`,
  },
  {
    title: 'Import/export',
    status: 'Preview',
    text: 'Normalize incoming files and export generated JSON, PDF, and demo artifacts.',
    tasks: ['Choose input format', 'Normalize or migrate', 'Download output artifacts'],
    href: companyPage('products/importer'),
  },
];

const trackGuides = {
  editor: {
    readFirst: ['Designer', 'Templates', 'Elements'],
    tasks: ['Open a template in PVADE Designer', 'Inspect page size, margins, and shared elements', 'Preview output and export JSON'],
    related: [
      { label: 'Open live designer', href: siteLinks.designer },
      { label: 'Designer product page', href: companyPage('products/designer') },
      { label: 'Master-detail demo', href: `${siteLinks.demo}#try/report?d=grouped&s=short` },
    ],
  },
  code: {
    readFirst: ['PVAD.Generator', 'PVAD.WebApi', 'API Reference'],
    tasks: ['Activate the embedded .NET engine or authenticate to the REST API', 'Render or export a document model', 'Use diagnostics for failed imports or migrations'],
    related: [
      { label: 'Native library activation guide', href: '../../docs/guides/PVAD.Native-Library-Activation.md' },
      { label: 'Generator product page', href: companyPage('products/generator') },
      { label: 'Invoice demo', href: `${siteLinks.demo}#try/invoice` },
      { label: 'OpenAPI schema', href: '../../docs/schema/openapi.json' },
    ],
  },
  migration: {
    readFirst: ['Report Designer Migration', 'PDF Code Migration', 'Provider Taxonomy'],
    tasks: ['Choose code or designer migration', 'Review converted output and diagnostics', 'Open report output in PVADE Designer when available'],
    related: [
      { label: 'Migration product page', href: companyPage('products/migration') },
      { label: 'Code migration demo', href: `${siteLinks.demo}#try/migrate-code` },
      { label: 'Report migration demo', href: `${siteLinks.demo}#try/migrate-report` },
      { label: 'Report Designer migration', href: `${siteLinks.designer}pdf/migrations/designer` },
    ],
  },
};

const docEntryPoints = [
  {
    title: 'Use the Editor',
    label: 'Editor path',
    href: '#editor-path',
    text: 'Design templates, inspect elements, preview output, and move between visual workflows and generated JSON.',
  },
  {
    title: 'Integrate with Code',
    label: 'Code path',
    href: '#code-path',
    text: 'Start from .NET integration points: Generator, Importer, Migration, Infrastructure, WebApi, and references.',
  },
  {
    title: 'Migrate to PVADE',
    label: 'Migration path',
    href: '#migration',
    text: 'Convert provider-specific PDF code, report designer files, and spreadsheet workflows with diagnostics.',
  },
  {
    title: 'Explore APIs',
    label: 'Reference path',
    href: '#api-reference',
    text: 'Find generated API reference, OpenAPI artifacts, cookbook links, and endpoint-oriented guidance.',
  },
];

const demoExamples = [
  {
    title: 'Invoice / Booking Receipt',
    route: 'booking-receipt',
    docs: 'PDF generation',
    source: '/examples/booking-receipt/source.js',
    input: '/examples/booking-receipt/input.json',
    output: '/examples/booking-receipt/output.json',
  },
  {
    title: 'Master-detail report',
    route: 'master-detail-report',
    docs: 'Reports',
    source: '/examples/master-detail-report/source.js',
    input: '/examples/master-detail-report/input.json',
    output: '/examples/master-detail-report/output.json',
  },
  {
    title: 'Chart report',
    route: 'chart-report',
    docs: 'Elements',
    source: '/examples/chart-report/source.js',
    input: '/examples/chart-report/input.json',
    output: '/examples/chart-report/output.json',
  },
  {
    title: 'PDF viewer annotations/forms',
    route: 'pdf-viewer-annotations-forms',
    docs: 'PDF Viewer',
    source: '/examples/pdf-viewer-annotations-forms/source.js',
    input: '/examples/pdf-viewer-annotations-forms/input.json',
    output: '/examples/pdf-viewer-annotations-forms/output.json',
  },
  {
    title: 'Spreadsheet import/export',
    route: 'spreadsheet-import-export',
    docs: 'Spreadsheet',
    source: '/examples/spreadsheet-import-export/source.js',
    input: '/examples/spreadsheet-import-export/input.json',
    output: '/examples/spreadsheet-import-export/output.json',
  },
  {
    title: 'Provider migration examples',
    route: 'provider-migration-examples',
    docs: 'PVAD.Migration',
    source: '/examples/provider-migration-examples/source.js',
    input: '/examples/provider-migration-examples/input.json',
    output: '/examples/provider-migration-examples/output.json',
  },
];

const quickstarts = [
  {
    title: 'Editor Quickstart',
    label: 'Editor',
    steps: ['Open PVADE Designer', 'Choose or import a template', 'Preview output and inspect JSON'],
    command: 'cd pvad-designer && npm run dev',
  },
  {
    title: 'Code Quickstart',
    label: 'SDK',
    steps: ['Start the backend API', 'Create or load a document model', 'Render, migrate, import, or export through PVADE endpoints'],
    command: 'dotnet build',
  },
  {
    title: 'Migration Quickstart',
    label: 'Migration',
    steps: ['Choose code or designer migration', 'Upload or paste provider input', 'Review diagnostics before opening in designer'],
    command: 'open /pdf/migrations/designer',
  },
];

const referenceLinks = [
  {
    title: 'DocFX API Reference',
    status: 'Planned',
    text: 'Generated .NET API reference for PVADE packages.',
    href: '../../docs/api/',
  },
  {
    title: 'OpenAPI Schema',
    status: 'Ready',
    text: 'WebApi contract for migration, import, and export endpoints.',
    href: '../../docs/schema/openapi.json',
  },
  {
    title: 'C# Cookbook',
    status: 'Preview',
    text: 'Task-oriented examples for generator and integration workflows.',
    href: '../../docs/csharp-cookbook.md',
  },
];

const checklistLinks = [
  'PVAD.Web-Design-System',
  'PVAD.Company',
  'PVAD.Documentation',
  'PVAD.Demo',
  'Migration-Namespace-Taxonomy',
  'PvadPdf-Provider-Feature-Gaps',
];

function itemTitle(item) {
  return typeof item === 'string' ? item : item.title;
}

function renderNavList(items) {
  return items.map((item) => `<a href="#${slug(itemTitle(item))}">${itemTitle(item)}</a>`).join('');
}

function renderDetailNavList(items) {
  return items.map((item) => `<a href="#${slug(itemTitle(item))}-details">${itemTitle(item)}</a>`).join('');
}

function renderReleaseNav() {
  return `
    <details class="pvad-doc-nav__section">
      <summary>Release Notes</summary>
      <a class="pvad-doc-nav__featured" href="#release-notes">Overview</a>
      <a href="#designer-feature-status">Feature status</a>
      <a href="#designer-notifications">Notifications</a>
      ${pvadReleases
        .map((release) => `<a href="#release-notes-${slug(release.version)}">PVADE Designer ${release.version}${release.version === pvadVersion ? ' <span class="pvad-status pvad-status--beta">New</span>' : ''}</a>`)
        .join('')}
    </details>
  `;
}

function renderDesignerReleaseNotes() {
  const categories = [
    ['added', 'Added'],
    ['improved', 'Improved'],
    ['fixed', 'Fixed'],
    ['security', 'Security'],
    ['deprecated', 'Deprecated'],
    ['breaking', 'Breaking'],
  ];
  return `
    <div class="pvad-doc-release-filters" role="group" aria-label="Filter releases">
      <button class="is-active" type="button" data-release-filter="all">All</button>
      <button type="button" data-release-filter="stable">Stable</button>
      <button type="button" data-release-filter="beta">Beta</button>
      <button type="button" data-release-filter="alpha">Alpha</button>
    </div>
    <section class="pvad-card pvad-doc-detail" id="release-upgrade-2-0-0">
      <h3>Upgrading to PVADE 2.0</h3>
      <p>Back up stored projects and configuration and test the upgrade in a separate environment before changing an existing installation.</p>
      <ul>
        <li>Update integrations to the current PVAD technical names, configuration keys and v1 API routes. Retired product-name aliases are no longer accepted.</li>
        <li>Review organization ownership, account permissions and the revised native-license contract. Server and native licenses have separate responsibilities.</li>
        <li>Deploy the API, Designer and Documentation from the same release. Confirm version information and unread release notifications after signing in.</li>
      </ul>
      <p>Production hosting and signing-key setup remain separate deployment tasks. This release summary does not establish production or external conformance approval.</p>
    </section>
    <div class="pvad-doc-detail-stack pvad-doc-release-list">
      ${pvadReleases.map((release) => `
        <article
          class="pvad-card pvad-doc-detail pvad-doc-release"
          id="release-notes-${slug(release.version)}"
          data-release-channel="${escapeHtml(release.channel)}"
        >
          <div class="pvad-doc-detail__header">
            <span class="pvad-status pvad-status--${escapeHtml(release.channel)}">${escapeHtml(release.channel)}</span>
            ${release.version === pvadVersion ? '<span class="pvad-status pvad-status--beta" data-current-release>New</span>' : ''}
            <p class="pvad-kicker">${escapeHtml(release.publishedAt)}</p>
            <h3>${escapeHtml(release.title)}</h3>
            <p>${escapeHtml(release.summary)}</p>
          </div>
          <div class="pvad-doc-release-changes">
            ${categories.map(([key, label]) => release.changes[key]?.length ? `
              <section>
                <h4>${label}</h4>
                <ul>${release.changes[key].map((entry) => `<li>${escapeHtml(entry)}</li>`).join('')}</ul>
              </section>
            ` : '').join('')}
          </div>
          ${release.migrationPath ? `<p><a href="${escapeHtml(release.migrationPath)}">Upgrade guide</a></p>` : ''}
          <div class="pvad-doc-feature-list">
            ${release.featureIds.map((featureId) => {
              const feature = designerFeatures.find((item) => item.id === featureId);
              return `<span>${escapeHtml(feature?.fallbackTitle ?? featureId)}</span>`;
            }).join('')}
          </div>
        </article>
      `).join('')}
    </div>
  `;
}

function renderElementNav(items) {
  const categories = [...new Set(items.map((item) => item.category))];
  return `
    <details class="pvad-doc-nav__section" open>
      <summary>Element Reference</summary>
      <a class="pvad-doc-nav__featured" href="#element-reference">Overview</a>
      ${categories
        .map((category) => `
          <details class="pvad-doc-nav__section pvad-doc-nav__section--nested">
            <summary>${category}</summary>
            ${items
              .filter((item) => item.category === category)
              .map((item) => `<a class="pvad-doc-nav__subitem" href="#${slug(item.title)}-element">${item.title}</a>`)
              .join('')}
          </details>
        `)
        .join('')}
    </details>
  `;
}

function renderCodeSdkNav(groups, exportItems) {
  return `
    ${groups
      .map((group) => `
        <details class="pvad-doc-nav__section" open>
          <summary>${group.title}</summary>
          <a class="pvad-doc-nav__featured" href="#${slug(group.title)}">${group.title} Overview</a>
          ${group.subgroups
            ? group.subgroups
                .map((subgroup) => `
                  <details class="pvad-doc-nav__section pvad-doc-nav__section--nested">
                    <summary>${subgroup.title}</summary>
                    ${subgroup.examples
                      .map((item) => `<a class="pvad-doc-nav__subitem" href="#${slug(item.title)}">${item.title}</a>`)
                      .join('')}
                  </details>
                `)
                .join('')
            : group.examples
                .map((item) => `<a class="pvad-doc-nav__subitem" href="#${slug(item.title)}">${item.title}</a>`)
                .join('')}
        </details>
      `)
      .join('')}
    ${exportItems.map((item) => `<a href="#${slug(item.title)}">${item.title}</a>`).join('')}
  `;
}

function statusClass(status) {
  if (status === 'Ready') return 'pvad-status--ready';
  if (status === 'Preview') return 'pvad-status--preview';
  return 'pvad-status--planned';
}

function renderCards(items) {
  return items
    .map(
      (item) => `
        <article class="pvad-card pvad-doc-card" id="${slug(itemTitle(item))}">
          <span class="pvad-status ${statusClass(item.status ?? 'Planned')}">${item.status ?? 'Planned'}</span>
          <h3>${itemTitle(item)}</h3>
          <p>${item.text ?? descriptionFor(itemTitle(item))}</p>
        </article>
      `,
    )
    .join('');
}

function renderEntryPoints(items) {
  return items
    .map(
      (item) => `
        <a class="pvad-card pvad-doc-entry" href="${item.href}">
          <span class="pvad-status pvad-status--ready">${item.label}</span>
          <h2>${item.title}</h2>
          <p>${item.text}</p>
        </a>
      `,
    )
    .join('');
}

function renderQuickstarts(items) {
  return items
    .map(
      (item) => `
        <article class="pvad-card pvad-doc-quickstart-card">
          <span class="pvad-status pvad-status--ready">${item.label}</span>
          <h3>${item.title}</h3>
          <ol>
            ${item.steps.map((step) => `<li>${step}</li>`).join('')}
          </ol>
          <pre class="pvad-code"><code>${item.command}</code></pre>
        </article>
      `,
    )
    .join('');
}

function renderCodePreview(preview) {
  const safeValue = escapeHtml(preview.value ?? '');
  const content = {
    text: `<div class="pvad-sdk-preview-text">${safeValue}</div>`,
    image: `<div class="pvad-sdk-preview-image">${safeValue}</div>`,
    table: `<div class="pvad-sdk-preview-table">${(preview.rows ?? [['Item', 'Qty', 'Total'], ['Coffee', '2', '19.80']]).flat().map((cell) => `<span>${escapeHtml(cell)}</span>`).join('')}</div>`,
    chart: `<div class="pvad-sdk-preview-chart">${(preview.values ?? [10, 20]).map((value) => `<i style="height:${Math.max(18, Math.min(92, Number(value) * 4))}%"></i>`).join('')}</div>`,
    barcode: `<div class="pvad-sdk-preview-barcode">|||| ||| ||||<small>${safeValue}</small></div>`,
    field: `<label class="pvad-sdk-preview-field"><span>${safeValue}</span><input value="${escapeHtml(preview.placeholder ?? 'Enter name')}" readonly></label>`,
    shape: `<div class="pvad-sdk-preview-shape"><span></span><strong>${safeValue}</strong></div>`,
    watermark: `<div class="pvad-sdk-preview-watermark">${safeValue}</div>`,
    spreadsheet: `<div class="pvad-sdk-preview-table pvad-sdk-preview-spreadsheet">${(preview.rows ?? [['A1', safeValue]]).flat().map((cell) => `<span>${escapeHtml(cell)}</span>`).join('')}</div>`,
  };

  return `
    <div class="pvad-sdk-preview-page">
      ${content[preview.kind] ?? `<div>${safeValue}</div>`}
    </div>
  `;
}

function renderCodeSdkExamples(items) {
  return items
    .map((item) => `
      <section class="pvad-card pvad-doc-detail pvad-code-sdk-example" id="${slug(item.title)}" data-example-index="${codeSdkExamples.indexOf(item)}">
        <div class="pvad-doc-detail__header">
          <span class="pvad-status ${statusClass(item.status)}">${item.status}</span>
          <h3>${item.title}</h3>
          <p>${item.description}</p>
          <p>Browser parser preview of a C# excerpt. This does not compile or execute the SDK. Java and Python examples are planned.</p>
        </div>
        <div class="pvad-code-playground">
          <div class="pvad-code-sdk-tabs pvad-code-language-tabs" aria-label="${item.title} language tabs">
            <button class="is-active" type="button" data-language="csharp">C#</button>
            <button type="button" data-language="java">Java</button>
            <button type="button" data-language="python">Python</button>
          </div>
          <div class="pvad-code-editor-shell">
            <textarea class="pvad-code-editor" spellcheck="false" aria-label="${item.title} C# code">${escapeHtml(item.csharp)}</textarea>
            <div class="pvad-code-playground-actions">
              <button class="pvad-button pvad-button--primary pvad-code-run" type="button">Update preview</button>
              <span class="pvad-code-run-status">Parser preview</span>
            </div>
          </div>
          <div class="pvad-code-sdk-tabs pvad-code-output-tabs" aria-label="${item.title} output tabs">
            <button class="is-active" type="button" data-output="preview">Preview</button>
            <button type="button" data-output="json">JSON</button>
            <button type="button" data-output="model">Model</button>
          </div>
          <div class="pvad-code-output-panel is-active" data-output-panel="preview">
            ${renderCodePreview(item.preview)}
          </div>
          <div class="pvad-code-output-panel" data-output-panel="json">
            <pre class="pvad-code"><code>${escapeHtml(item.json)}</code></pre>
          </div>
          <div class="pvad-code-output-panel" data-output-panel="model">
            <pre class="pvad-code"><code>${escapeHtml(item.model)}</code></pre>
          </div>
        </div>
      </section>
    `)
    .join('');
}

function renderCodeSdkGroups(groups) {
  return groups
    .map(
      (group) => `
        <section class="pvad-doc-sdk-group" id="${slug(group.title)}">
          <div class="pvad-doc-sdk-group__header">
            <p class="pvad-kicker">${group.title}</p>
            <h3>${group.title} examples</h3>
            <p>${group.description}</p>
          </div>
          ${group.subgroups
            ? group.subgroups
                .map((subgroup) => `
                  <section class="pvad-doc-sdk-subgroup" id="${slug(subgroup.title)}">
                    <div class="pvad-doc-sdk-subgroup__header">
                      <p class="pvad-kicker">${group.title}</p>
                      <h4>${subgroup.title}</h4>
                      <p>${subgroup.description}</p>
                      <div class="pvad-doc-sdk-subgroup__links" aria-label="${subgroup.title} examples">
                        ${subgroup.examples
                          .map((item) => `<a href="#${slug(item.title)}">${item.title}</a>`)
                          .join('')}
                      </div>
                    </div>
                    ${renderCodeSdkExamples(subgroup.examples)}
                  </section>
                `)
                .join('')
            : renderCodeSdkExamples(group.examples)}
        </section>
      `,
    )
    .join('');
}

function renderExportSdkDocs(items) {
  return items
    .map(
      (item) => `
        <section class="pvad-card pvad-doc-detail" id="${slug(item.title)}">
          <div class="pvad-doc-detail__header">
            <span class="pvad-status ${statusClass(item.status)}">${item.status}</span>
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </div>
          <div class="pvad-doc-feature-list">
            ${item.points.map((point) => `<span>${point}</span>`).join('')}
          </div>
          ${item.image
            ? `<figure class="pvad-doc-screenshot">
                <img src="${item.image.src}" alt="${item.image.alt}">
                <figcaption>${item.image.caption}</figcaption>
              </figure>`
            : ''}
          ${item.examples
            ? `
              <div class="pvad-export-example-grid">
                ${item.examples
                  .map((example) => `
                    <article class="pvad-export-example">
                      <h4>${example.title}</h4>
                      <pre class="pvad-code"><code>${escapeHtml(example.csharp)}</code></pre>
                      <dl>
                        <div>
                          <dt>Output</dt>
                          <dd>${example.output}</dd>
                        </div>
                        <div>
                          <dt>Model</dt>
                          <dd>${example.model}</dd>
                        </div>
                      </dl>
                    </article>
                  `)
                  .join('')}
              </div>
            `
            : ''}
        </section>
      `,
    )
    .join('');
}

function renderReferenceLinks(items) {
  return items
    .map(
      (item) => `
        <a class="pvad-card pvad-doc-reference-card" href="${item.href}">
          <span class="pvad-status ${statusClass(item.status ?? 'Planned')}">${item.status ?? 'Planned'}</span>
          <h3>${item.title}</h3>
          <p>${item.text}</p>
        </a>
      `,
    )
    .join('');
}

function renderChecklistLinks(items) {
  return items
    .map((item) => `<span class="pvad-status pvad-status--preview">${item}</span>`)
    .join('');
}

function renderCookbook(items) {
  return items
    .map(
      (item) => `
        <article class="pvad-card pvad-doc-cookbook-card">
          <span class="pvad-status ${statusClass(item.status)}">${item.status}</span>
          <h3>${item.title}</h3>
          <p>${item.text}</p>
          <ul>
            ${item.tasks.map((task) => `<li>${task}</li>`).join('')}
          </ul>
          <a href="${item.href}">Open related resource</a>
        </article>
      `,
    )
    .join('');
}

function renderDemoExamples(items) {
  return items
    .map(
      (item) => `
        <article class="pvad-card pvad-doc-demo-card">
          <span class="pvad-status pvad-status--ready">${item.docs}</span>
          <h3>${item.title}</h3>
          <p>JavaScript data-mapping sample with an illustrative browser preview. It does not execute PDF generation, file conversion or a migration engine.</p>
          <div class="pvad-doc-demo-links">
            <a href="${siteLinks.demo}${demoRoute(item.route)}">Open demo</a>
            <a href="${siteLinks.demo}${item.input.slice(1)}">Input</a>
            <a href="${siteLinks.demo}${item.output.slice(1)}">Illustrative output (JSON)</a>
            <a href="${siteLinks.demo}examples/${item.route}/source-result.json">Executed source result (JSON)</a>
            <a href="${siteLinks.demo}${item.source.slice(1)}">Source</a>
          </div>
        </article>
      `,
    )
    .join('');
}

function renderTrackGuide(guide) {
  return `
    <div class="pvad-doc-track-guide">
      <article class="pvad-card">
        <h3>Read first</h3>
        <ol>
          ${guide.readFirst.map((item) => {
            const target = { Designer: 'designer-details', Templates: 'templates-details', Elements: 'elements-details', 'PVAD.Generator': 'pdf-sdk', 'PVAD.WebApi': 'api-reference' }[item] ?? slug(item);
            return `<li><a href="#${target}">${item}</a></li>`;
          }).join('')}
        </ol>
      </article>
      <article class="pvad-card">
        <h3>Common tasks</h3>
        <ul>
          ${guide.tasks.map((item) => `<li>${item}</li>`).join('')}
        </ul>
      </article>
      <article class="pvad-card">
        <h3>Related links</h3>
        <div class="pvad-doc-related-links">
          ${guide.related.map((item) => `<a href="${item.href}">${item.label}</a>`).join('')}
        </div>
      </article>
    </div>
  `;
}

function renderDetailedDocs(items) {
  return items
    .map(
      (item) => `
        <section class="pvad-card pvad-doc-detail" id="${slug(item.title)}-details">
          <div class="pvad-doc-detail__header">
            <span class="pvad-status ${statusClass(item.status)}">${item.status}</span>
            <h3>${item.title}</h3>
            <p>${item.purpose}</p>
          </div>
          <div class="pvad-doc-detail__grid">
            <article>
              <h4>When to use</h4>
              <ul>
                ${item.whenToUse.map((text) => `<li>${text}</li>`).join('')}
              </ul>
            </article>
            <article>
              <h4>Core concepts</h4>
              <ul>
                ${item.concepts.map((text) => `<li>${text}</li>`).join('')}
              </ul>
            </article>
            <article>
              <h4>Common tasks</h4>
              <ul>
                ${item.tasks.map((text) => `<li>${text}</li>`).join('')}
              </ul>
            </article>
          </div>
          <div class="pvad-doc-related-links">
            ${item.related.map((link) => `<a href="${link.href}">${link.label}</a>`).join('')}
          </div>
          ${item.images
            ? `<div class="pvad-doc-screenshot-grid">
                ${item.images.map((image) => `
                  <figure class="pvad-doc-screenshot">
                    <img src="${image.src}" alt="${image.alt}" loading="lazy">
                    <figcaption>${image.caption}</figcaption>
                  </figure>
                `).join('')}
              </div>`
            : ''}
          ${item.examples
            ? `
              <div class="pvad-export-example-grid">
                ${item.examples
                  .map((example) => `
                    <article class="pvad-export-example">
                      <h4>${example.title}</h4>
                      <pre class="pvad-code"><code>${escapeHtml(example.json)}</code></pre>
                      <dl>
                        <div>
                          <dt>How it works</dt>
                          <dd>${example.note}</dd>
                        </div>
                      </dl>
                    </article>
                  `)
                  .join('')}
              </div>
            `
            : ''}
          ${item.title === 'Designer' ? renderDesignerWorkflow() : ''}
          ${item.title === 'Element Library' ? renderElementLibraryGuide() : ''}
        </section>
      `,
    )
    .join('');
}

function renderDesignerWorkflow() {
  return `
    <div class="pvad-doc-workflow" id="designer-workflow">
      <div class="pvad-doc-workflow__header">
        <h4>Designer workflow</h4>
        <p>Follow this path when building a template from scratch or reviewing a migrated report in PVADE Designer.</p>
      </div>
      <div class="pvad-doc-workflow__steps">
        ${designerWorkflowSteps.map((step, index) => `
          <article class="pvad-doc-workflow-step">
            <span class="pvad-doc-workflow-step__number">${index + 1}</span>
            <div>
              <h5>${step.title}</h5>
              <p>${step.description}</p>
              <ul>
                ${step.actions.map((action) => `<li>${action}</li>`).join('')}
              </ul>
              <strong>Result: ${step.result}</strong>
            </div>
          </article>
        `).join('')}
      </div>
      <div class="pvad-doc-workflow__panels">
        ${renderMigrationProviderTable(['Designer area', 'What it is used for'], designerPanelReference)}
      </div>
    </div>
  `;
}

function renderElementLibraryGuide() {
  return `
    <div class="pvad-element-library-guide" id="element-library-workflow">
      <section class="pvad-doc-guide-section">
        <div>
          <p class="pvad-kicker">Elements mode</p>
          <h4>Find and favorite individual elements</h4>
          <ol>
            <li>Open <strong>Elements</strong> at the top of the left Designer panel.</li>
            <li>Enter a localized name, description, or keyword in <strong>Search elements</strong>.</li>
            <li>Expand the required category and click an element to add it to the active page.</li>
            <li>Select the star beside an element to add or remove it from <strong>Favorites</strong>.</li>
          </ol>
          <p>Favorites are personal to your user account, remain in their original categories, and synchronize independently of the active organization. A locally cached copy remains visible during a temporary connection failure.</p>
        </div>
        <figure class="pvad-doc-screenshot">
          <img src="/images/designer/element-library-favorites.png" alt="PVADE Designer Elements panel showing search, Favorites, and organized element categories">
          <figcaption>Elements remain organized by purpose while Favorites provides a fast personal shortcut.</figcaption>
        </figure>
      </section>

      <section class="pvad-doc-guide-section">
        <div>
          <p class="pvad-kicker">Content mode</p>
          <h4>Insert reusable blocks and page kits</h4>
          <ol>
            <li>Switch from <strong>Elements</strong> to <strong>Content</strong>.</li>
            <li>Search the library or select Forms, Invoices, Books, Certificates, Presentations, or Reports.</li>
            <li>Use the eye action to inspect the visual preview and content description.</li>
            <li>Select <strong>Insert content</strong>, or drag a block to the required canvas position.</li>
          </ol>
          <p><strong>Blocks</strong> add multiple elements to the active page. <strong>Page kits</strong> add one or more complete pages immediately after the active page.</p>
        </div>
        <figure class="pvad-doc-screenshot">
          <img src="/images/designer/content-library-preview.png" alt="PVADE Designer Content Library preview for an address form block">
          <figcaption>Preview content before inserting it. Configurable blocks also expose their editable field list here.</figcaption>
        </figure>
      </section>

      <section class="pvad-doc-guide-section pvad-doc-guide-section--single">
        <div>
          <p class="pvad-kicker">Catalog reference</p>
          <h4>Element categories</h4>
          ${renderMigrationProviderTable(['Category', 'Contains'], elementLibraryGroups)}
        </div>
        <div>
          <h4>Content categories</h4>
          ${renderMigrationProviderTable(['Category', 'Available building blocks'], contentLibraryReference)}
        </div>
      </section>

      <section class="pvad-doc-guide-section pvad-doc-guide-section--single">
        <div>
          <p class="pvad-kicker">Safe insertion</p>
          <h4>What the Designer preserves</h4>
          <ul>
            <li>Every inserted page and element receives a fresh identifier; internal references are rewritten automatically.</li>
            <li>Only conflicting form field names are namespaced. Existing non-conflicting field names remain unchanged.</li>
            <li>Bindings, localization, RTL, styles, assets, and extension data are retained.</li>
            <li>The complete insertion is one undoable transaction and continues through normal template autosave.</li>
            <li>Page kits are fitted proportionally to the document page size and centered. A warning identifies scaling or empty margins.</li>
          </ul>
          <aside class="pvad-doc-callout pvad-doc-callout--warning">
            <strong>Before inserting asset-based content</strong>
            <p>Required images or other assets must be available to the active organization. Validation failures leave the document unchanged.</p>
          </aside>
        </div>
        <div>
          <h4>Content Library versus Template Gallery</h4>
          <dl class="pvad-doc-definition-list">
            <div><dt>Content Library</dt><dd>Adds a block to the current page or inserts pages after the active page. Existing document content remains in place.</dd></div>
            <div><dt>Template Gallery</dt><dd>Starts or replaces the current design with a complete template. Use it when the gallery template should become the document foundation.</dd></div>
          </dl>
          <h4>Troubleshooting</h4>
          <ul>
            <li><strong>No Favorites group:</strong> mark at least one currently supported element with the star.</li>
            <li><strong>Favorite is hidden:</strong> clear search or switch to a document mode that supports the element.</li>
            <li><strong>Content is incompatible:</strong> choose an entry that supports the active PDF or Word mode.</li>
            <li><strong>Insert failed:</strong> restore connectivity, verify required assets, and retry; no partial elements are retained.</li>
          </ul>
          <aside class="pvad-doc-callout">
            <strong>Screen size</strong>
            <p>The current visual Designer requires a desktop or tablet-sized viewport. Mobile phones display the protected Desktop required state.</p>
          </aside>
        </div>
      </section>
    </div>
  `;
}

function sharedAttributeRows(properties) {
  return properties.map(property => [escapeHtml(property.name), escapeHtml(property.allowedValues?.map(value => JSON.stringify(value)).join(' | ') ?? property.type),
    escapeHtml(property.description + (property.default === undefined ? '' : ' Default: ' + property.default + '.'))]);
}
function renderUsageNotes(notes) {
  return '<dl>' + notes.map(([name, text]) => '<dt><code>' + escapeHtml(name) + '</code></dt><dd>' + escapeHtml(text) + '</dd>').join('') + '</dl>';
}
function renderAttributeTable(rows) {
  return `
    <div class="pvad-doc-table-wrap">
      <table class="pvad-doc-attribute-table">
        <thead>
          <tr>
            <th>Attribute</th>
            <th>Type / values</th>
            <th>Usage</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(([name, type, usage]) => `
            <tr>
              <td><code>${name}</code></td>
              <td>${type}</td>
              <td>${usage}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderElementVisual(visual) {
  return `
    <aside class="pvad-doc-element-visual" aria-label="${visual.title}">
      <div class="pvad-doc-element-visual__toolbar">
        <span>Toolbar</span>
        <strong>${visual.toolbar}</strong>
      </div>
      <div class="pvad-doc-element-visual__canvas">
        <div class="pvad-doc-element-visual__page">
          <div class="pvad-doc-element-visual__selection">${visual.preview}</div>
        </div>
      </div>
      <div class="pvad-doc-element-visual__properties">
        <span>Properties panel</span>
        <ul>
          ${visual.properties.map((property) => `<li>${property}</li>`).join('')}
        </ul>
      </div>
    </aside>
  `;
}

function renderElementJsonPlayground(item) {
  return `
    <div class="pvad-element-json-playground" data-element-title="${escapeHtml(item.title)}">
      <textarea class="pvad-element-json-editor" spellcheck="false" aria-label="${item.title} design JSON">${escapeHtml(item.example)}</textarea>
      <div class="pvad-code-playground-actions">
        <button class="pvad-button pvad-button--primary pvad-element-json-run" type="button">Run</button>
        <span class="pvad-code-run-status">Parser preview</span>
      </div>
      <div class="pvad-element-json-preview" data-element-preview>
        ${renderElementVisual(item.visual)}
      </div>
    </div>
  `;
}

function renderElementReference(items) {
  return `
    <section class="pvad-card pvad-doc-element-reference" id="element-reference">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--ready">Ready</span>
        <h3>Element Reference</h3>
        <p>
          This is the practical designer reference: how to add elements, which attributes matter,
          and what the generated design JSON looks like.
        </p>
        <a class="pvad-doc-show-all-elements" href="#element-reference">Show all elements</a>
      </div>

      <div class="pvad-doc-element-basics">
        <article>
          <h4>How every element is used</h4>
          <ol>
            <li>Open the live designer.</li>
            <li>Choose the element group in the toolbar.</li>
            <li>Click the element type to place it on the active page.</li>
            <li>Drag, resize, and align it on the canvas.</li>
            <li>Edit content, style, binding, and type-specific properties in the properties panel.</li>
            <li>Preview, export JSON, or open the output in the PDF workflow.</li>
          </ol>
        </article>
        <article>
          <h4>Common attributes</h4>
          ${renderAttributeTable(commonElementAttributes)}
          ${renderUsageNotes(commonAttributeNotes)}
        </article>
        <article>
          <h4>Common style keys</h4>
          ${renderAttributeTable(commonStyleAttributes)}
          ${renderUsageNotes(styleAttributeNotes)}
        </article>
      </div>

      <div class="pvad-doc-element-list">
        ${items.map((item) => `
          <section class="pvad-doc-element-card" id="${slug(item.title)}-element">
            <div class="pvad-doc-element-card__header">
              <div>
                <span class="pvad-status ${statusClass(item.status)}">${item.status}</span>
                <h4>${item.title}</h4>
                <p><code>${item.type}</code> - ${item.description}</p>
              </div>
              <span class="pvad-status pvad-status--preview">${item.category}</span>
            </div>

            <div class="pvad-doc-element-card__body">
              <div class="pvad-doc-element-card__content">
                <h5>How to use</h5>
                <ol>
                  ${item.addSteps.map((step) => `<li>${step}</li>`).join('')}
                </ol>

                <h5>Use cases</h5>
                <ul>
                  ${item.usage.map((usage) => `<li>${usage}</li>`).join('')}
                </ul>

                <h5>Attributes</h5>
                ${renderAttributeTable(item.attributes)}
                <h5>Detailed usage notes</h5>
                ${renderUsageNotes(item.attributeNotes)}

                <h5>Design JSON example</h5>
                ${renderElementJsonPlayground(item)}
              </div>
            </div>
          </section>
        `).join('')}
      </div>
    </section>
  `;
}

function renderPageToc() {
  const tocGroups = [
    {
      title: 'Start',
      chapter: 'start',
      links: [
        ['Get started', '#get-started'],
        ['.NET SDK', '#get-started-sdk'],
        ['Docker on your servers', '#get-started-docker'],
        ['PVADE Cloud (planned)', '#get-started-cloud'],
        ['Overview', '#overview'],
        ['Quickstarts', '#quickstarts'],
      ],
    },
    {
      title: 'Editor',
      chapter: 'editor',
      links: [
        ['Editor path', '#editor-path'],
        ...editorSections.map((item) => [itemTitle(item), `#${slug(itemTitle(item))}-details`]),
        ['Element Reference', '#element-reference'],
      ],
    },
    {
      title: 'Code SDK',
      chapter: 'code',
      links: [
        ['Code path', '#code-path'],
        ...codeSdkGroups.map((group) => [group.title, `#${slug(group.title)}`]),
        ...exportSdkDocs.map((item) => [item.title, `#${slug(item.title)}`]),
      ],
    },
    {
      title: 'Migration',
      chapter: 'migration',
      links: [
        ['Migration overview', '#migration'],
        ['Common workflow', '#migration-workflow'],
        ...migrationGuides.map((item) => [item.title, `#${slug(item.title)}`]),
      ],
    },
    {
      title: 'PDF Trust files',
      chapter: 'test-files',
      links: [['How to use them', '#test-files'], ...pdfTrustCatalog.map((set) => [set.tab, `#${set.id}`])],
    },
    {
      title: 'Reference',
      chapter: 'reference',
      links: [
        ['Cookbook', '#cookbook'],
        ['Demo examples', '#demo-examples'],
        ['API reference', '#api-reference'],
        ['History', '#history'],
      ],
    },
  ];

  return `
    <strong>On this page</strong>
    ${tocGroups.map((group) => `
      <details class="pvad-doc-toc__group" data-chapter-toc="${group.chapter}" open>
        <summary>${group.title}</summary>
        <div>
          ${group.links.map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}
        </div>
      </details>
    `).join('')}
  `;
}

// Chapter view (decision K1, checklists/Docs-Demo-Redesign.md): every section stays on this one page with its
// existing id; only the chapter that contains the requested target is shown. `href` is the chapter's first target.
const docChapters = [
  { id: 'start', label: 'Start', href: '#start' },
  { id: 'editor', label: 'Editor guide', href: '#editor-path' },
  { id: 'elements', label: 'Element reference', href: '#element-reference' },
  { id: 'code', label: 'Code & SDKs', href: '#code-path' },
  { id: 'migration', label: 'Migration', href: '#migration' },
  { id: 'reference', label: 'API & reference', href: '#api-reference' },
  { id: 'test-files', label: 'PDF Trust files', href: '#test-files' },
  { id: 'releases', label: 'Release notes', href: '#release-notes' },
];

function renderDocSearch(variant) {
  return `
    <div class="dd-search dd-search--${variant}" data-doc-search>
      ${icon('search', variant === 'hero' ? 20 : 16)}
      <input type="search" role="combobox" aria-expanded="false" aria-controls="dd-results-${variant}" aria-autocomplete="list"
        aria-label="Search the documentation" placeholder="${variant === 'hero' ? 'Search elements, guides, APIs …' : 'Search the docs'}" autocomplete="off" spellcheck="false">
      <kbd aria-hidden="true">/</kbd>
      <ul class="dd-results" id="dd-results-${variant}" role="listbox" aria-label="Search results" hidden></ul>
    </div>`;
}

function renderDocsBar() {
  return `
    <div class="dd-bar">
      <div class="dd-bar__inner">
        <a class="dd-bar__label" href="#start">${icon('book', 18)} Documentation</a>
        <nav class="dd-tabs" aria-label="Documentation chapters">
          ${docChapters.map((chapter) => `<a href="${chapter.href}" data-chapter-tab="${chapter.id}">${chapter.label}</a>`).join('')}
        </nav>
        ${renderDocSearch('bar')}
      </div>
    </div>`;
}

function renderMigrationProviderTable(headers, rows) {
  return `
    <div class="pvad-doc-table-wrap">
      <table class="pvad-doc-attribute-table">
        <thead>
          <tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderMigrationDetails() {
  return `
    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="pdf-code-migration">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--preview">Preview</span>
        <h3>PDF Code Migration</h3>
        <p>Convert third-party C# PDF SDK generation code into PVAD-compatible PDF generator code, then review diagnostics for unsupported provider-specific features.</p>
      </div>
      <div class="pvad-doc-detail__grid">
        <article><h4>When to use</h4><ul><li>You have existing C# PDF generation code.</li><li>You want generated PVADE code as a starting point.</li><li>The source mostly creates pages, draws text, lines, rectangles, images, and saves output.</li></ul></article>
        <article><h4>Typical output</h4><ul><li>PVAD-compatible PDF code.</li><li>Previewable PDF output where deterministic.</li><li>Diagnostics for manual follow-up patterns.</li></ul></article>
        <article><h4>Manual follow-ups</h4><ul><li>Existing-PDF editing.</li><li>Digital signatures and advanced forms.</li><li>HTML/Razor/URL rendering and provider runtime services.</li></ul></article>
      </div>
      ${renderMigrationProviderTable(['Provider', 'Status', 'Mapped patterns', 'Manual / diagnostic areas'], pdfCodeMigrationProviders)}
    </section>

    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="nutrient-viewer-migration">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--preview">Beta</span>
        <h3>Nutrient Viewer to Designer Migration</h3>
        <p>Convert Nutrient Web SDK and legacy PSPDFKit Viewer workflows without executing them. PVADE imports the original PDF, maps supported annotations and form values, and returns one editable design with backend preview and Open in Designer.</p>
      </div>
      <div class="pvad-doc-detail__grid">
        <article><h4>Prerequisites</h4><ul><li>An authenticated PVADE Designer session.</li><li>An active organization and Nutrient Designer migration permission.</li><li>The original PDF plus JavaScript, TypeScript, or Instant JSON.</li></ul></article>
        <article><h4>Workflow</h4><ol><li>Open PDF &gt; Designer Migration.</li><li>Select Nutrient Viewer.</li><li>Attach the original PDF and choose the Nutrient input type.</li><li>Convert and inspect the editable design, preview, fidelity, and diagnostics.</li><li>Click Open in Designer or download the design JSON.</li></ol></article>
        <article><h4>Security boundary</h4><ul><li>Uploaded source is parsed, never executed.</li><li>License keys, JWTs, server authentication, unsafe paths, and remote customer URLs are removed.</li><li>Signature material and active annotation actions are never migrated.</li></ul></article>
      </div>
      <h4>Nutrient .NET and GdPicture code</h4>
      ${renderMigrationProviderTable(['Nutrient input', 'PVADE output', 'Behavior'], nutrientCodeMappings)}
      <div class="pvad-callout pvad-callout--info"><strong>Existing PDF page editing.</strong> <code>PdfEditableDocument</code> preserves file and stream loading, stream ownership, status comparisons, conditions, page move/delete, blank insertion, cross-document cloning, merging, CropBox read/set/reset with symmetric point/millimeter/centimeter/inch conversion, explicit one-based page-range extraction, AES-256 output, and saving. <code>PdfPageComposer</code> remaps the complete reachable page object graph into collision-free target IDs instead of rebuilding the PDF through Designer elements. Exact CropBox mappings report <code>CANMIGNUTNET070</code>; exact page-range extraction mappings report <code>CANMIGNUTNET071</code>.</div>
      <div class="pvad-callout pvad-callout--warning"><strong>Fail-closed boundaries.</strong> PVADE refuses to delete the last page or a referenced page. CropBox operations are limited to non-encrypted input. Page-range extraction remaps references within the selected set but rejects references to outside pages, malformed or duplicate ranges, and encrypted sources. <code>ClonePages</code> retains existing destination pages and appends the selection in range order. Bookmark/barcode/repeating-content split modes remain review cases. Nutrient merge options for including or excluding attachments produce <code>CANMIGNUTNET069</code> until catalog-level attachment migration is equivalent. Full rewrites invalidate existing signatures unless explicitly allowed.</div>
      <div class="pvad-callout pvad-callout--warning"><strong>Trust handoff.</strong> Official Nutrient signature and redaction calls are converted into bounded review evidence with source locations, affected operations, and safe next actions. The migrator does not execute signing, certificate validation, redaction preflight, or irreversible redaction. PFX paths, passwords, private keys, certificate material, and removed text are never copied into generated Trust review artifacts or evidence.</div>
      <h4>Viewer configuration</h4>
      ${renderMigrationProviderTable(['Nutrient input', 'PVADE output', 'Behavior'], nutrientViewerConfigurationMappings)}
      <h4>Instant JSON annotations</h4>
      ${renderMigrationProviderTable(['Input', 'Outcome', 'Notes'], nutrientAnnotationMappings)}
      <h4>Instant JSON forms</h4>
      ${renderMigrationProviderTable(['Field', 'Outcome', 'Notes'], nutrientFormMappings)}
      <h4>API</h4>
      <pre class="pvad-code"><code>POST /api/pvad/v1/migrations/pdf/designer/nutrient-viewer/convert
Content-Type: multipart/form-data

pdf=@source.pdf
inputType=instantJson
source={ "format": "https://pspdfkit.com/instant-json/v1", "annotations": [] }</code></pre>
      <p>For TypeScript, PVADE Designer compiles the source with the TypeScript Compiler API and submits both the original source and non-executed JavaScript compiler output. API clients must provide <code>transpiledSource</code> themselves; the migration API never executes either representation.</p>
      <h4>Comprehensive synthetic example</h4>
      <p>Use <strong>Load example</strong> in Designer or request <code>GET /api/pvad/v1/migrations/pdf/designer/nutrient-viewer/examples</code>. The examples contain TypeScript Viewer bootstrap and Instant JSON annotations and forms. The original PDF remains mandatory because it provides the editable page content and authoritative page geometry.</p>
      <ol>
        <li>Load the example and convert the TypeScript source. Confirm the document source, initial page, fit mode, toolbar request, event warning, and deterministic checksums.</li>
        <li>Switch to Instant JSON, attach the original PDF, paste the supplied payload, then confirm note, highlight, rectangle, and form conversion.</li>
        <li>Confirm that signature material and the unsupported attachment are absent, and that visual redaction is explicitly marked as non-destructive.</li>
        <li>Submit the GdPicture sample through PDF Code Migration. Confirm automatic page, content, web-link, basic form, and sticky-note mappings plus review markers for appearance gaps, OCR, signatures, and irreversible redaction.</li>
      </ol>
      <div class="pvad-callout pvad-callout--warning"><strong>Synthetic data only.</strong> The example contains no Nutrient binaries, valid license keys, customer URLs, certificates, or customer documents.</div>
      <p>The response contains one <code>design</code> artifact with editable imported PDF content and supported Nutrient overlays. Viewer settings, unmatched form values, and normalized sidecars remain in versioned design metadata; unsupported content is reported through stable diagnostics. The lower-level <code>pdf/viewer/nutrient-viewer</code> package API remains a compatibility and SDK contract, not the primary Designer workflow.</p>
      <h4>Migration output identities</h4>
      <p>Current migration APIs identify PDF code as <code>pvad-csharp</code>, Spreadsheet code as <code>pvad-spreadsheet-csharp</code>, and Viewer packages as <code>pvad-viewer-package</code>. Code downloads remain <code>.cs</code> with media type <code>text/x-csharp</code>. Viewer packages use <code>application/vnd.pvad.viewer+json</code>, extension <code>.pvadviewer.json</code>, and <code>kind: pvad.pdf-viewer-package</code>.</p>
      <p>The previous branded API prefix retains its legacy primary identities for one major release; canonical identity metadata is provided on both routes. Select artifacts by their complete identity tuple and document domain, not array position. A Viewer package contains configuration or overlays, not the source PDF, and is not a design JSON file: use the PDF Designer migration above to obtain an editable design. No standalone package upload is available in the current Designer.</p>
      <h4>Troubleshooting</h4>
      ${renderMigrationProviderTable(['Diagnostic family', 'Meaning'], nutrientDiagnosticRows)}
      <div class="pvad-doc-related-links">
        <a href="#nutrient-viewer-migration">Nutrient migration guide</a>
        <a href="#provider-taxonomy">Provider taxonomy</a>
        <a href="#migration-diagnostics">Migration diagnostics</a>
      </div>
    </section>

    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="report-designer-migration">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--ready">Ready</span>
        <h3>Report Designer Migration</h3>
        <p>Convert report designer formats into editable PVADE design JSON so the result can be opened in PVADE Designer and refined visually.</p>
      </div>
      <div class="pvad-doc-detail__grid">
        <article><h4>When to use</h4><ul><li>You have visual report definitions, not hand-written PDF code.</li><li>You need editable PVADE Designer output.</li><li>You want banded report layout flattened into page elements.</li></ul></article>
        <article><h4>Common mapping</h4><ul><li>Report bands become absolute page positions.</li><li>Labels/textboxes become Text elements.</li><li>Lines, rectangles, tables, charts, barcodes, and images map to closest PVADE elements.</li></ul></article>
        <article><h4>Validation workflow</h4><ul><li>Run report-to-design migration.</li><li>Inspect diagnostics and mapping notes.</li><li>Open in Designer and compare layout fidelity.</li></ul></article>
      </div>
      <div class="pvad-callout"><strong>Designer location.</strong> Report conversion remains the technical <code>report/designer</code> API domain, but the user-facing workflow is part of PDF Migration at <code>/pdf/migrations/designer</code>.</div>
      ${renderMigrationProviderTable(['Provider', 'Input', 'Mapped surface', 'Namespace'], reportDesignerProviders)}
    </section>

    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="spreadsheet-code-migration">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--preview">Preview</span>
        <h3>Spreadsheet Code Migration</h3>
        <p>Convert C# spreadsheet library authoring code into PVADE spreadsheet API code and preview workbook-like output through the spreadsheet migration flow.</p>
      </div>
      <div class="pvad-doc-detail__grid">
        <article><h4>When to use</h4><ul><li>You have existing workbook generation code.</li><li>You need PVADE spreadsheet API output.</li><li>You want provider-specific object models normalized into one workbook model.</li></ul></article>
        <article><h4>Mapped patterns</h4><ul><li>Workbook and worksheet creation.</li><li>Cell values, formulas, ranges, and basic styles.</li><li>Save/export calls where deterministic.</li></ul></article>
        <article><h4>Datasource boundary</h4><ul><li>Code migration is not datasource/file import.</li><li>Spreadsheet datasource namespace is reserved.</li><li>File import stays in spreadsheet/importer workflows.</li></ul></article>
      </div>
      ${renderMigrationProviderTable(['Provider', 'Status', 'Namespace', 'Mapped surface'], spreadsheetCodeMigrationProviders)}
    </section>

    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="provider-taxonomy">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--ready">Ready</span>
        <h3>Provider Taxonomy</h3>
        <p>Migration namespaces identify domain, migration kind, and provider so code migration and designer migration are not confused.</p>
      </div>
      ${renderMigrationProviderTable(['Area', 'Namespace pattern', 'Meaning'], taxonomyRows)}
      <pre class="pvad-code"><code>PVAD.Migration.&lt;Domain&gt;.&lt;Kind&gt;.&lt;Provider&gt;

PVAD.Migration.Pdf.Code.Aspose
PVAD.Migration.Pdf.Viewer.Nutrient
PVAD.Migration.Report.Designer.Rdl
PVAD.Migration.Spreadsheet.Code.Syncfusion</code></pre>
      <h4>Canonical API</h4>
      ${renderMigrationProviderTable(['Operation', 'Route', 'Purpose'], migrationApiRows)}
      <p>The route itself separates PDF, Spreadsheet, and Report. Provider aliases are accepted only at input boundaries; responses always return the canonical provider key.</p>
      <div class="pvad-callout pvad-callout--warning"><strong>Compatibility routes.</strong> <code>/api/migration/frameworks</code>, <code>/api/migration/convert</code>, <code>/api/migration/preview</code>, <code>/api/migration/report-to-design</code>, and the former Nutrient Viewer convert route remain adapters for one major release. New integrations should use the v1 routes above.</div>
    </section>

    <section class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="migration-diagnostics">
      <div class="pvad-doc-detail__header">
        <span class="pvad-status pvad-status--ready">Ready</span>
        <h3>Migration Diagnostics</h3>
        <p>Diagnostics explain what was converted, what needs review, and which provider features must be migrated manually.</p>
      </div>
      ${renderMigrationProviderTable(['Signal', 'Meaning'], diagnosticRows)}
      <div class="pvad-doc-related-links">
        <a href="../../docs/guides/PVAD.Unified-Migration-Provider-Coverage.md">Provider coverage report</a>
        <a href="#migration-workflow">Migration workflow</a>
        <a href="#migration-workflow">Unified migration guide</a>
        <a href="#report-designer-migration">Designer migration guide</a>
        <a href="#spreadsheet-code-migration">Spreadsheet migration guide</a>
      </div>
    </section>
  `;
}

function slug(value) {
  if (value === 'Nutrient Viewer to Designer Migration') return 'nutrient-viewer-migration';
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Get started (decisions G1–G5, checklists/Get-Started-Page.md). Every command and fact is taken from
// docs/examples/first-pdf, deploy/api/README.md and deploy/api/docker-compose.api.yml; PVADE Cloud is planned.
// Fresh-checkout Docker readiness is tracked in checklists/Get-Started-Page.md.
const getStartedCommands = {
  sdk: 'dotnet run --project docs/examples/first-pdf/FirstPdf.csproj -- native-license.json offer.pdf',
  publicKey: 'export PVAD_LICENSE_PUBLIC_KEY_FILE=/absolute/path/to/license-public.pem',
};
// A second Compose file mounts the native license read-only and points NativeLicensing__LicensePath at its path in the container.
const getStartedNativeLicenseCompose = `services:
  pvad-webapi:
    environment:
      NativeLicensing__LicensePath: /run/secrets/pvad_native_license
    secrets:
      - pvad_native_license
secrets:
  pvad_native_license:
    file: /absolute/path/to/native-license.json`;

function renderCommand(command) {
  return `<div class="gs-command"><code>${escapeHtml(command)}</code><button type="button" class="dd-copy gs-command__copy" data-copy-text="${escapeHtml(command)}">${icon('copy', 14)} <span>Copy</span></button></div>`;
}

function renderCopyBlock(label, text) {
  return `<div class="gs-copy-block"><pre class="gs-code" tabindex="0" aria-label="${escapeHtml(label)}"><code>${escapeHtml(text)}</code></pre><button type="button" class="dd-copy gs-command__copy" data-copy-text="${escapeHtml(text)}">${icon('copy', 14)} <span>Copy</span></button></div>`;
}

function renderGetStartedFlow(kind) {
  // Shapes, not colour alone: dashed frame = where it runs, filled box = PVADE, folded corner = output file.
  const flows = {
    sdk: {
      caption: 'The SDK runs inside your application. Nothing leaves your process.',
      steps: '<div class="gs-flow__frame"><span>Your .NET app · one process</span><b class="gs-flow__system">PVADE SDK</b></div><span class="gs-flow__arrow">↓</span><b class="gs-flow__file">offer.pdf</b>',
    },
    docker: {
      caption: 'In a self-hosted setup, your app calls the API over HTTP. The API and PostgreSQL run on your servers.',
      steps: '<b class="gs-flow__box">Your app</b><span class="gs-flow__arrow">↓ HTTP</span><div class="gs-flow__frame"><span>Your infrastructure</span><b class="gs-flow__system">PVADE Web API</b><small>↕ PostgreSQL</small></div>',
    },
    cloud: {
      caption: 'Planned: PVADE runs the API for you. Not available yet.',
      steps: '<b class="gs-flow__box">Your app</b><span class="gs-flow__arrow">↓</span><div class="gs-flow__frame gs-flow__frame--planned"><span>Run by PVADE · planned</span><b class="gs-flow__box">Hosted API</b></div><span class="gs-flow__arrow">↓</span><b class="gs-flow__file gs-flow__file--planned">Result</b>',
    },
  };
  const flow = flows[kind];
  return `<figure class="gs-flow${kind === 'cloud' ? ' gs-flow--planned' : ''}"><div class="gs-flow__steps" aria-hidden="true">${flow.steps}</div><figcaption>${flow.caption}</figcaption></figure>`;
}

function renderGetStarted() {
  const step = (number, title, body) => `<li class="gs-step"><span class="gs-step__number" aria-hidden="true">${number}</span><div><h4>${title}</h4>${body}</div></li>`;
  return `
          <section class="pvad-doc-section gs" id="get-started" data-chapter="start" aria-labelledby="get-started-title">
            <p class="pvad-kicker">Get started</p>
            <h2 class="pvad-heading" id="get-started-title">Get started with PVADE</h2>
            <p class="gs__lead">Use the .NET SDK to create a synthetic offer PDF, or review the requirements for running the API on your own servers with Docker.</p>
            <div class="gs-license" role="note">${icon('lock', 20)}<p><strong>Both the SDK and the API need a native license with the PDF product to create PDFs.</strong> Licenses are managed in your PVADE account. The API also needs the public key that verifies server licenses.</p></div>
            <div class="gs-paths">
              <article class="gs-path">
                <h3><span class="gs-path__icon" aria-hidden="true">.NET</span>.NET SDK</h3>
                ${renderGetStartedFlow('sdk')}
                <dl>
                  <dt>For</dt><dd>.NET 10 developers</dd>
                  <dt>Runs</dt><dd>In your app, on your machine or server</dd>
                  <dt>Result</dt><dd>PDF bytes in your code</dd>
                  <dt>Package</dt><dd><span class="gs-badge gs-badge--open">Not yet on NuGet</span> Use the repository example.</dd>
                </dl>
                <a class="pvad-button pvad-button--primary" href="#get-started-sdk">Create the first PDF</a>
              </article>
              <article class="gs-path">
                <h3><span class="gs-path__icon" aria-hidden="true">${icon('server', 20)}</span>Docker on your servers</h3>
                ${renderGetStartedFlow('docker')}
                <dl>
                  <dt>For</dt><dd>Any language, your own operations team</dd>
                  <dt>Runs</dt><dd>In Docker on your servers</dd>
                  <dt>Fresh checkout</dt><dd><span class="gs-badge gs-badge--open">Startup not yet verified</span></dd>
                  <dt>Image</dt><dd>Built locally from the repository</dd>
                </dl>
                <a class="pvad-button pvad-button--secondary" href="#get-started-docker">See Docker requirements</a>
              </article>
              <article class="gs-path gs-path--planned">
                <h3><span class="gs-path__icon" aria-hidden="true">${icon('cloud', 20)}</span>PVADE Cloud <span class="gs-badge gs-badge--planned">Planned</span></h3>
                ${renderGetStartedFlow('cloud')}
                <dl>
                  <dt>For</dt><dd>Teams that do not want to run servers</dd>
                  <dt>Runs</dt><dd>At PVADE. Provider and region not chosen</dd>
                  <dt>Today</dt><dd>No endpoint, no sign-up</dd>
                </dl>
                <a class="gs-path__more" href="#get-started-cloud">What is planned</a>
              </article>
            </div>
            <div class="gs-compare" tabindex="0" role="region" aria-label="Comparison of the three paths">
              <table>
                <caption>Three ways to run PVADE</caption>
                <thead><tr><td></td><th scope="col">.NET SDK</th><th scope="col">Docker API</th><th scope="col">PVADE Cloud · planned</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Who runs it</th><td>Your application</td><td>Your operations team</td><td>PVADE</td></tr>
                  <tr><th scope="row">Where data is processed</th><td>In your process</td><td>On your servers</td><td>Region not chosen yet</td></tr>
                  <tr><th scope="row">You need</th><td>.NET 10 SDK, native license</td><td>Docker, PostgreSQL volume, license public key, native license</td><td>Nothing yet</td></tr>
                  <tr><th scope="row">This guide covers</th><td>Creating offer.pdf</td><td>License and deployment requirements</td><td>Planned hosting model</td></tr>
                </tbody>
              </table>
            </div>

            <section class="gs-detail" id="get-started-sdk" aria-labelledby="get-started-sdk-title">
              <p class="pvad-kicker">Path 1 · .NET SDK</p>
              <h3 id="get-started-sdk-title">From a checkout to offer.pdf</h3>
              <p>The package is not published on NuGet yet, so this path uses the example in the repository. When a package is released, it replaces the project reference.</p>
              <p>The planned creation packages are <code>PVAD.Pdf</code>, <code>PVAD.Word</code>, <code>PVAD.Spreadsheet</code> and <code>PVAD.Generator</code> (all three). See the <a href="docs/examples/creation-sdk/README.md">creation SDK package guide and four C# examples</a> for the approved-feed setup, native licensing and runtime requirements.</p>
              <ol class="gs-steps">
                ${step(1, 'Prepare', '<p>.NET 10 SDK, a repository checkout and your native license file, here <code>native-license.json</code>.</p>')}
                ${step(2, 'Read the code', `<p><code>docs/examples/first-pdf/FirstPdfExample.cs</code></p><pre class="gs-code" tabindex="0" aria-label="FirstPdfExample.cs"><code>var document = Pdf.CreateDocument();
document.Info.Title = "Synthetic offer";
var page = document.AddPage();
page.DrawText("Offer DEMO-001", x: 40, y: 800, fontSize: 18);
page.DrawText("Synthetic customer - Total EUR 125.00", x: 40, y: 760, fontSize: 12);
var bytes = document.ToBytes();</code></pre>`)}
                ${step(3, 'Run it from the repository root', `${renderCommand(getStartedCommands.sdk)}<p>Expected output: <samp>Created a synthetic PDF. Inspect the result before using it as a template.</samp> An existing <code>offer.pdf</code> is never overwritten.</p>`)}
              </ol>
              <div class="gs-result">
                <div class="gs-result__page" aria-hidden="true"><strong>Offer DEMO-001</strong><span>Synthetic customer – Total EUR 125.00</span></div>
                <p><strong>Result: offer.pdf</strong>, one A4 page. This is the output export. To keep editing a document, save it as an editable project file: <code>.pvadp</code> for PDF, <code>.pvads</code> for spreadsheets. <a href="docs/native-designer-project-formats.md">Project files</a> · <a href="docs/examples/first-pdf/README.md">Complete example with checks</a></p>
              </div>
            </section>

            <section class="gs-detail" id="get-started-docker" aria-labelledby="get-started-docker-title">
              <p class="pvad-kicker">Path 2 · Docker on your servers</p>
              <h3 id="get-started-docker-title">Docker requirements</h3>
              <div class="gs-operate" role="note"><strong>Docker startup from a fresh checkout is not yet verified.</strong> With the default Compose configuration and an empty database, the API does not reach <code>/health/ready</code>. The requirements below describe the current configuration.</div>
              <p>The image is built locally from the repository; there is no public registry image. You need Docker with Compose, Node.js, a repository checkout and two license files.</p>
              <ol class="gs-steps">
                ${step(1, 'Set the license public key', `<p>The API verifies server licenses with a public key file (PEM). Compose reads its path from <code>PVAD_LICENSE_PUBLIC_KEY_FILE</code> and stops with <samp>required variable PVAD_LICENSE_PUBLIC_KEY_FILE is missing a value</samp> if it is not set. Replace the placeholder with the path of your file.</p>${renderCommand(getStartedCommands.publicKey)}<p>Only the public key is mounted, read-only. No private key belongs on this server.</p>`)}
                ${step(2, 'Configure the native license', `<p>PDF work needs your signed native license with the <code>pdf</code> product. Use a second Compose file, here <code>native-license.compose.yml</code>, to mount the license read-only and set <code>NativeLicensing__LicensePath</code> to the license's path <strong>inside the container</strong>.</p>${renderCopyBlock('native-license.compose.yml', getStartedNativeLicenseCompose)}<p>Use the license issued for your organization. The image verifies it against its embedded manufacturer keys. An invalid configured license blocks startup. See the <a href="docs/guides/PVAD.Native-Library-Activation.md">native license activation guide</a>.</p>`)}
              </ol>
              <div class="gs-operate"><strong>You operate it.</strong> Put HTTPS in front of port 5087, install updates, back up the database and the data volume, and keep license files read-only. Renewing the native license requires a restart. The MCP profile and upgrades of existing installations are described in <code>deploy/api/README.md</code> in the repository.</div>
            </section>

            <section class="gs-detail" id="get-started-cloud" aria-labelledby="get-started-cloud-title">
              <p class="pvad-kicker gs-kicker--planned">Path 3 · PVADE Cloud · Planned</p>
              <h3 id="get-started-cloud-title">What changes with PVADE Cloud</h3>
              <p>PVADE would run the API, updates and backups for you; your app would call it like the Docker API. Provider, region and release date are not decided, so there is no endpoint and no sign-up yet. Running the Docker API on a cloud server you rent is path 2, not PVADE Cloud.</p>
            </section>
          </section>`;
}

// PDF Trust files chapter (decisions T1–T5, checklists/PDF-Trust-Downloads-Redesign.md). Data: src/pdfTrustCatalog.json,
// generated with the static fallback pages by pdfTrustPages.js (npm run pdf-trust:pages).
function renderTestFileResult(result) {
  const value = result.kind === 'code'
    ? `<code class="dd-file__code dd-tone--${result.tone}">${escapeHtml(result.label)}</code>`
    : `<span class="dd-badge dd-tone--${result.tone}">${escapeHtml(result.label)}</span>`;
  return `${value}${result.detail ? `<small>${escapeHtml(result.detail)}</small>` : ''}`;
}

function renderTestFileRow(row, set) {
  const password = row.password ? `
      <span class="dd-file__password">Password <code>${escapeHtml(row.password)}</code>
        <button type="button" class="dd-copy" data-copy-text="${escapeHtml(row.password)}">${icon('copy', 14)} <span>Copy</span></button>
      </span>` : '';
  const chips = set.rows.some((item) => item.reports.length > 1);
  const reports = chips
    ? `<span class="dd-file__chips" role="group" aria-label="DSS reports for ${escapeHtml(row.title)}">${row.reports.map((report) => `<a href="${report.href}">${report.label}</a>`).join('')}</span>`
    : row.reports.map((report) => `<a class="dd-file__link" href="${report.href}">${report.label}${report.size ? ` <small>${report.size}</small>` : ''}</a>`).join('');
  const check = row.check
    ? `<span class="dd-file__check"><span class="dd-badge dd-tone--${row.check.tone}">${escapeHtml(row.check.label)}</span><a href="${row.check.href}">Validation evidence</a></span>` : '';
  return `
    <li class="dd-file">
      <div class="dd-file__main"><strong>${escapeHtml(row.title)}</strong><span>${escapeHtml(row.text)}</span>${password}</div>
      <div class="dd-file__result"><span class="dd-file__label">${escapeHtml(set.resultLabel)}</span>${renderTestFileResult(row.result)}</div>
      <div class="dd-file__links">
        <a class="dd-file__link dd-file__link--pdf" href="${row.pdf.href}" download>${icon('download', 16)} ${escapeHtml(row.pdf.label)} <small>PDF, ${row.pdf.size}</small></a>
        ${reports}${check}
      </div>
    </li>`;
}

function renderTestFilesChapter() {
  return `
          <section class="pvad-doc-section dd-files" id="test-files" data-chapter="test-files">
            <p class="pvad-kicker">Test PDFs</p>
            <h2 class="pvad-heading">PDF Trust files</h2>
            <p>Synthetic PDFs with the result PVADE is expected to produce for each. Use them to test your integration and compare results; none of them contains customer documents or production keys.</p>
            <div class="dd-files__guide">
              <div class="pvad-card">
                <h3>How to use them</h3>
                <ol>
                  <li>Download a PDF and its expected report.</li>
                  <li>Check the PDF with your PVADE integration.</li>
                  <li>Compare the result with the expected report.</li>
                  <li>Verify downloads with the SHA-256 values in the manifest.</li>
                </ol>
              </div>
              <div class="pvad-card">
                <h3>What the results mean</h3>
                <dl>
                  <div><dt>Invalid</dt><dd>A check failed, for example a broken structure or signature.</dd></div>
                  <div><dt>Indeterminate</dt><dd>Not enough evidence for a final answer, for example without a trusted certificate.</dd></div>
                  <div><dt>Passed</dt><dd>The independent validator accepted the file.</dd></div>
                </dl>
              </div>
              <div class="pvad-card" id="test-files-templates">
                <h3>Want to make your own?</h3>
                <p>These files are finished. To create a PDF/A-2b or PDF/UA-1 document yourself, start from an editable template in the Designer. It opens with the export profile set; check the exported PDF in the PDF Viewer.</p>
                <a class="dd-files__more" href="${siteLinks.designer}pdf/template?view=catalog&amp;profile=PdfA2B,PdfUa1">Open editable templates</a>
              </div>
            </div>
            ${pdfTrustCatalog.map((set) => `
            <section class="dd-files__set" id="${set.id}" aria-labelledby="${set.id}-title">
              <h3 id="${set.id}-title">${escapeHtml(set.tab)} <span class="dd-count">${set.rows.length}</span></h3>
              <p>${escapeHtml(set.intro)}</p>
              <div class="dd-files__bar">
                <p>${icon('shield', 16)}<span>${escapeHtml(set.notice)}</span></p>
                <a class="pvad-button pvad-button--primary" href="${set.manifest.href}" download>${icon('download', 16)} Manifest with checksums · JSON, ${set.manifest.size}</a>
              </div>
              <ul class="dd-files__rows">${set.rows.map((row) => renderTestFileRow(row, set)).join('')}</ul>
              ${set.trust.length ? `
              <div class="dd-files__trust" role="note" aria-label="Test certificates for ${escapeHtml(set.tab)}">
                <strong>${icon('alert', 16)} Test certificates only</strong>
                <p>Use them in a test trust store to reproduce the results. Never add them to a production trust store.</p>
                <ul>${set.trust.map((file) => `<li><a href="${file.href}" download>${escapeHtml(file.label)}</a> <small>${escapeHtml(file.kind)}, ${file.size}</small></li>`).join('')}</ul>
              </div>` : ''}
              ${set.validator ? `<p class="dd-files__meta">${escapeHtml(set.validator)}</p>` : ''}
            </section>`).join('')}
          </section>`;
}

function initTestFileCopyButtons() {
  document.querySelectorAll('[data-copy-text]').forEach((button) => {
    button.addEventListener('click', async () => {
      const label = button.querySelector('span');
      try {
        await navigator.clipboard.writeText(button.dataset.copyText);
        label.textContent = 'Copied';
      } catch {
        label.textContent = 'Select and copy';
      }
      setTimeout(() => { label.textContent = 'Copy'; }, 2000);
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function descriptionFor(item) {
  const descriptions = {
    Designer: 'Build and inspect document templates with visual workflows.',
    Templates: 'Understand template structure, variables, repeats, and validation.',
    Elements: 'Use text, tables, charts, images, forms, shapes, and layout primitives.',
    'PDF Viewer': 'Review PDFs, forms, annotations, and viewer-side workflows.',
    Spreadsheet: 'Import, map, edit, and export workbook-driven data flows.',
    Importer: 'Normalize incoming PDF, Office, image, and document files.',
    Export: 'Generate final outputs and code-oriented artifacts.',
    'PVAD.Generator': 'Generate PDFs and document output from .NET code.',
    'PVAD.Migration': 'Convert provider-specific code and designer formats into PVAD.',
    'PVAD.Importer': 'Integrate file importers into automation flows.',
    'PVAD.Infrastructure': 'Understand rendering, conversion, and persistence boundaries.',
    'PVAD.WebApi': 'Use HTTP endpoints for migration, import, and export flows.',
    'API Reference': 'Open generated API docs and OpenAPI reference material.',
  };

  return descriptions[item] || 'Documentation entry planned for this product area.';
}

document.querySelector('#app').innerHTML = `
  <div class="pvad-site pvad-site--documentation">
    <a class="co-skip-link" href="#co-main">Skip to content</a>
    ${renderSiteHeader({ active: 'documentation' })}
    ${renderDocsBar()}

    <main class="pvad-site-main" id="co-main" tabindex="-1">
      <div class="pvad-docs-layout">
        <aside class="pvad-docs-sidebar">
          <details class="dd-side" open>
            <summary>In this chapter ${icon('chevron', 16)}</summary>
            <nav class="pvad-card pvad-doc-nav" aria-label="Documentation sections">
              <div class="dd-nav-group" data-chapter-nav="editor">
                <strong>Editor</strong>
                ${renderDetailNavList(editorSections)}
              </div>
              <div class="dd-nav-group" data-chapter-nav="elements">
                ${renderElementNav(elementReferenceDocs)}
              </div>
              <div class="dd-nav-group" data-chapter-nav="code">
                <strong>Code SDK</strong>
                <a class="pvad-doc-nav__featured" href="#code-designer-workspace">Code Designer Workspace</a>
                ${renderCodeSdkNav(codeSdkGroups, exportSdkDocs)}
              </div>
              <div class="dd-nav-group" data-chapter-nav="migration">
                <strong>Migration</strong>
                ${renderNavList(migrationGuides)}
              </div>
              <div class="dd-nav-group" data-chapter-nav="test-files">
                <strong>PDF Trust files</strong>
                ${pdfTrustCatalog.map((set) => `<a href="#${set.id}">${escapeHtml(set.tab)} <span class="dd-count">${set.rows.length}</span></a>`).join('')}
              </div>
              <div class="dd-nav-group" data-chapter-nav="releases">
                <strong>Product updates</strong>
                ${renderReleaseNav()}
              </div>
            </nav>
          </details>
        </aside>

        <article class="pvad-docs-content">
          <header class="dd-start" id="start" data-chapter="start">
            <p class="pvad-kicker">PVADE Documentation</p>
            <h1 class="pvad-heading">Build with PVADE from the editor, from code, or from a migration path.</h1>
            <p class="pvad-lede">
              Use this documentation as the technical map for PVADE:
              visual authoring, .NET integration, provider migration, demos, and generated references.
            </p>
            ${renderDocSearch('hero')}
          </header>

          ${renderGetStarted()}

          <section class="pvad-doc-hero-grid" aria-label="Documentation entry points" data-chapter="start">
            ${renderEntryPoints(docEntryPoints)}
          </section>

          <section class="pvad-doc-section" id="overview" data-chapter="start">
            <p class="pvad-kicker">Overview</p>
            <h2 class="pvad-heading">Four ways into the platform</h2>
            <div class="pvad-feature-grid">
              <article class="pvad-card"><h3>Product map</h3><p>Understand how Generator, Migration, Importer, Designer, PDF Viewer, and Spreadsheet connect.</p></article>
              <article class="pvad-card"><h3>Local setup</h3><p>Run the backend, designer, documentation site, and demo gallery on separate local ports.</p></article>
              <article class="pvad-card"><h3>Core concepts</h3><p>Learn design JSON, pages, elements, bindings, migration diagnostics, and provider taxonomy.</p></article>
              <article class="pvad-card"><h3>Examples first</h3><p>Use demo input, output, and source links to validate workflows before deeper integration.</p></article>
            </div>
          </section>

          <section class="pvad-doc-section" id="quickstarts" data-chapter="start">
            <p class="pvad-kicker">Quickstarts</p>
            <h2 class="pvad-heading">Start with the path closest to your task</h2>
            <div class="pvad-doc-quickstart-grid">
              ${renderQuickstarts(quickstarts)}
            </div>
          </section>

          <aside class="dd-release-teaser" data-chapter="start" aria-label="Release notes">
            <div>
              <strong>PVADE Designer release notes</strong>
              <p>Review curated Designer changes by version and release channel.</p>
            </div>
            <a class="co-button co-button--outline co-button--small" href="#release-notes">Release notes ${icon('arrow', 14)}</a>
          </aside>

          <section class="pvad-doc-section" id="release-notes" data-chapter="releases">
            <p class="pvad-kicker">Product updates</p>
            <h2 class="pvad-heading">PVADE Designer release notes</h2>
            <p class="pvad-lede">Review curated Designer changes by version and release channel. API compatibility versions are managed separately from the Designer product version.</p>
            ${renderDesignerReleaseNotes()}
            <article class="pvad-card pvad-doc-detail" id="designer-feature-status">
              <div class="pvad-doc-detail__header">
                <span class="pvad-status pvad-status--ready">Reference</span>
                <h3>Designer feature status</h3>
                <p>Feature maturity describes expected stability. It does not replace subscription entitlements or provider coverage statuses.</p>
              </div>
              <div class="pvad-doc-release-status-grid">
                <section><h4>New</h4><p>A temporary marker for a recently introduced capability. It can appear together with Alpha or Beta.</p></section>
                <section><h4>Alpha</h4><p>Disabled by default. The organization must allow access and each user must opt in explicitly.</p></section>
                <section><h4>Beta</h4><p>Enabled by default and suitable for evaluation, but its behavior or contract may still change.</p></section>
                <section><h4>Stable</h4><p>Supported production behavior. Stable features do not display a maturity badge.</p></section>
              </div>
            </article>
            <article class="pvad-card pvad-doc-detail" id="designer-notifications">
              <div class="pvad-doc-detail__header">
                <span class="pvad-status pvad-status--ready">Ready</span>
                <h3>Toasts and notifications</h3>
                <p>Toasts confirm immediate actions. Releases and important system, security, subscription, or action-required messages remain available in the notification center.</p>
              </div>
              <ol>
                <li>Use the bell in the Designer header to open the notification center.</li>
                <li>Open a message to mark it as read, or use Mark all as read.</li>
                <li>Dismiss only messages that explicitly permit dismissal.</li>
                <li>Use What's New in the user menu to reopen release notes at any time.</li>
              </ol>
            </article>
          </section>

          <section class="pvad-doc-section" id="editor-path" data-chapter="editor">
            <p class="pvad-kicker">Editor documentation</p>
            <h2 class="pvad-heading">Product guides for visual document workflows</h2>
            ${renderTrackGuide(trackGuides.editor)}
            <div class="pvad-doc-detail-stack">
              ${renderDetailedDocs(editorDocs)}
            </div>
          </section>

          <section class="pvad-doc-section" data-chapter="elements" aria-label="Element Reference">
            ${renderElementReference(elementReferenceDocs)}
          </section>

          <section class="pvad-doc-section" id="code-path" data-chapter="code">
            <p class="pvad-kicker">Code documentation</p>
            <h2 class="pvad-heading">SDK examples ordered by product area</h2>
            ${renderTrackGuide(trackGuides.code)}
            <div class="pvad-doc-detail-stack">
              <section class="pvad-card pvad-doc-detail" id="code-designer-workspace">
                <div class="pvad-doc-detail__header">
                  <span class="pvad-status pvad-status--preview">Beta</span>
                  <h3>Code Designer Workspace</h3>
                  <p>Keep independent JSON, readable C# Model, semantic C# PDF, and FromBase64String drafts beside a saved visual template, then convert and apply changes explicitly.</p>
                </div>
                <div class="pvad-doc-detail__grid">
                  <article><h4>Draft workflow</h4><ol><li>Save the visual template.</li><li>Edit one language without changing the others.</li><li>Validate or run the active draft.</li><li>Convert and review added, changed, and removed elements.</li><li>Choose Apply to Designer to compare with the current saved template.</li><li>Review page, layout, document-field and element changes, then confirm Replace reviewed Designer draft or cancel without changing either side.</li></ol></article>
                  <article><h4>Four representations</h4><ul><li><strong>JSON:</strong> canonical <code>DesignExportDto</code>.</li><li><strong>C# Model:</strong> editable typed object initializer without hidden JSON.</li><li><strong>C# PDF:</strong> exact <code>PvadPdfCodeBuilder</code> with legacy low-level compatibility.</li><li><strong>FromBase64String:</strong> compact, strictly validated transport source.</li></ul></article>
                  <article><h4>Preview freshness</h4><p>JSON updates its Preview while you edit. C# Model, C# PDF, and FromBase64String show only the canonical result of the exact source last executed with <strong>Run</strong>. Editing that source invalidates the previous result, so stale generated output is never presented as current.</p></article>
                  <article><h4>Layout parity</h4><p>The generated-code Preview preserves the same complete document settings and individual page layouts as Designer and backend PDF export, including mixed dimensions, orientation, margins, backgrounds, bleed, localization, RTL, bindings, protection, and extension data.</p></article>
                  <article><h4>Export code panel</h4><p>The JSON tab exports the complete canonical <code>DesignExportDto</code> without removing content from other languages. The C# tab sends that exact JSON to the authenticated backend and returns semantic <code>PvadPdfCodeBuilder</code> code. Save a new document first so tenant access and feature gates can be enforced.</p></article>
                  <article><h4>Fidelity</h4><p><code>documentFidelity</code> reports the resulting document as exact, compatible, review required, or unsupported. <code>sourcePreservation</code> separately reports preserved, regenerated, or structure lost, so exact output never implies that handwritten code structure survived.</p></article>
                  <article><h4>Sandbox</h4><p>C# runs outside WebApi with a 32 MiB source limit, 10 MiB canonical document limit, 15-second execution limit, and bounded page, element, and output counts. Files, network, processes, environment, reflection, native interop, threads, unsafe code, dynamic dispatch, and package references are blocked.</p></article>
                  <article><h4>Assets and conflicts</h4><p>Use tenant-owned Designer asset IDs, never paths or URLs. Autosave updates only the active draft. An older code-workspace base requires explicit comparison; it is never silently rebased. Confirmation preserves the other language drafts and protects both reviewed revisions with HTTP 409. Later server changes or a changed execution result require another comparison. Preserve local sources before reloading a workspace changed by another session.</p></article>
                </div>
                <p><strong>API:</strong> <code>/api/pvad/v1/designer/templates/{templateId}/code-workspace</code> provides load, save, validate, convert, execute, compare, apply, restore, and source-map operations. Compare returns the current document and both reviewed revisions; Designer apply includes the reviewed canonical checksum.</p>
              </section>
              ${renderCodeSdkGroups(codeSdkGroups)}
              ${renderExportSdkDocs(exportSdkDocs)}
            </div>
          </section>

          <section class="pvad-doc-section" id="migration" data-chapter="migration">
            <p class="pvad-kicker">Migration guides</p>
            <h2 class="pvad-heading">Provider-oriented migration documentation</h2>
            ${renderTrackGuide(trackGuides.migration)}
            <div class="pvad-card pvad-doc-detail pvad-doc-migration-detail" id="migration-workflow">
              <div class="pvad-doc-detail__header">
                <span class="pvad-status pvad-status--ready">Ready</span>
                <h3>Common Migration Workflow</h3>
                <p>Every migration path follows the same review loop: choose the source technology, convert, inspect diagnostics, then open or export the result.</p>
              </div>
              ${renderMigrationProviderTable(['Step', 'What happens'], migrationWorkflowSteps)}
            </div>
            <div class="pvad-doc-detail-stack">
              ${renderMigrationDetails()}
            </div>
          </section>

          <section class="pvad-doc-section" id="api-reference" data-chapter="reference">
            <p class="pvad-kicker">API reference</p>
            <h2 class="pvad-heading">Generated references stay connected</h2>
            <p>
              The existing DocFX and OpenAPI outputs remain the source for generated reference material.
              This website provides product-first entry points that link into those generated docs.
            </p>
            <div class="pvad-doc-reference-note">
              <article class="pvad-card">
                <h3>Use references after choosing a product path</h3>
                <p>Start from Generator, Migration, Importer, WebApi, or Designer guidance, then jump into generated API details.</p>
              </article>
              <article class="pvad-card">
                <h3>Keep generated docs separate</h3>
                <p>Generated DocFX and OpenAPI outputs stay authoritative for signatures and contracts; this site stays task-oriented.</p>
              </article>
            </div>
            <div class="pvad-doc-reference-grid">
              ${renderReferenceLinks(referenceLinks)}
            </div>
            <pre class="pvad-code"><code>docfx build docs/docfx.json</code></pre>
          </section>

          <section class="pvad-doc-section" id="cookbook" data-chapter="reference">
            <p class="pvad-kicker">Cookbook</p>
            <h2 class="pvad-heading">Task-based examples</h2>
            <p>
              Cookbook entries explain common implementation tasks and point to the closest demo,
              product page, or reference material while the full article set is being expanded.
            </p>
            <div class="pvad-doc-cookbook-grid">
              ${renderCookbook(cookbook)}
            </div>
          </section>

          <section class="pvad-doc-section" id="demo-examples" data-chapter="reference">
            <p class="pvad-kicker">Demo examples</p>
            <h2 class="pvad-heading">Runnable examples connect docs, input, output, and source</h2>
            <p>
              PVAD.Demo hosts lightweight example files for every demo card. These links make
              documentation topics directly traceable to the examples used in the demo gallery.
            </p>
            <div class="pvad-doc-demo-grid">
              ${renderDemoExamples(demoExamples)}
            </div>
          </section>


          <section class="pvad-doc-section" id="history" data-chapter="reference">
            <p class="pvad-kicker">History and planning</p>
            <h2 class="pvad-heading">Checklists stay as implementation history</h2>
            <p>
              Product documentation should describe current behavior. Checklists remain useful for
              roadmap decisions, migration status, implementation notes, and historical context.
            </p>
            <div class="pvad-company-badges">
              ${renderChecklistLinks(checklistLinks)}
            </div>
          </section>
          ${renderTestFilesChapter()}
          <nav class="dd-pager" aria-label="Chapters" data-chapter-pager></nav>
        </article>

        <aside class="pvad-docs-toc">
          <div class="pvad-card pvad-doc-toc">
            ${renderPageToc()}
          </div>
        </aside>
      </div>
    </main>

    ${renderSiteFooter()}
  </div>
`;
if (window.location.pathname !== '/') {
  document.title = 'Page not found | PVADE Documentation';
  document.querySelector('#app').innerHTML = renderStatusPage('notFound', {
    product: 'PVADE Documentation',
    title: 'We can’t find that page',
    message: 'The address may be wrong, or the page has moved. These links lead to the most visited chapters.',
    primaryLabel: 'Go to the documentation',
    homeHref: '/',
    supportHref: companyPage('support'),
    secondaryHref: companyPage('support'),
    secondaryLabel: 'Contact support',
    header: renderSiteHeader({ active: 'documentation' }),
    footer: renderSiteFooter(),
    links: [
      { title: 'Overview', text: 'Start page and first steps', href: '/' },
      { title: 'API reference', text: 'Endpoints, requests and responses', href: '/#api-reference' },
      { title: 'Migration guides', text: 'Move existing code and reports', href: '/#migration' },
      { title: 'Try PVADE', text: 'Interactive demos in the browser', href: siteLinks.demo },
    ],
    allowedOrigins: [siteLinks.company, siteLinks.demo].map((href) => new URL(href).origin).join(','),
  });
  initializeStorageNotice();
  bindSiteHeader();
  bindStatusPage();
} else {
  mountHandbookGuides(document, handbookManifest, handbookSources, window.location.search);
  if (window.location.hash.startsWith('#handbook-')) {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }
  initializeStorageNotice();
  bindSiteHeader();
  // Chapters first: the scroll spy and the search work on the chapter that is shown.
  initDocumentationChapters();
  initDocumentationScrollSpy();
  initDocumentationSearch();
  initReleaseFilters();
  initCodeSdkPlaygrounds();
  initElementJsonPlaygrounds();
  initTestFileCopyButtons();
}

function initReleaseFilters() {
  const buttons = [...document.querySelectorAll('[data-release-filter]')];
  const releases = [...document.querySelectorAll('[data-release-channel]')];
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const channel = button.dataset.releaseFilter;
      buttons.forEach((item) => item.classList.toggle('is-active', item === button));
      releases.forEach((release) => {
        release.classList.toggle(
          'is-release-filtered',
          channel !== 'all' && release.dataset.releaseChannel !== channel,
        );
      });
    });
  });
}

function initElementJsonPlaygrounds() {
  const playgrounds = [...document.querySelectorAll('.pvad-element-json-playground')];
  playgrounds.forEach((playground) => {
    const item = elementReferenceDocs.find((entry) => entry.title === playground.dataset.elementTitle);
    if (!item) return;

    const editor = playground.querySelector('.pvad-element-json-editor');
    const status = playground.querySelector('.pvad-code-run-status');
    const preview = playground.querySelector('[data-element-preview]');

    playground.querySelector('.pvad-element-json-run')?.addEventListener('click', () => {
      try {
        const json = JSON.parse(editor.value);
        preview.innerHTML = renderElementVisual(elementVisualFromJson(item, json));
        status.textContent = 'Updated';
        status.classList.remove('is-warning');
      } catch (error) {
        status.textContent = `JSON error: ${error.message}`;
        status.classList.add('is-warning');
      }
    });
  });
}

function elementVisualFromJson(item, json) {
  const style = json.style && typeof json.style === 'object' ? json.style : {};
  const type = String(json.type ?? item.type ?? '').toLowerCase();
  const preview =
    json.content ??
    json.value ??
    json.label ??
    json.fieldLabel ??
    json.placeholder ??
    json.barcodeValue ??
    json.watermarkText ??
    json.href ??
    json.name ??
    item.visual.preview;

  const properties = [
    `type: ${json.type ?? item.type}`,
    json.x !== undefined || json.y !== undefined ? `position: ${json.x ?? 0}, ${json.y ?? 0}` : null,
    json.width !== undefined || json.height !== undefined ? `size: ${json.width ?? '-'} x ${json.height ?? '-'}` : null,
    style.fontSize ? `fontSize: ${style.fontSize}` : null,
    style.color ? `color: ${style.color}` : null,
    style.backgroundColor ? `background: ${style.backgroundColor}` : null,
    json.binding ? `binding: ${json.binding}` : null,
  ].filter(Boolean);

  return {
    title: `${item.title} preview`,
    toolbar: item.visual.toolbar,
    preview: elementPreviewMarkup(type, String(preview)),
    properties: properties.length ? properties : item.visual.properties,
  };
}

function elementPreviewMarkup(type, value) {
  const safeValue = escapeHtml(value);
  if (type.includes('image')) return `<span class="pvad-element-preview-image">${safeValue || 'Image'}</span>`;
  if (type.includes('table')) return `<span class="pvad-element-preview-table">${safeValue || 'Table'}</span>`;
  if (type.includes('chart')) return `<span class="pvad-element-preview-chart">${safeValue || 'Chart'}</span>`;
  if (type.includes('barcode')) return `<span class="pvad-element-preview-barcode">|||| ||| ||||<small>${safeValue}</small></span>`;
  if (type.includes('qr')) return `<span class="pvad-element-preview-qr">${safeValue || 'QR'}</span>`;
  if (type.includes('checkbox')) return `<span class="pvad-element-preview-field">[x] ${safeValue || 'Checked'}</span>`;
  if (type.includes('field') || type.includes('input') || type.includes('dropdown')) return `<span class="pvad-element-preview-field">${safeValue || 'Field'}</span>`;
  if (type.includes('line')) return '<span class="pvad-element-preview-line"></span>';
  if (type.includes('shape') || type.includes('rectangle') || type.includes('area') || type.includes('highlight')) return `<span class="pvad-element-preview-shape">${safeValue || 'Shape'}</span>`;
  if (type.includes('watermark')) return `<span class="pvad-element-preview-watermark">${safeValue || 'DRAFT'}</span>`;
  return safeValue;
}

function initCodeSdkPlaygrounds() {
  const playgrounds = [...document.querySelectorAll('.pvad-code-sdk-example')];
  playgrounds.forEach((playground) => {
    const example = codeSdkExamples[Number(playground.dataset.exampleIndex)];
    if (!example) return;

    const editor = playground.querySelector('.pvad-code-editor');
    const status = playground.querySelector('.pvad-code-run-status');
    const languageButtons = [...playground.querySelectorAll('[data-language]')];
    const outputButtons = [...playground.querySelectorAll('[data-output]')];
    const outputPanels = [...playground.querySelectorAll('[data-output-panel]')];

    const setOutput = (name) => {
      outputButtons.forEach((button) => button.classList.toggle('is-active', button.dataset.output === name));
      outputPanels.forEach((panel) => panel.classList.toggle('is-active', panel.dataset.outputPanel === name));
    };

    const run = () => {
      if (editor.disabled) return;
      const state = parseCodeExample(example, editor.value);
      playground.querySelector('[data-output-panel="preview"]').innerHTML = renderCodePreview(state.preview);
      playground.querySelector('[data-output-panel="json"] code').textContent = JSON.stringify(state.json, null, 2);
      playground.querySelector('[data-output-panel="model"] code').textContent = state.model;
      status.textContent = state.warning ? `Parser warning: ${state.warning}` : 'Parser preview updated';
      status.classList.toggle('is-warning', Boolean(state.warning));
      setOutput('preview');
    };

    languageButtons.forEach((button) => {
      button.addEventListener('click', () => {
        languageButtons.forEach((item) => item.classList.toggle('is-active', item === button));
        if (button.dataset.language === 'csharp') {
          editor.value = example.csharp;
          editor.disabled = false;
          status.textContent = 'Parser preview';
        } else {
          editor.value = `${button.textContent} examples are coming soon.`;
          editor.disabled = true;
          status.textContent = `${button.textContent} coming soon`;
        }
      });
    });

    outputButtons.forEach((button) => {
      button.addEventListener('click', () => setOutput(button.dataset.output));
    });

    playground.querySelector('.pvad-code-run')?.addEventListener('click', run);
  });
}

function parseCodeExample(example, code) {
  const baseJson = JSON.parse(example.json);
  const result = {
    preview: { ...example.preview },
    json: baseJson,
    model: example.model,
    warning: '',
  };

  const firstString = (pattern) => code.match(pattern)?.[1];
  const allRows = [...code.matchAll(/\.Row\(([^)]+)\)/g)]
    .map((match) => [...match[1].matchAll(/"([^"]*)"/g)].map((item) => item[1]))
    .filter((row) => row.length);
  const dataset = code.match(/\.Dataset\("([^"]+)",\s*([\d.]+),\s*([\d.]+)\)/);

  if (example.title === 'Text') {
    const value = firstString(/\.Text\("([^"]+)"\)/);
    if (value) {
      result.preview.value = value;
      result.json.content = value;
    } else {
      result.warning = 'Could not find .Text("...").';
    }
  } else if (example.title === 'Image') {
    const value = firstString(/\.Image\("([^"]+)"\)/);
    if (value) {
      result.preview.value = value.includes('logo') ? 'LOGO' : 'IMAGE';
      result.json.content = value;
    } else {
      result.warning = 'Could not find .Image("...").';
    }
  } else if (example.title === 'Table') {
    if (allRows.length) {
      result.preview.rows = allRows;
      result.json.cellData = allRows;
    } else {
      result.warning = 'Could not find table.Row(...).';
    }
  } else if (example.title === 'Chart') {
    if (dataset) {
      const values = [Number(dataset[2]), Number(dataset[3])];
      result.preview.values = values;
      result.json.chart.series[0].name = dataset[1];
      result.json.chart.series[0].values = values;
    } else {
      result.warning = 'Could not find .Dataset("Label", n, n).';
    }
  } else if (example.title === 'Barcode and QR') {
    const value = firstString(/\.Barcode\("([^"]+)"\s*,/);
    if (value) {
      result.preview.value = value;
      result.json.barcodeValue = value;
    } else {
      result.warning = 'Could not find .Barcode("...").';
    }
  } else if (example.title === 'Form Field') {
    const fieldName = firstString(/\.TextField\("([^"]+)"\)/);
    const label = firstString(/\.Label\("([^"]+)"\)/);
    const placeholder = firstString(/\.Placeholder\("([^"]+)"\)/);
    if (fieldName || label || placeholder) {
      result.preview.value = label ?? fieldName ?? result.preview.value;
      result.preview.placeholder = placeholder ?? result.preview.placeholder;
      if (fieldName) result.json.fieldName = fieldName;
      if (label) result.json.fieldLabel = label;
      if (placeholder) result.json.placeholder = placeholder;
    } else {
      result.warning = 'Could not find TextField, Label, or Placeholder calls.';
    }
  } else if (example.title === 'Line and Shape') {
    const fill = firstString(/\.Fill\("([^"]+)"\)/);
    const stroke = firstString(/\.Stroke\("([^"]+)"/);
    if (fill || stroke) {
      result.preview.value = fill ? `Fill ${fill}` : `Stroke ${stroke}`;
      if (stroke) result.json.style.borderColor = stroke;
    } else {
      result.warning = 'Could not find .Fill("...") or .Stroke("...").';
    }
  } else if (example.title === 'Watermark') {
    const value = firstString(/\.Watermark\("([^"]+)"\)/);
    if (value) {
      result.preview.value = value;
      result.json.content = value;
    } else {
      result.warning = 'Could not find .Watermark("...").';
    }
  } else if (example.title === 'Workbook and Cells') {
    const workbookName = firstString(/CreateWorkbook\("([^"]+)"\)/);
    const sheetName = firstString(/AddSheet\("([^"]+)"\)/);
    const firstValue = firstString(/\.Value\("([^"]+)"\)/);
    if (workbookName || sheetName || firstValue) {
      if (workbookName) {
        result.preview.value = workbookName;
        result.json.name = workbookName;
      }
      if (sheetName) result.json.sheets[0].name = sheetName;
      if (firstValue) {
        result.preview.rows = [['A1', firstValue], ['B2', '19.80']];
        result.json.sheets[0].cells[0].value = firstValue;
      }
    } else {
      result.warning = 'Could not find CreateWorkbook, AddSheet, or Value calls.';
    }
  } else if (example.title === 'Formula and Layout') {
    const workbookName = firstString(/CreateWorkbook\("([^"]+)"\)/);
    const sheetName = firstString(/AddSheet\("([^"]+)"\)/);
    const formula = firstString(/\.Formula\("([^"]+)"\)/);
    if (workbookName || sheetName || formula) {
      if (workbookName) {
        result.preview.value = workbookName;
        result.json.name = workbookName;
      }
      if (sheetName) result.json.sheets[0].name = sheetName;
      if (formula) {
        result.preview.rows = [['A1:C1', 'Merged title'], ['C4', `=${formula}`]];
        result.json.sheets[0].cells[1].formula = formula;
      }
    } else {
      result.warning = 'Could not find CreateWorkbook, AddSheet, or Formula calls.';
    }
  } else if (example.category === 'Template SDK') {
    const designName = firstString(/Name\s*=\s*"([^"]+)"/);
    const content = firstString(/Content\s*=\s*"([^"]+)"/);
    const binding = firstString(/Binding\s*=\s*"([^"]+)"/);
    if (designName || content || binding) {
      result.preview.value = designName ?? content ?? binding ?? result.preview.value;
      result.preview.rows = [
        ['Design', designName ?? 'Template'],
        ['Content', content ?? 'Localized or bound content'],
        ['Binding', binding ?? 'No binding'],
      ];
      result.json.summary = { designName, content, binding };
    } else {
      result.warning = 'Could not find DesignExportDto Name, Content, or Binding assignments.';
    }
  } else if (example.category === 'Spreadsheet SDK') {
    const workbookName = firstString(/CreateWorkbook\("([^"]+)"\)/);
    const sheetName = firstString(/AddSheet\("([^"]+)"\)/);
    const firstValue = firstString(/\.Value\("([^"]+)"\)/);
    if (workbookName || sheetName || firstValue) {
      if (workbookName && 'name' in result.json) result.json.name = workbookName;
      result.preview.value = workbookName ?? sheetName ?? firstValue ?? result.preview.value;
      result.preview.rows = [
        ['Workbook', workbookName ?? result.preview.value],
        ['Sheet', sheetName ?? 'Sheet1'],
        ['Value', firstValue ?? 'Updated from code'],
      ];
    } else {
      result.warning = 'Could not find a workbook, sheet, or value call.';
    }
  }

  return result;
}

function initDocumentationChapters() {
  const blocks = [...document.querySelectorAll('.pvad-docs-content [data-chapter]')];
  const layout = document.querySelector('.pvad-docs-layout');
  const pager = document.querySelector('[data-chapter-pager]');
  if (!blocks.length || !layout) return;
  const baseTitle = document.title;
  // On phones the chapter's section list is a collapsible block above the text.
  syncOnWideScreens('.dd-side');

  const show = (chapterId) => {
    const index = docChapters.findIndex((chapter) => chapter.id === chapterId);
    blocks.forEach((block) => { block.hidden = block.dataset.chapter !== chapterId; });
    const navGroups = [...document.querySelectorAll('[data-chapter-nav]')];
    const tocGroups = [...document.querySelectorAll('[data-chapter-toc]')];
    navGroups.forEach((group) => { group.hidden = group.dataset.chapterNav !== chapterId; });
    tocGroups.forEach((group) => { group.hidden = group.dataset.chapterToc !== chapterId; });
    layout.classList.toggle('dd-no-sidebar', !navGroups.some((group) => !group.hidden));
    layout.classList.toggle('dd-no-toc', !tocGroups.some((group) => !group.hidden));
    layout.dataset.chapter = chapterId;
    document.querySelectorAll('[data-chapter-tab]').forEach((tab) => {
      if (tab.dataset.chapterTab === chapterId) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    });
    document.querySelector(`[data-chapter-tab="${chapterId}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const previous = docChapters[index - 1];
    const next = docChapters[index + 1];
    if (pager) {
      pager.innerHTML = `
        ${previous ? `<a class="dd-pager__previous" href="${previous.href}"><small>Previous</small>${previous.label}</a>` : '<span></span>'}
        ${next ? `<a class="dd-pager__next" href="${next.href}"><small>Next</small>${next.label}</a>` : ''}`;
    }
    document.title = chapterId === 'start' ? baseTitle : `${docChapters[index].label} | PVADE Documentation`;
  };

  // Any existing target (#migration, #pdf-viewer-details, #handbook-…) opens its chapter and is scrolled to;
  // no or an unknown target opens the start chapter.
  const route = () => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    const chapterId = target?.closest('[data-chapter]')?.dataset.chapter ?? 'start';
    show(chapterId);
    if (target && id !== 'start') target.scrollIntoView({ block: 'start' });
    else window.scrollTo({ top: 0 });
  };
  window.addEventListener('hashchange', route);
  route();
}

// Search across all chapters: the section, element, SDK and release entries of the navigation and "On this page".
// "/" focuses the search; arrow keys choose a result, Enter opens it in its chapter, Escape closes the list.
function initDocumentationSearch() {
  const fields = [...document.querySelectorAll('[data-doc-search]')];
  if (!fields.length) return;
  const chapterLabel = (href) => {
    const target = document.getElementById(decodeURIComponent(href.slice(1)));
    const chapterId = target?.closest('[data-chapter]')?.dataset.chapter;
    return docChapters.find((chapter) => chapter.id === chapterId)?.label ?? '';
  };
  const entries = [];
  const seen = new Set();
  for (const link of document.querySelectorAll('.pvad-doc-nav a[href^="#"], .pvad-doc-toc a[href^="#"], [data-chapter-tab]')) {
    const href = link.getAttribute('href');
    const label = link.textContent.trim().replace(/\s+/g, ' ');
    const key = `${href}|${label.toLowerCase()}`;
    if (!label || seen.has(key)) continue;
    seen.add(key);
    entries.push({ href, label, chapter: chapterLabel(href) });
  }

  fields.forEach((field, fieldIndex) => {
    const input = field.querySelector('input');
    const list = field.querySelector('[role="listbox"]');
    let results = [];
    let active = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const highlight = (index) => {
      active = index;
      [...list.querySelectorAll('[role="option"]')].forEach((option, optionIndex) => option.setAttribute('aria-selected', String(optionIndex === index)));
      if (index >= 0) input.setAttribute('aria-activedescendant', `dd-result-${fieldIndex}-${index}`);
      else input.removeAttribute('aria-activedescendant');
    };
    const open = (href) => { close(); input.value = ''; input.blur(); window.location.hash = href; };
    const update = () => {
      const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) { close(); return; }
      // Rank: exact title, title starts with the query, a word starts with it, contains it. Array.sort is stable, so
      // equal ranks keep the navigation order. Only then are the first ten taken.
      const query = words.join(' ');
      const rank = (label) => {
        const text = label.toLowerCase();
        if (text === query) return 0;
        if (text.startsWith(query)) return 1;
        if (text.split(/[^a-z0-9]+/).some((word) => word.startsWith(words[0]))) return 2;
        return 3;
      };
      results = entries
        .filter((entry) => words.every((word) => entry.label.toLowerCase().includes(word)))
        .map((entry) => ({ ...entry, rank: rank(entry.label) }))
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 10);
      list.innerHTML = results.length
        ? results.map((entry, index) => `<li role="option" id="dd-result-${fieldIndex}-${index}" aria-selected="false" data-href="${escapeHtml(entry.href)}"><span>${escapeHtml(entry.label)}</span><small>${escapeHtml(entry.chapter)}</small></li>`).join('')
        : '<li class="dd-results__empty" role="presentation">No documentation entries found.</li>';
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      highlight(results.length ? 0 : -1);
    };
    input.addEventListener('input', update);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (list.hidden) update();
        if (!results.length) return;
        event.preventDefault();
        highlight((active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
      } else if (event.key === 'Enter' && !list.hidden && active >= 0) {
        event.preventDefault();
        open(results[active].href);
      } else if (event.key === 'Escape') {
        if (!list.hidden) { event.stopPropagation(); close(); } else input.value = '';
      }
    });
    list.addEventListener('mousedown', (event) => event.preventDefault());
    list.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (option) open(option.dataset.href);
    });
    input.addEventListener('blur', close);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const visible = fields.map((field) => field.querySelector('input')).find((input) => input.offsetParent !== null);
    if (!visible) return;
    event.preventDefault();
    visible.focus();
  });
}

function initDocumentationScrollSpy() {
  const links = [...document.querySelectorAll('.pvad-doc-nav a[href^="#"], .pvad-doc-toc a[href^="#"]')];
  const sidebarLinks = [...document.querySelectorAll('.pvad-doc-nav a[href^="#"]')];
  const elementReference = document.querySelector('.pvad-doc-element-reference');
  const elementCards = [...document.querySelectorAll('.pvad-doc-element-card')];
  const contentBlocks = [...document.querySelectorAll('.pvad-docs-content > .pvad-doc-hero-grid, .pvad-docs-content > .pvad-doc-section')];
  const targets = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (!links.length || !targets.length) return;

  let activeSidebarFocusId = '';

  const isElementCardId = (id) => elementCards.some((card) => card.id === id);
  const isSidebarTargetId = (id) => {
    if (sidebarLinks.some((link) => link.getAttribute('href') === `#${id}`)) return true;
    return Boolean(document.getElementById(id)?.matches('.pvad-doc-sdk-group, .pvad-doc-sdk-subgroup'));
  };

  const getFocusContainer = (id) => {
    const target = document.getElementById(id);
    if (!target) return null;
    return target.closest('.pvad-doc-element-card, .pvad-doc-detail, .pvad-doc-sdk-subgroup, .pvad-doc-sdk-group, .pvad-doc-card, .pvad-doc-section');
  };

  const focusContainers = [...document.querySelectorAll('.pvad-doc-detail, .pvad-doc-sdk-subgroup, .pvad-doc-sdk-group, .pvad-doc-card, .pvad-doc-element-card')];

  const applySidebarFocus = (id, enabled) => {
    const selected = enabled ? getFocusContainer(id) : null;
    const selectedContentBlock = selected?.closest('.pvad-doc-section, .pvad-doc-hero-grid') ?? null;
    activeSidebarFocusId = selected ? id : '';
    elementReference?.classList.toggle('is-filtered', Boolean(selected && isElementCardId(id)));
    contentBlocks.forEach((block) => {
      const isHidden = Boolean(selectedContentBlock && block !== selectedContentBlock);
      block.classList.toggle('is-hidden-by-filter', isHidden);
      block.setAttribute('aria-hidden', isHidden ? 'true' : 'false');
    });
    focusContainers.forEach((container) => {
      const isFocused = container === selected;
      const isAncestorOfSelected = Boolean(selected && container.contains(selected));
      const isSdkOverview = selected?.classList.contains('pvad-doc-sdk-group') || selected?.classList.contains('pvad-doc-sdk-subgroup');
      const selectedHasSingleExample = Boolean(
        selected?.classList.contains('pvad-doc-sdk-subgroup') && selected.querySelectorAll('.pvad-code-sdk-example').length === 1,
      );
      const isDescendantOfSelected = Boolean(selected && selected.contains(container) && (!isSdkOverview || selectedHasSingleExample));
      const isHidden = Boolean(selected && !isFocused && !isAncestorOfSelected && !isDescendantOfSelected);
      container.classList.toggle('is-focused', isFocused);
      container.classList.toggle('is-hidden-by-filter', isHidden);
      container.setAttribute('aria-hidden', isHidden ? 'true' : 'false');
    });
  };

  const closeSiblingElementGroups = (activeLink) => {
    const activeGroup = activeLink?.closest('.pvad-doc-nav__section--nested');
    document.querySelectorAll('.pvad-doc-nav__section--nested[open]').forEach((section) => {
      if (section !== activeGroup) section.removeAttribute('open');
    });
  };

  const setActive = (id, options = {}) => {
    if (options.fromObserver && activeSidebarFocusId) {
      return;
    }

    applySidebarFocus(id, Boolean(options.fromSidebar));
    links.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.closest('details')?.setAttribute('open', '');
        link.closest('details')?.parentElement?.closest('details')?.setAttribute('open', '');
        if (isElementCardId(id)) closeSiblingElementGroups(link);
      }
    });
  };

  links.forEach((link) => {
    link.addEventListener('click', () => {
      const id = link.getAttribute('href')?.slice(1);
      if (id) setActive(id, { fromSidebar: link.closest('.pvad-doc-nav') !== null });
    });
  });

  const initialId = window.location.hash.slice(1) || 'overview';
  if (document.getElementById(initialId)) setActive(initialId, { fromSidebar: isSidebarTargetId(initialId) });

  window.addEventListener('hashchange', () => {
    const id = window.location.hash.slice(1) || 'overview';
    if (document.getElementById(id)) setActive(id, { fromSidebar: isSidebarTargetId(id) });
  });

  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visible[0]?.target?.id) {
        setActive(visible[0].target.id, { fromObserver: true });
      }
    },
    {
      rootMargin: '-18% 0px -68% 0px',
      threshold: [0, 0.1, 0.25, 0.5],
    },
  );

  targets.forEach((target) => observer.observe(target));
}
