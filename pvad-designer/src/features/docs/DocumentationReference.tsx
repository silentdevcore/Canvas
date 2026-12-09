import React, { Children, isValidElement, cloneElement } from 'react';
import Code from './DocsCode';
import type { DocArticleId } from './navigation';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiChevronRight,
} from 'react-icons/fi';

import {
  ELEMENT_CATALOG, COMMON_PROPERTIES, STYLE_KEYS, elementsByCategory,
  type ElementProperty,
} from '@/docs/elementCatalog';

// ─── Section heading ──────────────────────────────────────────────────────────

const H2: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <h2 id={`${id}-title`} className="docs-h2">{children}</h2>
);

const H3: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="docs-h3">{children}</h3>
);

// ─── Element reference (catalog-driven) ───────────────────────────────────────

const PropertyTable: React.FC<{ rows: ElementProperty[] }> = ({ rows }) => {
  const { t } = useTranslation('docs');
  return (
  <div className="docs-elem-table-wrap">
    <table className="docs-elem-table">
      <thead>
        <tr><th>{t('propertyTable.property')}</th><th>{t('propertyTable.type')}</th><th>{t('propertyTable.default')}</th><th>{t('propertyTable.description')}</th></tr>
      </thead>
      <tbody>
        {rows.map(p => (
          <tr key={p.name}>
            <td><code className="docs-inline-code">{p.name}</code></td>
            <td className="docs-props-cell">{p.allowedValues ? p.allowedValues.map(v => `"${v}"`).join(' | ') : p.type}</td>
            <td>{p.default ? <code className="docs-inline-code">{p.default}</code> : '—'}</td>
            <td>{p.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  );
};

const DocumentationReference: React.FC<{ id: DocArticleId }> = ({ id }) => {
  const navigate = useNavigate();
  const references = (
    <>
          {/* ── Quick Start ─────────────────────────────────────────────── */}
          <section id="quick-start" className="docs-section">
            <H2 id="quick-start">Quick Start</H2>
            <p className="docs-lead">Create a document, keep an editable project and export the finished PDF separately.</p>

            <H3>Option A — Start from scratch</H3>
            <p>A blank design contains pages and typed elements. Geometry, content and style are element properties; the native project preserves editable state separately from PDF output.</p>

            <H3>Option B — Start from a template</H3>
            <p>A template supplies an existing design structure. Export capabilities and account permissions still apply to its output.</p>

            <div className="docs-callout docs-callout--tip">
              <strong>Tip:</strong> Check the account save status and use <strong>Save project</strong> in the editor actions menu to download a portable <code>.pvadp</code> file. Use <strong>Open project</strong> to reopen it. JSON export downloads technical design data locally; it does not replace a native project or confirm that account storage succeeded.
            </div>
          </section>

          {/* ── Editor Overview ─────────────────────────────────────────── */}
          <section id="editor-overview" className="docs-section">
            <H2 id="editor-overview">Editor Overview</H2>

            <div className="docs-overview-grid">
              {[
                { label: 'Workspace', desc: 'The central page area. Select an element, drag to move it and use its selection handles to resize it.' },
                { label: 'Toolbar', desc: 'Use the Elements panel to insert content and switch to Pages or Layers beside the canvas. The editor toolbar provides undo, redo, view controls and PDF export; its actions menu includes project opening/saving and Find & Replace.' },
                { label: 'Inspector Panel', desc: 'Appears on the right when an element is selected. Edit the properties exposed for the selected element, including geometry, content and style. Available fields depend on the element and document mode.' },
                { label: 'Pages Panel', desc: 'Switch the panel beside the canvas to Pages. Use page controls to add, delete, duplicate or reorder pages, and select a thumbnail to navigate.' },
                { label: 'Shared Elements', desc: 'Elements marked as "shared" appear on every page — ideal for headers and footers. Use the shared-element controls when editing content that should appear across pages.' },
                { label: 'Find & Replace', desc: 'Open Find & Replace from the editor actions menu. Supports plain text, case-sensitive, whole-word, and regular expression modes.' },
                { label: 'Import File', desc: 'Open Import in the PDF workspace for supported source files; available formats and actions depend on your permissions. Open native PVADP projects through the editor project action instead.' },
                { label: 'Page Settings', desc: 'Select the page context in the properties panel for page size, orientation and margins. Additional document settings depend on the document mode; use the view menu to show or restore hidden panels.' },
                { label: 'Keyboard Shortcuts', desc: 'Undo/Redo: ⌘Z / ⌘⇧Z  ·  Copy/Paste/Duplicate: ⌘C / ⌘V / ⌘D  ·  Select all: ⌘A  ·  Delete: Del or ⌫  ·  Deselect: Esc  ·  Move: Arrow keys; Shift+Arrows for larger steps  ·  Zoom: ⌘+ / ⌘– / ⌘0' },
              ].map(item => (
                <div className="docs-overview-card" key={item.label}>
                  <span className="docs-overview-label">{item.label}</span>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
            <p><strong>Layer workflow:</strong> open Layers, expand a page and select at least two elements with the same parent and scope before grouping. Drag entries within that page or shared-element scope onto groups to nest them, or use the destination selector and reparent action. Dropping on an element changes the order within its parent branch; overlapping a shape on the canvas does not create parent-child containment. Review paint-order confirmations. Ungroup preserves contents; deleting a group deletes its contents.</p>
            <Code lang="text">{`Document
└── Page 1
    └── Group A
        ├── Text
        └── Group B
            ├── Circle
            └── Image`}</Code>
            <p><strong>Visibility and locks:</strong> group states are inherited by descendants. Unlock ancestors before editing children. Hidden content is excluded from PDF output, while hiding a workspace panel only changes the workspace. Review the actual PDF preview; a lock is an editing aid, not document encryption or access control.</p>
            <p><strong>Precision workflow:</strong> rulers display the document unit and follow zoom. Drag guides from a ruler onto the active page, or add horizontal/vertical guides in page properties. Edit a guide position numerically; Enter or blur commits and Escape cancels. Unlock a guide before moving or deleting it; release it outside the page to remove it. Escape cancels an active drag. Guides are page-specific editing aids and are not drawn in the PDF.</p>
            <p>Enable smart snapping through View; Alt suspends snapping during a drag. Grid snapping is configured separately in page settings. Verify final geometry in properties. Group scale/rotation is available only for supported selections; interactive or flowing elements can prevent a group transform. Element containers such as Area → Circle → Image → Textbox remain a proposal, not an available canvas drag-and-drop feature.</p>
          </section>

          {/* ── Elements Reference ───────────────────────────────────────── */}
          <section id="elements" className="docs-section">
            <H2 id="elements">Elements Reference</H2>
            <p>Every element is absolutely positioned on the canvas using <code className="docs-inline-code">x</code>, <code className="docs-inline-code">y</code>, <code className="docs-inline-code">width</code>, and <code className="docs-inline-code">height</code> in points (pt). Each element below lists its type-specific properties with a copy-paste design JSON, a C# equivalent where the PVADP API maps directly, and a <strong>live preview</strong> rendered by the backend.</p>

            <H3>Common element properties</H3>
            <p>Shared by every element type (in addition to the type-specific properties listed per element):</p>
            <PropertyTable rows={COMMON_PROPERTIES} />

            <H3>Common <code className="docs-inline-code">style</code> keys</H3>
            <p>Accepted inside the <code className="docs-inline-code">style</code> map; renderers ignore unknown keys.</p>
            <PropertyTable rows={STYLE_KEYS} />

            <H3>Support matrix</H3>
            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead>
                  <tr>
                    <th>Type ID</th><th>Name</th>
                    <th style={{ textAlign: 'center' }}>PDF</th>
                    <th style={{ textAlign: 'center' }}>Word</th>
                    <th style={{ textAlign: 'center' }}>HTML</th>
                    <th style={{ textAlign: 'center' }}>Excel</th>
                  </tr>
                </thead>
                <tbody>
                  {ELEMENT_CATALOG.map(el => (
                    <tr key={el.type}>
                      <td><a className="docs-inline-code docs-elem-link" href={`#element-${el.type}`}>{el.type}</a></td>
                      <td style={{ whiteSpace: 'nowrap' }}>{el.label}</td>
                      <td style={{ textAlign: 'center', fontSize: 15 }}>{el.formatSupport.pdf ? '✅' : '—'}</td>
                      <td style={{ textAlign: 'center', fontSize: 15 }}>{el.formatSupport.word ? '✅' : '—'}</td>
                      <td style={{ textAlign: 'center', fontSize: 15 }}>{el.formatSupport.html ? '✅' : '—'}</td>
                      <td style={{ textAlign: 'center', fontSize: 15 }}>{el.formatSupport.excel ? '✅' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {elementsByCategory().map(group => (
              <React.Fragment key={group.category}>
                <H3>{group.category}</H3>
                {group.elements.map(doc => <h4 key={doc.type}><a href={`#element-${doc.type}`}>{doc.label}</a></h4>)}
              </React.Fragment>
            ))}
          </section>

          {/* ── Data Binding & Expressions ──────────────────────────────── */}
          <section id="data-binding" className="docs-section">
            <H2 id="data-binding">Data Binding &amp; Expressions</H2>
            <p>Elements become dynamic through placeholders, expressions and repeats. The data comes from a JSON object: in the Designer from the document's sample data (sidebar <em>Data</em>), at render time from the payload you send with a stored template (see <a href="#data-binding-render">Rendering a template with data</a>). Document properties are available under <code className="docs-inline-code">doc.</code>, e.g. <code className="docs-inline-code">{'{{doc.subject}}'}</code>.</p>

            <H3>1. Tokens — <code className="docs-inline-code">{'{{field}}'}</code></H3>
            <p>Any text/content may contain <code className="docs-inline-code">{'{{path.to.field}}'}</code> placeholders, replaced from the data payload. Dotted paths walk nested objects.</p>
            <Code lang="json">{`// element.content
"Invoice {{invoice.number}} — {{customer.name}}"

// data payload
{ "invoice": { "number": "1001" }, "customer": { "name": "ACME" } }`}</Code>

            <H3>2. Expressions — <code className="docs-inline-code">element.expression</code></H3>
            <p>The <code className="docs-inline-code">expression</code> field is evaluated with the PVADE expression grammar (the same engine on the server and in the live preview). Helpers and operators:</p>
            <PropertyTable rows={[
              { name: '$iif(cond, a, b)', type: 'helper', description: 'Conditional; short-circuits (b is not evaluated when cond is true).' },
              { name: '$concat(...)', type: 'helper', description: 'Concatenate values into a string.' },
              { name: '$coalesce(...)', type: 'helper', description: 'First non-null argument.' },
              { name: '$switch(c1, v1, …, default?)', type: 'helper', description: 'Multi-branch selection.' },
              { name: '$sum / $avg / $min / $max', type: 'aggregate', description: 'Aggregate over a dataset (or $group); 2nd arg is a field name OR a per-row expression, e.g. $sum(Orders, "Qty * Price").' },
              { name: '$count / $first / $last', type: 'aggregate', description: 'Count / first / last over a dataset.' },
              { name: '&&  ||  ??  ==  !=  <  <=  >  >=  + - * / %', type: 'operators', description: 'Logical (short-circuiting), comparison, and arithmetic operators.' },
            ]} />
            <Code lang="json">{`"expression": "$iif(total > 1000, $concat(\\"VIP: \\", customer), customer)"`}</Code>

            <H3>3. Repeats &amp; group aggregates — <code className="docs-inline-code">element.repeat</code></H3>
            <p>Bind an element (typically a table or a group band) to a dataset to render it once per row, or once per group. Inside a group, <code className="docs-inline-code">$group</code> is the current group's rows, so a footer total scopes to the group rather than the whole dataset.</p>
            <Code lang="json">{`{
  "type": "text",
  "expression": "$sum($group, \\"Amount\\")",   // per-group subtotal
  "repeat": { "dataPath": "Sales" },
  "style": { "groupField": "Region" }            // partitions Sales by Region
}`}</Code>
            <H3>4. Formats — <code className="docs-inline-code">{'{{value | format}}'}</code></H3>
            <p>A placeholder can carry a format that follows the document language: <code className="docs-inline-code">date</code>, <code className="docs-inline-code">date:dd.MM.yyyy</code>, <code className="docs-inline-code">number</code>, <code className="docs-inline-code">number:2</code>, <code className="docs-inline-code">currency:EUR</code>, <code className="docs-inline-code">upper</code>, <code className="docs-inline-code">lower</code>. An element's <code className="docs-inline-code">fallbackText</code> replaces a value that cannot be resolved.</p>
            <Code lang="json">{`"{{invoice.total | currency:EUR}}"   // de: 1.284,50 €   en: €1,284.50`}</Code>

            <H3>5. Languages</H3>
            <p>Translated values are objects keyed by language: <code className="docs-inline-code">{'{ "de": "Beratung", "en": "Consulting" }'}</code>. Each language uses its own value; a missing translation falls back to the document's standard language and is reported. An element can bind differently for one language with <code className="docs-inline-code">dataOverrides</code>.</p>
            <Code lang="json">{`{
  "type": "text",
  "content": "{{product.name}}",
  "dataOverrides": { "en": { "content": "Product: {{product.name | upper}}" } }
}`}</Code>
            <p>Tables fill their rows from a list with <code className="docs-inline-code">{'"repeat": { "dataPath": "items", "rowTemplateMode": true }'}</code>: the row after the header is repeated per entry, using the entry's fields (<code className="docs-inline-code">{'{{qty}}'}</code>).</p>

            <span id="data-binding-render" />
            <H3>6. Rendering a template with data</H3>
            <p>Render a template saved in the Designer with your data. The payload must be a JSON object; <code className="docs-inline-code">languages</code> renders one PDF per language (a ZIP when there is more than one). Without languages the template's language is used.</p>
            <Code lang="http">{`POST /api/pvad/templates/render/async
{
  "templateId": "offer",
  "languages": ["de", "en"],
  "payload": { "product": { "name": { "de": "Beratung", "en": "Consulting" } }, "total": 1284.5 }
}`}</Code>
            <p>The job status (<code className="docs-inline-code">GET /api/pvad/v1/jobs/{'{id}'}</code>) lists data problems per language in <code className="docs-inline-code">diagnostics.dataIssues</code> — <code className="docs-inline-code">missing</code>, <code className="docs-inline-code">untranslated</code>, <code className="docs-inline-code">type</code> and <code className="docs-inline-code">list</code> — so a value never disappears silently. The synchronous <code className="docs-inline-code">POST /api/pvad/templates/render?templateId=…&amp;languages=de</code> returns the file directly and the number of problems in the <code className="docs-inline-code">X-Pvad-Data-Issues</code> header.</p>
            <H3>7. Fields and JSON Schema</H3>
            <p>The <em>Data</em> sidebar lists the document's fields with a type (text, number, date, yes/no, list, group). Placeholders are checked against these types as well, so a text in a number field is reported as <code className="docs-inline-code">type</code>. Renaming a field there changes every placeholder, condition and sample that uses it.</p>
            <p><em>Import JSON Schema</em> takes the fields from a JSON Schema (draft 7 or 2020-12, local <code className="docs-inline-code">$ref</code>s are followed); <em>Export JSON Schema</em> writes the fields as a schema that callers of the render API can validate their payload against. A translated text is written as a value or an object per language:</p>
            <Code lang="json">{`"title": { "anyOf": [
  { "type": "string" },
  { "type": "object", "x-pvad-translatable": true, "additionalProperties": { "type": "string" } }
] }`}</Code>
            <p>Translated document properties (<em>Languages</em>) are available as <code className="docs-inline-code">{'{{doc.KEY}}'}</code> in every output format, not only in the PDF. Only real language codes make a translated value: <code className="docs-inline-code">{'{ "net": 100, "vat": 19 }'}</code> stays an object.</p>
            <div className="docs-callout docs-callout--tip">
              <strong>Tip:</strong> with <em>Values</em> selected in the status bar, the Designer's preview is rendered by the server with the active sample — the same path as the render API.
            </div>
          </section>

          {/* ── Import & Export ─────────────────────────────────────────── */}
          <section id="import-export" className="docs-section">
            <H2 id="import-export">Import &amp; Export</H2>

            <H3>Export formats</H3>
            <p>Use the PDF export action for the final PDF and the available export controls for other formats. JSON export is generated locally. Save project downloads an editable PVADP package through a separate authenticated project endpoint. Account capabilities and permissions determine which actions are available.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Format key</th><th>Output</th><th>Notes</th></tr></thead>
                <tbody>
                  {([
                    ['pdf',  'PDF',              'Custom .NET renderer — no external PDF library'],
                    ['word', 'DOCX',             'Full OOXML with styles, footnotes, bookmarks, comments, content controls, track changes, and digital signature support'],
                    ['odt',  'ODT',              'ODF output with positioned frames; inspect layout and supported features in the target application'],
                    ['excel','XLSX',             'Excel workbook via ClosedXML; tables map to worksheets'],
                    ['html', 'HTML',             'Inline-styled HTML page'],
                    ['csv',  'CSV',              'Flat comma-separated values; table elements become rows'],
                    ['md',   'Markdown',         'Text-based Markdown output'],
                    ['png',  'PNG',              'Page-by-page raster images'],
                    ['jpeg', 'JPEG',             'Page-by-page JPEG images'],
                    ['tiff', 'TIFF',             'Raster TIFF output; check the response packaging for multiple pages'],
                  ] as [string,string,string][]).map(([key, out, note]) => (
                    <tr key={key}>
                      <td><code className="docs-inline-code">{key}</code></td>
                      <td>{out}</td>
                      <td>{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <H3>Import formats</H3>
            <p>Open <strong>Import</strong> in the PDF workspace and choose a supported source file. Review the imported content and diagnostics. Use <strong>Convert</strong> when you need an output file rather than an editable import. Native <code>.pvadp</code> files use <strong>Open project</strong> in the editor; Spreadsheet projects use <code>.pvads</code> in their own workspace.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Extension</th><th>Source format</th><th>What is extracted</th></tr></thead>
                <tbody>
                  {([
                    ['.pdf',  'PDF',                    'PVADE importer low-level parser/editor model: page tree, text, vector paths, images, clipping, colors, fonts, and regeneration bridge'],
                    ['.docx', 'Word Open XML',          'Paragraphs → Text; tables → Table; inline images → Image; typography from RunProperties; page size from SectionProperties'],
                    ['.doc',  'Word 97-2003 binary',    'Pure C# CFBF parser: reads WordDocument stream via FIB offsets; text stacked as paragraphs'],
                    ['.odt',  'OpenDocument Text',      'Paragraphs and headings with style resolution; draw:frame images extracted as base64'],
                    ['.svg',  'SVG',                    'Dedicated SVG importer maps vector-oriented content into editable PVADE elements where possible'],
                    ['.pptx', 'PowerPoint',             'Slides become PVADE pages; text, images, and shapes are mapped into editable elements'],
                    ['.png / .jpg / .jpeg / .gif / .webp / .bmp / .tiff', 'Raster image', 'Direct image import creates a single-page design; ImageAnalysis/OCR paths can reconstruct editable text, shapes, and diagnostics'],
                  ] as [string,string,string][]).map(([ext, fmt, note]) => (
                    <tr key={ext}>
                      <td><code className="docs-inline-code">{ext}</code></td>
                      <td>{fmt}</td>
                      <td>{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="docs-callout docs-callout--tip">
              <strong>API import:</strong> You can also call the import endpoints directly — see <em>REST API → Document Operations</em> below. They accept multipart file uploads and return a <code className="docs-inline-code">DesignExportDto</code> JSON object.
            </div>
            <p><strong>Account policy versus implementation:</strong> role permissions cannot widen account rights, and a policy allowance does not implement a format. Individual imports allow DOC, DOCX, XLSX, CSV, TSV, ODT, PPTX and Markdown; PDF/SVG/image import and image analysis/OCR are denied. HTML/XML import is policy-allowed but not implemented. Individual exports allow PDF, DOCX, ODT and XLSX; PPTX, HTML/XML, Markdown, CSV/TSV, SVG and raster image exports are denied. JSON export and selected PDF/e-invoice read/inspection operations remain undecided, not granted. XLS import/export remain deferred for both account types. Company operations still require the appropriate role, deployed feature and native rights; migrations need separate approval.</p>
          </section>

          {/* ── Document Operations ──────────────────────────────────────── */}
          <section id="document-ops" className="docs-section">
            <H2 id="document-ops">Document Operations</H2>
            <p>These endpoints act on a full <code className="docs-inline-code">DesignExportDto</code> JSON payload and return a modified design or binary file. All are on the <code className="docs-inline-code">/api/pvad/document/</code> prefix.</p>

            <H3>Find &amp; Replace</H3>
            <p>Open Find & Replace from the editor actions menu, or use the API. Searches all text-bearing elements across all pages and shared elements.</p>
            <Code lang="json">{`// POST /api/pvad/document/find-replace
// Request body:
{
  "design":        { /* DesignExportDto */ },
  "find":          "Acme Corp",
  "replace":       "ACME GmbH",
  "caseSensitive": false,
  "wholeWord":     false,
  "useRegex":      false
}

// Response (200 OK):
{
  "design":           { /* modified DesignExportDto */ },
  "replacementCount": 4
}`}</Code>

            <H3>Clone</H3>
            <p>Deep-copies a design with fresh IDs. Useful for duplicating a template before making changes.</p>
            <Code lang="json">{`// POST /api/pvad/document/clone
{
  "design":  { /* DesignExportDto */ },
  "newName": "Invoice Copy"         // optional
}

// Response: DesignExportDto with new id and name`}</Code>

            <H3>Extract Pages</H3>
            <p>Extracts a subset of pages (1-based) into a new standalone design.</p>
            <Code lang="json">{`// POST /api/pvad/document/extract-pages
{
  "design":      { /* DesignExportDto */ },
  "pageNumbers": [1, 3],             // 1-based page numbers
  "newName":     "Pages 1 & 3"      // optional
}

// Response: DesignExportDto containing only the requested pages`}</Code>

            <H3>Digital Signing (DOCX)</H3>
            <p>Applies an X.509 / RSA-SHA256 OOXML XML-DSig signature to an existing DOCX file. You need a PFX/P12 certificate file (containing both the certificate and private key).</p>
            <Code lang="http">{`POST https://your-pvad-host.example/api/pvad/document/sign-docx
Content-Type: multipart/form-data

--boundary
Content-Disposition: form-data; name="docx"; filename="contract.docx"
[binary DOCX content]

--boundary
Content-Disposition: form-data; name="certificate"; filename="signing.pfx"
[binary PFX content]

--boundary
Content-Disposition: form-data; name="password"
MyPfxPassword123
--boundary--

──────────────────────────────────────────────────────
HTTP/1.1 200 OK
Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document
Content-Disposition: attachment; filename="contract_signed.docx"

[signed DOCX binary]`}</Code>

            <div className="docs-callout docs-callout--info">
              <strong>Note:</strong> The signature embeds the certificate's public key in <code className="docs-inline-code">_xmlsignatures/sig1.xml</code> inside the DOCX ZIP. Word and LibreOffice will show a "Signed" indicator. Signature validity requires the certificate chain to be trusted on the recipient's machine.
            </div>
            <p><strong>Saving and conflicts:</strong> visual autosave writes the account draft after about two seconds without edits when automatic saving is enabled. Otherwise use the manual save action. Check the actual status; offline, failure and conflict are not saved states. HTTP 409 means a newer server draft exists. Reloading replaces local work, so use the offered local backup first or Save as new for a separate document. A native PVADP project download, local backup and PDF export are separate from account autosave.</p>
            <p><strong>Versions and publication:</strong> after saving, use the visual editor actions menu to create a version or publish with the required permission. Creating a version can reuse an identical current snapshot and does not by itself publish. Publishing the current saved draft creates or reuses its version; it is not public sharing of a local project file. Review conflicts before retrying.</p>
            <p><strong>PDF inspection entry points:</strong> the PDF Viewer trust area separates signature integrity, certificate trust and revocation. Redaction needs preflight, application and verified output; a visible mark alone does not remove content. PDF/A findings refer to a particular profile. PDF/UA metadata alone does not establish accessibility; independent validation and manual checks remain necessary. The Electronic invoice workspace separates structural recognition, business validation and official conformance; inspect both XML and PDF. Signing, applying redaction, compliance conversion and e-invoice creation/validation are denied to individual accounts, while some read/inspection decisions remain open.</p>
          </section>

          {/* ── Migrations ──────────────────────────────────────────────── */}
          <section id="migrations" className="docs-section">
            <H2 id="migrations">Migrations</H2>
            <p>PVADE separates PDF Code and Viewer Migration, Spreadsheet Code Migration, and Report Designer Migration. The migration catalog supplies available providers, supported inputs, examples, and capabilities. Unsupported operations remain visible through diagnostics and review actions.</p>

            <H3>PDF code migration</H3>
            <p>Paste C# source written for a supported PDF library and convert deterministic document-generation patterns into PVAD PDF C# code. Unsupported provider APIs stay visible through diagnostics instead of being silently rewritten.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Provider family</th><th>What is migrated</th><th>Manual areas</th></tr></thead>
                <tbody>
                  {([
                    ['DevExpress PDF, Syncfusion PDF, iText 7, Aspose.PDF, DsPdf', 'Document/page creation, simple text, lines, rectangles, colors, save/export where deterministic', 'Existing-PDF editing, forms, signatures, advanced layout, compliance'],
                    ['IronPDF, ActivePDF', 'PVAD PDF scaffold and save/export paths', 'HTML/CSS/URL/Razor rendering, printer/COM/server workflows'],
                    ['Apryse, Foxit, GemBox, Spire, PDFKit.NET, LEADTOOLS, PDFTools', 'Provider-specific safe subsets and diagnostics', 'Rendering/viewer/OCR/conversion, attachments, redaction, low-level editing'],
                  ] as [string,string,string][]).map(([provider, migrated, manual]) => (
                    <tr key={provider}>
                      <td>{provider}</td>
                      <td>{migrated}</td>
                      <td>{manual}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <H3>Spreadsheet code migration</H3>
            <p>Paste C# source written for a supported spreadsheet library and convert it into the PVADE spreadsheet API (<code className="docs-inline-code">PvadWorkbook</code> legacy model). Workbook/worksheet/cell/value/formula/style/save calls are rewritten via Roslyn; charts, pivots, conditional formatting, and data validation stay visible through diagnostics.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Library</th><th>Converter</th><th>Notes</th></tr></thead>
                <tbody>
                  {([
                    ['ClosedXML', 'PVAD.Migration.Spreadsheet / historical PVAD.Migration.Spreadsheet.Code.ClosedXml', 'Reference impl; 1-based → 0-based index shift, alignment/fill colour, named ranges'],
                    ['EPPlus', 'PVAD.Migration.Spreadsheet / historical PVAD.Migration.Spreadsheet.Code.Epplus', 'Cells[..] indexer → Cell(..), Merge=true → Range(..).Merge(), alignment'],
                    ['GemBox.Spreadsheet', 'PVAD.Migration.Spreadsheet / historical PVAD.Migration.Spreadsheet.Code.GemBox', 'Drops SetLicense, already 0-based, Font.Weight → Bold(), alignment'],
                    ['Aspose.Cells', 'PVAD.Migration.Spreadsheet / historical PVAD.Migration.Spreadsheet.Code.Aspose', 'PutValue → Value, Worksheets[0] → AddSheet, SetColumnWidth → Column().Width()'],
                  ] as [string,string,string][]).map(([lib, converter, notes]) => (
                    <tr key={lib}>
                      <td>{lib}</td>
                      <td><code className="docs-inline-code">{converter}</code></td>
                      <td>{notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <H3>Report-to-design migration</H3>
            <p>Report converters target editable PVADE design JSON, not raw PDF source. Converted reports can open directly in the visual editor.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Input</th><th>Converter</th><th>Output</th></tr></thead>
                <tbody>
                  {([
                    ['DevExpress XtraReport / REPX', 'PVAD.Migration.Report / historical PVAD.Migration.Report.Designer.DevExpress', 'Band-flattened editable PVADE design'],
                    ['RDL / RDLC / Syncfusion / Bold Reports', 'PVAD.Migration.Report / historical PVAD.Migration.Report.Designer.Rdl', 'Page, header/footer, textbox, line, rectangle, image, tablix/table, barcode placeholders'],
                    ['ActiveReports / GrapeCity RPX', 'PVAD.Migration.Report / historical PVAD.Migration.Report.Designer.Rpx', 'Section-report bands flattened into PVADE elements'],
                  ] as [string,string,string][]).map(([input, converter, output]) => (
                    <tr key={input}>
                      <td>{input}</td>
                      <td><code className="docs-inline-code">{converter}</code></td>
                      <td>{output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <H3>Migration API</H3>
            <Code lang="http">{`GET  /api/pvad/migration/frameworks
POST /api/pvad/migration/convert
POST /api/pvad/migration/report-to-design
POST /api/pvad/migration/preview`}</Code>
            <p><strong>Approval workflow:</strong> account policy requires manufacturer-admin approval for the exact migration capability/provider. Open the matching migration workspace and request access when offered. pending is not approved; inspect the decision note for approved, declined or cancelled. You may withdraw your own pending request. Approval alone does not bypass role, term or signed provider checks and does not grant another provider.</p>
          </section>

          {/* ── Word / DOCX Features ─────────────────────────────────────── */}
          <section id="word-features" className="docs-section">
            <H2 id="word-features">Word / DOCX Features</H2>
            <p>These features only affect DOCX export (format key <code className="docs-inline-code">word</code>). They are configured in <strong>Page Settings</strong> (gear icon) and the <strong>Inspector Panel</strong> per element.</p>

            <H3>Named Styles</H3>
            <p>Define reusable paragraph, character, list, and table styles in <em>Page Settings → Named Styles</em>. Styles support inheritance via <code className="docs-inline-code">basedOn</code> and <code className="docs-inline-code">nextStyle</code>.</p>
            <Code lang="json">{`// pageSettings.namedStyles
[
  {
    "id":        "heading1",
    "name":      "Heading 1",
    "type":      "paragraph",      // "paragraph" | "character" | "list" | "table"
    "basedOn":   "Normal",
    "nextStyle": "Normal",
    "style": { "fontSize": 20, "fontWeight": "bold", "color": "#1d2939" }
  },
  {
    "id":   "emphasis",
    "name": "Emphasis",
    "type": "character",
    "style": { "fontStyle": "italic", "color": "#1d6fff" }
  }
]

// Referencing a style on an element:
{
  "id": "title-1", "type": "text",
  "styleName":      "heading1",   // paragraph style
  "characterStyle": "emphasis"    // character style (inline)
}`}</Code>

            <H3>Track Changes / Revisions</H3>
            <p>Enable in <em>Page Settings → Track Changes</em>. Per-element revision metadata controls how changes are wrapped in the DOCX output.</p>
            <Code lang="json">{`// pageSettings.trackChanges: true

// Per-element revision fields:
{
  "revisionType":   "insert",          // "insert" | "delete" | "format" | null
  "revisionAuthor": "Jane Smith",
  "revisionDate":   "2026-05-22",
  "revisionId":     "rev-001"
}`}</Code>

            <H3>Document Protection</H3>
            <p>Enable in <em>Page Settings → Document Protection</em>. Writes <code className="docs-inline-code">{'<w:documentProtection>'}</code> to <code className="docs-inline-code">settings.xml</code>.</p>
            <Code lang="json">{`// pageSettings.protection
{
  "enabled":      true,
  "mode":         "readOnly",    // "readOnly" | "comments" | "trackedChanges" | "formFields"
  "passwordHash": ""             // SHA-512 hash of the password (optional)
}`}</Code>

            <H3>Custom Document Properties</H3>
            <p>Add custom metadata in <em>Page Settings → Custom Properties</em>. Properties are written to <code className="docs-inline-code">custom.xml</code> and visible in Word's Document Properties panel.</p>
            <Code lang="json">{`// pageSettings.customProperties
[
  { "name": "ProjectId",    "value": "PRJ-2026-001", "type": "text"    },
  { "name": "ReviewCount",  "value": "3",            "type": "number"  },
  { "name": "Approved",     "value": "true",         "type": "boolean" },
  { "name": "ApprovalDate", "value": "2026-05-22",   "type": "date"    }
]`}</Code>

            <H3>Footnotes &amp; Endnotes</H3>
            <p>Add from the <em>Word / DOCX Elements</em> toolbox group. Footnote text appears in a preview box in the editor; in the DOCX export it is placed in <code className="docs-inline-code">footnotes.xml</code> / <code className="docs-inline-code">endnotes.xml</code> with automatic numbering.</p>
            <Code lang="json">{`{ "id": "fn-1", "type": "footnote", "x": 96, "y": 720, "width": 300, "height": 32,
  "footnoteText": "See ISO 32000-2:2020 for the full PDF specification." }

{ "id": "en-1", "type": "endnote",  "x": 96, "y": 760, "width": 300, "height": 32,
  "footnoteText": "Published by Adobe Systems, 2020." }`}</Code>

            <H3>Bookmarks</H3>
            <Code lang="json">{`{ "id": "bm-1", "type": "bookmark",
  "bookmarkName":   "section-2",
  "bookmarkTarget": "#section-2"    // used for hyperlink cross-references }`}</Code>

            <H3>Word Comments</H3>
            <Code lang="json">{`{ "id": "cm-1", "type": "comment",
  "commentText":   "Please verify this clause with legal.",
  "commentAuthor": "Jane Smith",
  "commentDate":   "2026-05-22",
  "commentId":     "1" }`}</Code>

            <H3>Content Controls</H3>
            <Code lang="json">{`{ "id": "cc-1", "type": "contentcontrol",
  "contentControlType":        "richText",    // "richText" | "plainText" | "date" | "comboBox" | "picture"
  "contentControlTitle":       "Clause Body",
  "contentControlTag":         "clause-body",
  "contentControlPlaceholder": "Enter clause text here…" }`}</Code>

            <H3>Auto-Hyphenation</H3>
            <p>Set <code className="docs-inline-code">autoHyphenation: true</code> on any text or richtext element (Inspector → Word / DOCX section). When any element opts in, <code className="docs-inline-code">{'<w:autoHyphenation>'}</code> is also written to the document-level settings.</p>
          </section>

          {/* ── JSON Schema ──────────────────────────────────────────────── */}
          <section id="json-schema" className="docs-section">
            <H2 id="json-schema">JSON Schema</H2>
            <p>Exporting a document from the editor produces a single JSON file. This is the canonical data format consumed by the PVADE Web API to generate PDF output.</p>

            <H3>Full template structure</H3>
            <Code lang="json">{`{
  "id":          "invoice-freelancer",
  "name":        "Freelancer Invoice",
  "category":    "invoice",
  "description": "Minimal hourly invoice",
  "pages": [
    {
      "id": "page-1",
      "elements": [ /* SimpleElement[] — see Elements Reference */ ]
    },
    {
      "id": "page-2",
      "elements": []
    }
  ],
  "sharedElements": [
    /* Elements placed here appear on every page (e.g. header/footer) */
  ],
  "pageSettings": {
    "width":       595,            // A4 width in points (1 pt = 1/72 inch)
    "height":      842,            // A4 height in points
    "unit":        "pt",
    "orientation": "portrait",
    "backgroundColor": "#ffffff",
    "backgroundImage": null,
    "margins": { "top": 48, "right": 48, "bottom": 48, "left": 48 },
    "metadata": {
      "title": "My Document", "author": "Jane Smith",
      "subject": "", "keywords": ""
    },
    "namedStyles":       [],       // NamedStyleDto[] — see Word / DOCX Features
    "customProperties":  [],       // CustomDocumentPropertyDto[]
    "trackChanges":      false,    // enables revision wrapping in DOCX
    "protection": {
      "enabled":      false,
      "mode":         "readOnly", // "readOnly"|"comments"|"trackedChanges"|"formFields"
      "passwordHash": ""
    }
  },
  "data": {}                       // sample binding data; stored as extension data
}`}</Code>

            <H3>Page settings reference</H3>
            <div className="docs-prop-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Property</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
                <tbody>
                  {[
                    ['width', 'number', '595', 'Page width in points. 595 = A4, 612 = US Letter'],
                    ['height', 'number', '842', 'Page height in points. 842 = A4, 792 = US Letter'],
                    ['unit', 'string', '"pt"', 'Document unit: px, pt, mm, cm or in; use the matching coordinate conventions'],
                    ['backgroundColor', 'string?', '"#ffffff"', 'Page background colour (hex)'],
                    ['backgroundImage', 'string?', 'null', 'URL or base64 data URI for a background image'],
                  ].map(([p, t, d, desc]) => (
                    <tr key={p as string}>
                      <td><code className="docs-inline-code">{p}</code></td>
                      <td>{t}</td>
                      <td><code className="docs-inline-code">{d}</code></td>
                      <td>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── C# Models ────────────────────────────────────────────────── */}
          <section id="csharp-models" className="docs-section">
            <H2 id="csharp-models">C# Models</H2>
            <p>Use the actual DTOs from <code>PVAD.Core.Contracts</code>, not copied local model classes. The canonical contract includes pages, elements, layout overrides, guides, layer trees and extension data. Style values use a dictionary; geometry uses floating-point numbers.</p>
            <Code lang="csharp">{`using PVAD.Core.Contracts;
using System.Text.Json;

var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var design = JsonSerializer.Deserialize<DesignExportDto>(json, options)
    ?? throw new InvalidOperationException("Invalid design JSON");
// PageDto, ElementDto and PageSettingsDto are supplied by PVAD.Core.
// Deserialization does not replace server-side validation or grant processing rights.`}</Code>
          </section>

          {/* ── C# Code Examples ─────────────────────────────────────────── */}
          <section id="csharp-examples" className="docs-section">
            <H2 id="csharp-examples">C# Code Examples</H2>

            <p>These examples use <code>PVAD.Core.Contracts</code> from the matching PVAD.Core package. A native PVADP project is a package, not a JSON file: use the Designer project-opening workflow for it. Server rendering requires the configured host, the caller’s authorized account context and the host’s active product license.</p>
            <H3>Deserializing an exported JSON file</H3>
            <Code lang="csharp">{`using PVAD.Core.Contracts;
using System.Text.Json;

var json = await File.ReadAllTextAsync("invoice.json");
var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var imported = JsonSerializer.Deserialize<DesignExportDto>(json, options)
    ?? throw new InvalidOperationException("Invalid design JSON");
if (imported.Pages.Count == 0)
    throw new InvalidOperationException("The design has no pages");
Console.WriteLine($"Pages: {imported.Pages.Count}");`}</Code>

            <H3>Building a template programmatically</H3>
            <Code lang="csharp">{`var template = new DesignExportDto
{
    Id = "invoice-001", Name = "My Invoice", Category = "invoice",
    PageSettings = new PageSettingsDto { Width = 595, Height = 842, Unit = "pt" },
    Pages = new List<PageDto>
    {
        new PageDto
        {
            Id = "page-1",
            Elements = new List<ElementDto>
            {
                new ElementDto
                {
                    Id = "title-1", Type = "text", X = 72, Y = 72,
                    Width = 360, Height = 48, Content = "INVOICE",
                    Style = new Dictionary<string, object>
                    {
                        ["fontSize"] = 28, ["color"] = "#1d6fff",
                        ["fontWeight"] = "bold"
                    }
                }
            }
        }
    }
};`}</Code>

            <H3>Serializing back to JSON</H3>
            <Code lang="csharp">{`var exportOptions = new JsonSerializerOptions(JsonSerializerDefaults.Web)
{
    WriteIndented = true
};
var exportedJson = JsonSerializer.Serialize(template, exportOptions);
await File.WriteAllTextAsync("output.json", exportedJson);`}</Code>

            <H3>Rendering to PDF via PVADE Web API</H3>
            <p>The helper accepts an HttpClient already configured for the deployed API origin and its supported authentication. It does not create a login session. A stored template ID belongs in the query string; the body contains only the data payload. For an unsaved design, use the direct-design request in REST API instead.</p>
            <Code lang="csharp">{`static async Task<byte[]> RenderStoredTemplateAsync(
    HttpClient authenticatedClient, string templateId, object data,
    CancellationToken cancellationToken = default)
{
    var path = "/api/pvad/templates/render?templateId="
        + Uri.EscapeDataString(templateId);
    using var content = new StringContent(
        JsonSerializer.Serialize(data, new JsonSerializerOptions(JsonSerializerDefaults.Web)),
        System.Text.Encoding.UTF8, "application/json");
    using var response = await authenticatedClient.PostAsync(path, content, cancellationToken);
    response.EnsureSuccessStatusCode();
    return await response.Content.ReadAsByteArrayAsync(cancellationToken);
}`}</Code>

            <H3>Iterating elements by type</H3>
            <Code lang="csharp">{`var textElements = template.Pages.SelectMany(p => p.Elements)
    .Concat(template.SharedElements).Where(e => e.Type == "text").ToList();
var requiredFields = template.Pages.SelectMany(p => p.Elements)
    .Concat(template.SharedElements)
    .Where(e => (e.Type is "field" or "checkbox") && e.Required == true)
    .Select(e => e.FieldName).ToList();
foreach (var element in textElements)
    element.Content = element.Content?.Replace("{{client}}", "Acme GmbH");`}</Code>
          </section>

          {/* ── JSON → C# Mapping ────────────────────────────────────────── */}
          <section id="json-to-csharp" className="docs-section">
            <H2 id="json-to-csharp">JSON → C# Mapping</H2>
            <p>The table below shows how each JSON property name maps to its C# counterpart. <code className="docs-inline-code">System.Text.Json</code> with <code className="docs-inline-code">PropertyNameCaseInsensitive = true</code> handles the camelCase ↔ PascalCase conversion automatically.</p>

            <div className="docs-prop-table-wrap">
              <table className="docs-elem-table">
                <thead>
                  <tr><th>JSON (camelCase)</th><th>C# (PascalCase)</th><th>Type</th><th>Notes</th></tr>
                </thead>
                <tbody>
                  {([
                    ['id',                    'Id',                 'string',                  ''],
                    ['name',                  'Name',               'string',                  ''],
                    ['category',              'Category',           'string?',                  ''],
                    ['description',           'Description',        'string?',                  ''],
                    ['pages',                 'Pages',              'List<PageDto>',              ''],
                    ['pages[].id',            'PageDto.Id',            'string',                  ''],
                    ['pages[].elements',      'PageDto.Elements',      'List<ElementDto>',           ''],
                    ['sharedElements',        'SharedElements',     'List<ElementDto>',           'Same DTO type as page elements'],
                    ['pageSettings',          'PageSettings',       'PageSettingsDto?',        ''],
                    ['pageSettings.width',    'PageSettings.Width', 'double',                     '595 = A4'],
                    ['pageSettings.height',   'PageSettings.Height','double',                     '842 = A4'],
                    ['elements[].id',         'ElementDto.Id',         'string',                  ''],
                    ['elements[].type',       'ElementDto.Type',       'string',                  '"text" | "table" | ...'],
                    ['elements[].x',          'ElementDto.X',          'double',                     'Points from left'],
                    ['elements[].y',          'ElementDto.Y',          'double',                     'Points from top'],
                    ['elements[].width',      'ElementDto.Width',      'double',                     ''],
                    ['elements[].height',     'ElementDto.Height',     'double',                     ''],
                    ['elements[].content',    'ElementDto.Content',    'string?',                 'Text/image URL/watermark'],
                    ['elements[].htmlContent','ElementDto.HtmlContent','string?',                 'richtext type only'],
                    ['elements[].style',      'ElementDto.Style',      'Dictionary<string, object>?',           ''],
                    ['elements[].cellData',   'ElementDto.CellData',   'string[][]?',     'table type only'],
                    ['elements[].headerRow',  'ElementDto.HeaderRow',  'bool?',                   'table type only'],
                    ['elements[].qrValue',    'ElementDto.QrValue',    'string?',                 'qrcode type only'],
                    ['elements[].barcodeValue','ElementDto.BarcodeValue','string?',               'barcode type only'],
                    ['elements[].fieldLabel', 'ElementDto.FieldLabel', 'string?',                 'field/checkbox types'],
                    ['elements[].fieldName',  'ElementDto.FieldName',  'string?',                 'Machine-readable key'],
                    ['elements[].required',   'ElementDto.Required',   'bool?',                    ''],
                    ['elements[].chartType',  'ElementDto.ChartType',  'string?',                 '"bar"|"line"|"pie"'],
                    ['elements[].chartData',  'ElementDto.ChartData',  'Dictionary<string, object>?',              ''],
                    ['style.fontSize',        'Style["fontSize"]',  'object',                ''],
                    ['style.color',           'Style["color"]',     'object',             'Hex colour e.g. "#111827"'],
                    ['style.fontWeight',      'Style["fontWeight"]','object',             '"normal" | "bold"'],
                    ['style.backgroundColor', 'Style["backgroundColor"]','object',        ''],
                    ['style.borderWidth',     'Style["borderWidth"]','object',               'Pixels'],
                    ['style.borderColor',     'Style["borderColor"]','object',            ''],
                    ['style.borderRadius',    'Style["borderRadius"]','object',              'Points'],
                    ['style.rows',            'Style["rows"]',      'object',                'table grid rows'],
                    ['style.columns',         'Style["columns"]',   'object',                'table grid columns'],
                  ] as [string, string, string, string][]).map(([json, cs, type, note]) => (
                    <tr key={json}>
                      <td><code className="docs-inline-code">{json}</code></td>
                      <td><code className="docs-inline-code">{cs}</code></td>
                      <td>{type}</td>
                      <td className="docs-note-cell">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p>Style entries are values in a dictionary, not nullable CLR properties on an ElementStyle class. Use the numeric or string values documented in the element reference; deserialized object values can be represented as JsonElement.</p>

            <H3>Preserving canonical JSON contracts</H3>
            <p>The DTOs use System.Text.Json attributes for extension data and null handling. Use the same serializer for roundtrips. A different serializer needs an explicit compatibility adapter and tests; renaming properties alone does not preserve unknown fields or nested values.</p>
            <Code lang="csharp">{`var options = new System.Text.Json.JsonSerializerOptions(
    System.Text.Json.JsonSerializerDefaults.Web);
var design = System.Text.Json.JsonSerializer.Deserialize<
    PVAD.Core.Contracts.DesignExportDto>(json, options)
    ?? throw new InvalidOperationException("Invalid design JSON");
var output = System.Text.Json.JsonSerializer.Serialize(design, options);`}</Code>
            <p><strong>Read-only view versus Code workspace:</strong> the visual Designer code view displays JSON and C# but does not edit sources. Use its explicit editing action after successful visual saving to open the saved document’s Code workspace. JSON, C# Model, C# PDF and FromBase64String have independent drafts. Switching tabs does not convert them; code autosave stores only the active language, without applying it to Designer.</p>
            <p><strong>Convert deliberately:</strong> validate or run the source, select the target, inspect diagnostics and accept the generated target draft. documentFidelity describes document preservation; sourcePreservation independently describes preserved, regenerated or lost source structure. An exact document can still lose handwritten comments, variables or control flow. JSON previews directly; changed C# or FromBase64String requires Run again. Results are tied to the exact source that produced them.</p>
            <p><strong>Review before applying:</strong> let visual autosave finish, compare with the current saved template, inspect both full documents and their revisions, then explicitly confirm replacement or cancel. This is not an automatic merge. A successful apply updates template and workspace together. HTTP 409 or a changed execution result invalidates the review; preserve local source before reloading and compare again. Other language drafts are not regenerated by the comparison.</p>
          </section>

          {/* ── REST API ─────────────────────────────────────────────────── */}
          <section id="rest-api" className="docs-section">
            <H2 id="rest-api">REST API</H2>
            <p>Use your configured API origin. The host shown in examples is a placeholder, not a deployed service. The current OpenAPI document is available at <code>/openapi/v1.json</code> when enabled by the deployment. Product endpoints below use the controller-declared <code>/api/pvad/</code> prefix; Designer and job APIs use their versioned routes.</p>

            <H3>All endpoints</H3>
            <div className="docs-endpoint-grid">
              {[
                { method: 'POST', path: '/api/pvad/export',                     desc: 'Export a design to any format. Query: ?format=pdf (required). Body: the raw DesignExportDto, without a design/format/data wrapper. Format key: pdf | word | odt | excel | html | csv | md | png | jpeg | tiff.' },
                { method: 'POST', path: '/api/pvad/export/multilanguage',        desc: 'Export one document per active language, usually returned as a ZIP when multiple languages are selected.' },
                { method: 'GET',  path: '/api/pvad/export/formats',             desc: 'List supported export formats and their capabilities.' },
                { method: 'POST', path: '/api/pvad/document/find-replace',      desc: 'Find and replace text across all elements. Body: { design, find, replace, caseSensitive, wholeWord, useRegex }.' },
                { method: 'POST', path: '/api/pvad/document/clone',             desc: 'Deep-clone a design with new IDs. Body: { design, newName? }.' },
                { method: 'POST', path: '/api/pvad/document/extract-pages',     desc: 'Extract a page subset. Body: { design, pageNumbers: number[], newName? }.' },
                { method: 'POST', path: '/api/pvad/document/sign-docx',         desc: 'Apply X.509 digital signature to a DOCX. Multipart: docx file + certificate PFX + optional password. Returns signed DOCX.' },
                { method: 'POST', path: '/api/pvad/document/convert-image-to-pdf', desc: 'Convert a raster image to PDF, optionally with OCR/debug parameters. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-pdf-engine', desc: 'Import PDF through the PVADE importer facade → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/debug-pdf-engine',  desc: 'Return PDF importer diagnostics/debug output for a PDF upload.' },
                { method: 'POST', path: '/api/pvad/document/import-docx',       desc: 'Import DOCX → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-doc',        desc: 'Import Word 97-2003 .doc → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-odt',        desc: 'Import ODT → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-image',      desc: 'Import raster image (PNG, JPG, GIF, WebP, BMP, TIFF) → DesignExportDto. Creates a single-page design with the image filling the page.' },
                { method: 'POST', path: '/api/pvad/document/import-svg',        desc: 'Import SVG → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-pptx',       desc: 'Import PowerPoint .pptx → DesignExportDto. Multipart file upload.' },
                { method: 'POST', path: '/api/pvad/document/import-image-analysis', desc: 'Import raster image through the deterministic image-analysis pipeline → DesignExportDto plus optional diagnostics.' },
                { method: 'GET',  path: '/api/pvad/migration/frameworks',       desc: 'List supported PDF code migration frameworks and their status.' },
                { method: 'POST', path: '/api/pvad/migration/convert',          desc: 'Convert vendor PDF-generation C# source to PVAD PDF C# with diagnostics.' },
                { method: 'POST', path: '/api/pvad/migration/report-to-design', desc: 'Convert XtraReport/REPX/RDL/RPX style report sources to editable DesignExportDto.' },
                { method: 'POST', path: '/api/pvad/migration/preview',          desc: 'Render migrated PVAD PDF code to a PDF preview.' },
                { method: 'POST', path: '/api/pvad/templates/render',           desc: 'Query: ?templateId=...; body: the data object. Requires an authorized caller and an accessible stored template.' },
                { method: 'POST', path: '/api/pvad/templates/render/async',     desc: 'Body: { templateId, payload, templateVersion?, languages? }. Returns 202 and a job ID; poll the versioned job endpoint.' },
                { method: 'POST', path: '/api/pvad/templates/render-design',    desc: 'Render a raw DesignExportDto to PDF.' },
                { method: 'POST', path: '/api/pvad/templates',                  desc: 'Create and persist a template.' },
                { method: 'GET',  path: '/api/pvad/templates/{id}',             desc: 'Retrieve a template by ID.' },
                { method: 'PUT',  path: '/api/pvad/templates/{id}',             desc: 'Update an existing template.' },
                { method: 'POST', path: '/api/pvad/templates/validate',         desc: 'Validate a template without rendering.' },
                { method: 'POST', path: '/api/pvad/templates/csharp-code-to-pdf',  desc: 'Deprecated compatibility endpoint. Requires a Designer cookie session and CSRF; prefer the saved-template Code Workspace execute action.' },
                { method: 'POST', path: '/api/pvad/templates/csharp-to-json',       desc: 'Deprecated compatibility endpoint for C# Model execution; requires a Designer cookie session and CSRF.' },
                { method: 'POST', path: '/api/pvad/templates/csharp-code-to-json',  desc: 'Deprecated compatibility endpoint for C# PDF execution; requires a Designer cookie session and CSRF.' },
              ].map(ep => (
                <div className="docs-endpoint-card" key={ep.path + ep.method}>
                  <span className={`docs-method docs-method--${ep.method.toLowerCase()}`}>{ep.method}</span>
                  <code className="docs-inline-code docs-endpoint-path">{ep.path}</code>
                  <p>{ep.desc}</p>
                </div>
              ))}
            </div>

            <p>This overview is a selected route list, not the complete OpenAPI contract. The older <code>/api/pvad/migration/*</code> routes are compatibility routes; new integrations should use the versioned migration catalog and provider endpoints. The three older C# execution routes are also deprecated. Current saved-template editing and code execution use <code>/api/pvad/v1/designer/templates</code> and <code>/api/pvad/v1/designer/templates/{'{templateId}'}/code-workspace</code>, with endpoint-specific permissions and revision checks.</p>

            <H3>POST /api/pvad/templates/render-design</H3>
            <Code lang="http">{`POST /api/pvad/templates/render-design
Content-Type: application/json
Accept: application/pdf

{
  "id": "invoice-freelancer",
  "name": "Freelancer Invoice",
  "category": "invoice",
  "pages": [
    {
      "id": "page-1",
      "elements": [
        {
          "id": "title-1",
          "type": "text",
          "x": 72, "y": 72, "width": 360, "height": 48,
          "content": "INVOICE",
          "style": { "fontSize": 28, "color": "#1d6fff", "fontWeight": "bold" }
        }
      ]
    }
  ],
  "sharedElements": [],
  "pageSettings": { "width": 595, "height": 842, "unit": "pt" }
}

──────────────────────────────────────────────────────
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="invoice-freelancer.pdf"

[binary PDF content]`}</Code>

            <H3>Error responses</H3>
            <p>Check HTTP status before reading a response as a file. Handle 400 for invalid input, 401/403 for authentication or access, 404 for inaccessible or missing resources, 409 for revision conflicts and 415 for unsupported formats where applicable. A code-worker or render failure is not a PDF response. Error bodies vary by endpoint: inspect Content-Type and available code, title, detail or error fields; do not assume every endpoint has the same ProblemDetails shape or display internal exception details.</p>

            <H3>Use the configured API host</H3>
            <p>Run the existing Web API host rather than copying a minimal Program.cs that omits its authentication, tenant, policy, licensing and worker configuration. Use the repository’s local setup and the selected launch profile; ports and enabled services are configuration-dependent. Production hosting and signing-key provisioning are separate deployment decisions.</p>
            <Code lang="shell">{`dotnet run --project PVAD.WebApi/PVAD.WebApi.csproj --launch-profile http`}</Code>

            <H3>Browser session request</H3>
            <p>This example runs within a signed-in, same-origin Designer session. The CSRF endpoint returns a request token; it does not sign in the user. Mutating browser requests carry the session cookies, application header and CSRF token. A service-account token is not a substitute for a Designer cookie on endpoints that explicitly require that scheme. Check the endpoint’s authentication and scope requirements before using a server-side client.</p>
            <Code lang="javascript">{`async function renderDesignInDesigner(design) {
  const tokenResponse = await fetch('/api/pvad/v1/auth/csrf', {
    credentials: 'same-origin', headers: { 'X-PVAD-Application': 'designer' }
  });
  if (!tokenResponse.ok) throw new Error('Session or CSRF request failed');
  const { token } = await tokenResponse.json();
  if (typeof token !== 'string' || !token.trim()) throw new Error('Missing CSRF token');
  const response = await fetch('/api/pvad/templates/render-design', {
    method: 'POST', credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json', 'Accept': 'application/pdf',
      'X-PVAD-Application': 'designer', 'X-PVAD-CSRF': token
    },
    body: JSON.stringify(design)
  });
  if (!response.ok) throw new Error('Rendering failed: HTTP ' + response.status);
  if (!response.headers.get('Content-Type')?.toLowerCase().startsWith('application/pdf'))
    throw new Error('Expected a PDF response');
  return response.blob();
}`}</Code>

            <div className="docs-section-end">
              <p>Need more help? Open a template in the editor, export the JSON, and use it as the starting point for your own integration.</p>
              <div className="docs-end-actions">
                <button className="tpl-use-button" style={{ width: 'auto', padding: '0 24px' }} onClick={() => navigate('/template')}>
                  Browse templates <FiChevronRight size={16} />
                </button>
                <button className="pdf-outline-button" onClick={() => navigate('/')}>
                  Go to home
                </button>
              </div>
            </div>
          </section>

          {/* ── AI & Codegen ────────────────────────────────────────────── */}
          <section id="ai-codegen" className="docs-section">
            <H2 id="ai-codegen">AI &amp; Codegen</H2>
            <p>An AI agent can generate documents in two ways. Pick the surface that fits the task, generate, validate, then render.</p>

            <H3>Two generation targets</H3>
            <ul className="docs-steps">
              <li><strong>Declarative design JSON</strong> (<code className="docs-inline-code">DesignExportDto</code>) — describe pages + elements, POST to the render/export API. Best for templates and data-driven documents.</li>
              <li><strong>Imperative C# code</strong> (PVADP API, with legacy <code className="docs-inline-code">PVAD.Pdf</code> compatibility) — <code className="docs-inline-code">new PdfDocument()</code> → <code className="docs-inline-code">page.DrawText(...)</code> → <code className="docs-inline-code">ToBytes()</code>. Best for programmatic generation and SDK migrations.</li>
            </ul>

            <H3>Generate → validate → render</H3>
            <ol className="docs-steps">
              <li>Generate a <code className="docs-inline-code">DesignExportDto</code> (or PVAD PDF C#). Use the per-element catalog above for the exact properties.</li>
              <li>Validate the JSON against <code className="docs-inline-code">docs/schema/design-export.schema.json</code> (required: <code className="docs-inline-code">id</code>, <code className="docs-inline-code">name</code>, <code className="docs-inline-code">pages</code>; each element needs <code className="docs-inline-code">id</code>, <code className="docs-inline-code">type</code>, <code className="docs-inline-code">x</code>, <code className="docs-inline-code">y</code>, <code className="docs-inline-code">width</code>, <code className="docs-inline-code">height</code>).</li>
              <li>Render: <code className="docs-inline-code">POST /api/pvad/templates/render-design</code> (raw design → PDF) or <code className="docs-inline-code">POST /api/pvad/export</code> (query <code>format=pdf</code>; raw design body). For C#, use the saved-template Code Workspace execute action. The older C# template endpoints are deprecated compatibility routes and require a Designer session with CSRF.</li>
            </ol>

            <H3>Machine-readable resources</H3>
            <ul className="docs-steps">
              <li><code className="docs-inline-code">llms.txt</code> / <code className="docs-inline-code">llms-full.txt</code> (repo root) — capability map + every element with properties and examples for both surfaces.</li>
              <li><code className="docs-inline-code">docs/schema/design-export.schema.json</code> — JSON Schema for design validation.</li>
              <li><code className="docs-inline-code">docs/schema/openapi.json</code> — the full HTTP API.</li>
              <li><code className="docs-inline-code">pvad-designer/src/docs/elementCatalog.ts</code> — the shared element catalog; generated contracts and published snapshots require their own checks.</li>
            </ul>
            <div className="docs-callout docs-callout--tip">
              <strong>MCP:</strong> a Model Context Protocol server (<code className="docs-inline-code">tools/PVAD.Mcp</code>) exposes these as tools/resources — <code className="docs-inline-code">list_elements</code>, <code className="docs-inline-code">get_element_schema</code>, <code className="docs-inline-code">get_example</code>, <code className="docs-inline-code">validate_design</code>, <code className="docs-inline-code">render_preview</code> — so an agent can query and verify without scraping docs.
            </div>
          </section>

          {/* ── Spreadsheets ────────────────────────────────────────────── */}
          <section id="spreadsheets" className="docs-section">
            <H2 id="spreadsheets">Spreadsheets</H2>
            <p>PVADE includes an Excel-like <strong>Spreadsheet Editor</strong> at <code className="docs-inline-code">/spreadsheet</code> — a separate surface from the document designer, with live formulas, multiple sheets, cell styling, and <code className="docs-inline-code">.xlsx</code> round-trips.</p>

            <H3>Formulas</H3>
            <p>Type a value, or a formula starting with <code className="docs-inline-code">=</code> using standard A1 references — e.g. <code className="docs-inline-code">=SUM(A1:A10)</code>, <code className="docs-inline-code">=IF(B2&gt;0, B2*1.2, 0)</code>. Recalculation is powered by HyperFormula (supported functions and dependency-graph recalculation); edits update dependents live. The formula bar shows the active cell's source; the grid shows the computed result.</p>

            <H3>Import &amp; Export</H3>
            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Format</th><th>Import</th><th>Export</th><th>Notes</th></tr></thead>
                <tbody>
                  <tr><td><code className="docs-inline-code">.xlsx</code></td><td style={{ textAlign: 'center' }}>✅</td><td style={{ textAlign: 'center' }}>✅</td><td>Supported formulas, types, number formats, styles and merges; review roundtrip differences (ClosedXML).</td></tr>
                  <tr><td><code className="docs-inline-code">.csv</code></td><td style={{ textAlign: 'center' }}>✅</td><td style={{ textAlign: 'center' }}>✅</td><td>Plain values; export writes the computed values (RFC 4180 quoting).</td></tr>
                  <tr><td><code className="docs-inline-code">.json</code></td><td style={{ textAlign: 'center' }}>✅</td><td style={{ textAlign: 'center' }}>✅</td><td>Technical workbook JSON; distinct from a native .pvads project package. Account rights still apply.</td></tr>
                </tbody>
              </table>
            </div>
            <p>Use the Spreadsheet import/export actions for supported source and output formats. Native <code>.pvads</code> projects use the separate project-opening and saving actions; they are not JSON files. Format availability depends on account rights and implementation. <code className="docs-inline-code">.ods</code> is not yet supported.</p>

            <H3>Backend API &amp; model</H3>
            <p>The following are technical API contracts, not account grants. XLS remains deferred for both account types; an existing backend path does not change that policy. CSV/TSV output and JSON export have their own account decisions.</p>
            <ul className="docs-steps">
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/export?format=xlsx|xls|csv|tsv&amp;recalculate=</code> — a <code className="docs-inline-code">SpreadsheetDto</code> workbook → <code className="docs-inline-code">.xlsx</code> (real A1 formulas), legacy <code className="docs-inline-code">.xls</code> (NPOI), or CSV/TSV.</li>
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/import</code> — multipart <code className="docs-inline-code">.xlsx</code> / <code className="docs-inline-code">.xls</code> / <code className="docs-inline-code">.csv</code> / <code className="docs-inline-code">.tsv</code> → <code className="docs-inline-code">SpreadsheetDto</code> (dispatched by extension; preserves formulas + cached values, types, styles, merges).</li>
            </ul>
            <H3>Backend engine (server-side)</H3>
            <p>The backend is authoritative for headless/API callers — it no longer just stores formula strings:</p>
            <ul className="docs-steps">
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/calculate</code> — evaluates formulas server-side (ClosedXML) and writes each computed value back into the model. Chained dependencies resolve; unsupported functions degrade to <code className="docs-inline-code">#ERROR</code>.</li>
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/render?format=pdf|html|png|jpeg</code> — renders a sheet as a gridlined document (PDF via the PVAD PDF renderer; html/png/jpeg via the standard exporters).</li>
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/sort</code> and <code className="docs-inline-code">/find-replace</code> — sort a range by a key column; find/replace across text + formula cells.</li>
              <li><code className="docs-inline-code">POST /api/pvad/spreadsheet/from-data</code> and <code className="docs-inline-code">/fill</code> — build a workbook from JSON rows (DataTable), or fill a template's <code className="docs-inline-code">{'{{token}}'}</code> placeholders from a data object.</li>
            </ul>
            <p>Supported <code className="docs-inline-code">.xlsx</code> features include page setup, sheet protection, auto-filter, row/column grouping, cell comments/hyperlinks, conditional formatting and data validation. Inspect imported diagnostics and the exported file instead of assuming every source workbook feature survives.</p>
            <p>The model (<code className="docs-inline-code">src/Core/PVAD.Core/Contracts/SpreadsheetDto.cs</code>) is a workbook of sheets of sparse typed cells (<code className="docs-inline-code">number</code>/<code className="docs-inline-code">text</code>/<code className="docs-inline-code">boolean</code>/<code className="docs-inline-code">date</code>/<code className="docs-inline-code">formula</code>) with number formats, styles, merges, frozen panes, and defined names — exported/imported by <code className="docs-inline-code">PVAD.Infrastructure.Spreadsheet</code>.</p>

            <H3>Workbook JSON (canonical format)</H3>
            <p><strong>Workbook JSON</strong> serializes the canonical spreadsheet data model and is separate from the native <code>.pvads</code> project package. It is the camelCase serialization of <code className="docs-inline-code">SpreadsheetDto</code> used by workbook-based endpoints and the editor’s technical JSON export. Other endpoints can require operation-specific wrappers. It is versioned (<code className="docs-inline-code">schemaVersion</code>, currently <code className="docs-inline-code">"1.0"</code>) and carries an optional <code className="docs-inline-code">$schema</code> URL. A published JSON Schema lives at <code className="docs-inline-code">docs/schema/pvad-workbook.schema.json</code> for editor/tooling validation.</p>
            <p>The canonical model carries typed values, formulas and cached values, styles, merges and supported workbook settings. Check the actual roundtrip and import diagnostics; this is not a guarantee of preserving every feature of arbitrary Excel files or a replacement for a portable project package.</p>
            <div className="docs-callout docs-callout--tip">
              <strong>Note:</strong> a workbook (spreadsheet) contains multiple <em>sheets</em>. Live editing recalculates client-side (HyperFormula, GPLv3-or-commercial); for headless/API callers <code className="docs-inline-code">/calculate</code> recomputes server-side (ClosedXML). Charts and pivot tables are not yet supported.
            </div>
          </section>

          {/* ── Documentation Map ───────────────────────────────────────── */}
          <section id="documentation-map" className="docs-section">
            <H2 id="documentation-map">Documentation Map</H2>
            <p>The in-app docs cover daily product usage. For architecture, extension points, tests, and roadmap details, use the repository documentation below.</p>

            <div className="docs-elem-table-wrap">
              <table className="docs-elem-table">
                <thead><tr><th>Topic</th><th>Document</th><th>Use it for</th></tr></thead>
                <tbody>
                  {([
                    ['Architecture', 'ARCHITECTURE.md', 'Project boundaries, dependency direction, importer/migration layers'],
                    ['Project inventory', 'PROJECT_SUMMARY.md', 'Current project groups, endpoints, feature inventory, and test groups'],
                    ['Extension patterns', 'CONTRIBUTING_RENDERERS.md', 'Adding renderers, file importers, migration providers, report converters, and document operations'],
                    ['Testing', 'TESTING.md', 'Test project matrix, commands, CI expectations, and snapshot workflow'],
                    ['PDF engine API', 'docs/README.md', 'PVAD PDF usage, options, layout helpers, encryption, forms, diagnostics'],
                    ['PDF trust examples', 'docs/guides/PVAD.Pdf-Trust-Generator-Examples.md', 'Generation, signatures, encryption and compliance examples with their limits'],
                    ['Native projects', 'docs/native-designer-project-formats.md', 'Portable PVADP and PVADS project contracts and opening workflow'],
                    ['Code workspace', 'docs/code-designer-workspace.md', 'Independent drafts, conversion fidelity, comparison and reviewed application'],
                    ['Native licensing', 'docs/native-library-licensing.md', 'Activation, term, offline boundaries and renewal'],
                    ['Migration coverage', 'docs/guides/PVAD.Unified-Migration-Provider-Coverage.md', 'Provider coverage and limitations; approval remains separate'],
                  ] as [string,string,string][]).map(([topic, doc, use]) => (
                    <tr key={doc}>
                      <td>{topic}</td>
                      <td><code className="docs-inline-code">{doc}</code></td>
                      <td>{use}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p><strong>Native license contract:</strong> the free native license lasts three calendar months with zero grace at signed expiry. Native signature and term verification can run offline; issuance and renewal require the online account service. Pending issuance is not an active license. Renewal does not widen feature or provider rights. Manufacturer signing keys are distinct from personal PDF certificates. This contract does not make the web Designer offline-capable or set a future paid-launch date.</p>
          </section>

    </>
  );
  const section = Children.toArray(references.props.children).find(child => isValidElement<{ id?: string }>(child) && child.props.id === id);
  return isValidElement<{ id?: string; className?: string }>(section)
    ? cloneElement(section, { id: undefined, className: 'docs-reference-body' }) : null;
};

export default DocumentationReference;
