// Wave 3 of Try PVADE (checklists/Try-PVADE-Alle-Produktbereiche.md, W6–W8, W17, E5-2-1 to E5-2-8): spreadsheet results,
// code and report migration, PDF import and the Designer handoff. Every file and report was made when the site was
// built (tools/demo-samples/PVAD.DemoWave3); the browser only shows them.
import { appendCampaignParams } from '../../../shared/campaignAttribution.js';
import { icon } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import { codeBlock } from './common.js';
import { escapeHtml as e, samplePath } from './invoiceModel.js';
import { diagnostics, docLink, download, fileBlock } from './taskDemos.js';
import { createTaskWorkspace, labelBadge, loadReport, reportRow } from './taskWorkspace.js';

const severity = (value) => ({ Warning: 'warn', Error: 'bad' }[value] ?? 'info');
const apiCode = (file, output) => `<p class="tw-muted">The same step through the PVADE API. Endpoint and options come from the API reference.</p>
  ${codeBlock(`curl -X POST "[API ENDPOINT]" \\\n  -H "[AUTH HEADER]" \\\n  -F "file=@${file}" \\\n  -o ${output}`)}`;

// ---------------------------------------------------------------- Spreadsheet results (W6, E5-2-2, E5-2-3)
let showFormulas = true;
const columnName = (index) => String.fromCharCode(65 + index);

/** The sheet as calculated when the site was built; formula cells are marked and can show their formula. */
export function renderSheet(report, formulas = showFormulas) {
  const head = `<tr><th scope="col"><span class="dm-visually-hidden">Row</span></th>${report.grid[0].map((_, col) => `<th scope="col">${columnName(col)}</th>`).join('')}</tr>`;
  const rows = report.grid.map((row, index) => `<tr><th scope="row">${index + 1}</th>${row.map((cell) => {
    const classes = [cell.formula ? 'tw-sheet__formula' : '', cell.number ? 'tw-sheet__number' : ''].filter(Boolean).join(' ');
    const text = cell.formula && formulas ? `<code>${e(cell.formula)}</code>` : e(cell.text);
    return `<td${classes ? ` class="${classes}"` : ''}${cell.formula ? ` title="${e(cell.formula)} = ${e(cell.text)}"` : ''}>${text}</td>`;
  }).join('')}</tr>`).join('');
  return `
    <div class="tw-sheet" tabindex="0" role="region" aria-label="Sheet ${e(report.sheet)}">
      <table${report.rows > report.grid.length ? ' data-partial' : ''}><caption class="dm-visually-hidden">${e(report.name)}, sheet ${e(report.sheet)}${formulas ? ', formulas shown' : ''}</caption>${head}${rows}</table>
    </div>
    ${report.rows > report.grid.length ? `<p class="tw-muted">Rows 1–${report.grid.length} of ${report.rows}. The PDF shows every row.</p>` : ''}
    <p class="tw-muted">Shaded cells hold formulas. ${formulas ? 'Switch off “Show formulas” to see the calculated values.' : 'Switch on “Show formulas” to see how they are calculated.'}</p>`;
}

export const spreadsheetDemo = createTaskWorkspace({
  id: 'spreadsheet', route: 'try/spreadsheet', title: 'Spreadsheet results', crumb: 'Spreadsheet results',
  lede: 'A workbook calculated by PVADE, shown as sheet, PDF and image, and saved as XLSX. Expected result: the same totals in every format.',
  label: 'Calculated by PVADE when this page was built', reportTitle: 'Calculation', optionLegend: 'Workbook',
  options: [
    { value: 'budget', label: 'Quarterly budget', text: 'Four quarters with row and column totals, thousands separators', file: 'budget.pdf', report: 'budget.report.json', excerpt: 'budget', name: 'Quarterly budget' },
    { value: 'price-list', label: 'Price list with VAT', text: 'Net, 19 % VAT and gross with two decimals', file: 'price-list.pdf', report: 'price-list.report.json', excerpt: 'pricelist', name: 'Price list with VAT' },
    { value: 'order-lines', label: 'Long order list', text: '120 lines over several PDF pages, header on every page', file: 'order-lines.pdf', report: 'order-lines.report.json', excerpt: 'orderlines', name: 'Long order list' },
  ],
  viewToggle: { label: 'Show', options: [['sheet', 'Sheet'], ['pdf', 'PDF'], ['image', 'Image']] },
  customStage: (state) => state.view !== 'pdf',
  renderStage: (state, option, report) => (state.view === 'image'
    ? `<img class="tw-stage-image" src="${samplePath}${option.value}.image.png" alt="${e(option.name)} as an image made by PVADE: ${e(report.grid.map((row) => row.map((cell) => cell.text).join(' ')).join(', '))}" width="1239" height="1754">`
    : renderSheet(report)),
  steps: [['formulas', 'Switch “Show formulas” off and on'], ['view:pdf', 'Open the PDF'], ['option:price-list', 'Switch to the price list'], ['download', 'Download the XLSX and open it in a spreadsheet program']],
  extraInput: () => `
    <section class="tw-card">
      <label class="tw-check"><input type="checkbox" data-sheet-formulas${showFormulas ? ' checked' : ''}> Show formulas</label>
      <p class="tw-muted">Synthetic data, calculated when this page was built. This page has no upload.</p>
    </section>`,
  bindExtra: (root, { signal, state, option, progress }) => {
    root.addEventListener('change', async (event) => {
      if (!event.target.matches('[data-sheet-formulas]')) return;
      showFormulas = event.target.checked;
      progress('formulas');
      const host = root.querySelector('[data-task-stage]');
      const report = await loadReport(option().report);
      if (host && report && state().view === 'sheet') host.innerHTML = renderSheet(report);
    }, { signal });
  },
  renderReport: (report) => {
    const totals = report.totals.filter((item) => item.cell.slice(1) === String(report.rows))
      .map((item) => [report.grid[0][item.cell.charCodeAt(0) - 65]?.text ?? item.cell, item.value]);
    const format = report.grid.flat().find((cell) => cell.format)?.format ?? '';
    return `
      <ul class="tw-report__list">
        ${reportRow('ok', `${report.formulas} formulas calculated`, `${totals.map(([title, value]) => `${e(title)} ${e(value)}`).join(' · ')}.`)}
        ${reportRow('ok', 'XLSX keeps the calculated values', 'Programs that do not recalculate on opening show the same totals.')}
        ${reportRow('ok', 'Number formats applied', `Sheet, PDF and image show <code>${e(format)}</code> the same way.`)}
        ${report.pages > 1 ? reportRow('ok', `${report.rows} rows on ${report.pages} PDF pages`, 'The header row repeats on every page; the image shows page 1.') : ''}
      </ul>`;
  },
  code: (option, manifest) => {
    const excerpt = manifest?.wave3?.excerpts?.[option.excerpt];
    return `${excerpt ? `<p class="tw-muted">The method that built this workbook. <code>Header</code> writes the bold first row.</p>${codeBlock(excerpt)}` : '<p class="tw-muted" role="status">Loading the code…</p>'}
      <p class="tw-muted">Save it with <code>workbook.Save("${option.value}.xlsx")</code>. PDF and image: [SDK CALL] or the PVADE API, [API ENDPOINT].</p>`;
  },
  guide: () => `
    <ol class="tw-guide">
      <li>PVADE calculated the formulas when this page was built and wrote the same workbook as XLSX, PDF and image.</li>
      <li>“Show formulas” shows what each shaded cell calculates; switch it off to see the results.</li>
      <li>The XLSX stores the results with the formulas, so programs that do not recalculate show the same totals.</li>
    </ol>
    ${docLink('Guide: spreadsheets')}`,
  data: (option) => `<p class="tw-muted">The workbook as Workbook JSON, the format the PVADE spreadsheet API reads and writes.</p>${fileBlock(`${option.value}.workbook.json`)}`,
  limits: [
    'PDF and image apply simple number formats (decimals, thousands separators, percent); dates and other formats show the plain value.',
    'A long sheet continues on further A4 portrait pages with the header row repeated; wide sheets are not split across pages.',
    'The image shows the first page. The sheet on this page shows the first 30 rows.',
    'Three prepared workbooks; nothing is calculated in your browser and there is no upload.',
  ],
  sampleText: () => 'Made with PVADE when this site was built: XLSX, PDF, image and Workbook JSON from the same workbook.',
  downloads: (option) => `${download(`${option.value}.xlsx`, 'Download XLSX', true)}${download(option.file, 'PDF')}${download(`${option.value}.image.png`, 'Image')}${download(`${option.value}.workbook.json`, 'Workbook JSON')}`,
});

// ---------------------------------------------------------------- Migrate code (W7, W15, E5-2-4)
const migrationOptions = [
  { value: 'itext7', label: 'iText 7 → PVADE PDF', text: 'Order confirmation: three paragraphs and a table', file: 'itext7.after.cs', report: 'itext7.migration.json', before: 'itext7.before.cs', source: 'order-confirmation.itext7.cs' },
  { value: 'aspose-cells', label: 'Aspose.Cells → PVADE Spreadsheet', text: 'Budget sheet with a formula', file: 'aspose-cells.after.cs', report: 'aspose-cells.migration.json', before: 'aspose-cells.before.cs', source: 'budget.aspose-cells.cs' },
];

export const migrateCodeDemo = createTaskWorkspace({
  id: 'migrate-code', route: 'try/migrate-code', title: 'Migrate code', crumb: 'Migrate code',
  lede: 'Short iText 7 and Aspose.Cells examples converted to PVADE. Expected result: converted code and a report of what still needs work.',
  label: 'PVADE migration report – review the code before use', reportTitle: 'Migration report', optionLegend: 'Example',
  options: migrationOptions,
  viewToggle: { label: 'Show', options: [['both', 'Before and after'], ['before', 'Before'], ['after', 'After']] },
  customStage: () => true,
  renderStage: (state, option, report) => `
    <div class="tw-compare">
      ${state.view !== 'after' ? `<figure><figcaption>Before – ${e(report.provider)} <code>${e(report.source)}</code></figcaption>${fileBlock(option.before)}</figure>` : ''}
      ${state.view !== 'before' ? `<figure><figcaption>After – ${e(report.target)}</figcaption>${fileBlock(option.file)}</figure>` : ''}
    </div>`,
  steps: [['view:after', 'Show only the converted code'], ['option:aspose-cells', 'Switch to the Aspose.Cells example'], ['data', 'Open the Data tab for the full report'], ['download', 'Download the converted code']],
  renderReport: (report) => {
    const warnings = report.diagnostics.filter((item) => item.severity !== 'Info');
    return `
      <ul class="tw-report__list">
        ${reportRow(warnings.length ? 'warn' : 'ok', `${report.diagnostics.length} messages: ${warnings.length} to check by hand, ${report.diagnostics.length - warnings.length} notes`)}
        ${warnings.map((item) => reportRow(severity(item.severity), `<code>${e(item.id)}</code> ${e(item.message)}`)).join('')}
      </ul>
      ${diagnostics(report.diagnostics.filter((item) => item.severity === 'Info').map((item) => ({ code: item.id, message: item.message })))}`;
  },
  code: (option) => apiCode(option.source, option.file),
  guide: () => `
    <ol class="tw-guide">
      <li>Pick an example. The original is short synthetic code; PVADE converted it when this page was built.</li>
      <li>The report lists every change. Warnings mark places to finish by hand, such as the iText 7 table.</li>
      <li>The converted code is shown, not run. Build and test it in your project.</li>
    </ol>
    ${docLink('Guide: migrate from other libraries')}`,
  data: (option) => `<p class="tw-muted">The report PVADE wrote for this conversion.</p>${fileBlock(option.report)}`,
  limits: [
    'Tables, images and custom layouts may need manual work; the report names each place.',
    'Paragraph positions are estimated from the font size. Check spacing and page breaks.',
    'The converted code is shown, not run. Build and test it in your project.',
    'Only these two short examples can be picked; nothing is converted in your browser and there is no upload.',
  ],
  sampleText: () => 'Converted by PVADE when this site was built. The converted code is shown, not run.',
  downloads: (option) => `${download(option.file, 'Download converted code', true)}${download(option.before, 'Original')}${download(option.report, 'Report')}`,
});

// ---------------------------------------------------------------- Migrate a report design (W7, E5-2-5)
export const migrateReportDemo = createTaskWorkspace({
  id: 'migrate-report', route: 'try/migrate-report', title: 'Migrate a report design', crumb: 'Migrate a report design',
  lede: 'A JasperReports file converted to a PVADE design. Expected result: the same layout, with data fields as placeholders.',
  label: 'Layout migrated – data fields become placeholders', reportTitle: 'Migration report', optionLegend: 'Report file',
  options: [{ value: 'jasperreports', label: 'booking-summary.jrxml', text: 'JasperReports', file: 'booking-summary.pdf', report: 'booking-summary.report.json', source: 'booking-summary.jrxml' }],
  viewToggle: { label: 'Show', options: [['pdf', 'Result PDF'], ['source', 'Source']] },
  customStage: (state) => state.view === 'source',
  renderStage: (state, option) => `<p class="tw-muted">The supplied JasperReports file <code>${e(option.source)}</code>.</p>${fileBlock(option.source)}`,
  steps: [['search', 'Search the PDF for {{item}}'], ['view:source', 'Compare it with the source file'], ['data', 'Open the design on the Data tab'], ['download', 'Download the design']],
  inputSummary: () => `
    <section class="tw-card" aria-labelledby="tw-report-input">
      <h2 id="tw-report-input">Report file</h2>
      <dl class="tw-facts"><dt>File</dt><dd><code>booking-summary.jrxml</code></dd><dt>Format</dt><dd>JasperReports</dd><dt>Bands</dt><dd>Title, column header, detail</dd></dl>
      <p class="tw-muted">A synthetic report written for this demo, converted when this page was built.</p>
    </section>`,
  renderReport: (report) => `
    <ul class="tw-report__list">
      ${reportRow('ok', `Converted to a ${report.pages}-page design with ${report.elements} elements`)}
      ${reportRow('info', `Data fields became placeholders: ${report.placeholders.map((item) => `<code>${e(item)}</code>`).join(', ')}`, 'The PDF shows the layout; fill the placeholders with your data.')}
    </ul>
    ${diagnostics(report.diagnostics.map((item) => ({ code: item.id, message: item.message })))}`,
  code: (option) => apiCode(option.source, 'booking-summary.design.json'),
  guide: () => `
    <ol class="tw-guide">
      <li>PVADE read the JasperReports file and placed each element on a PVADE page.</li>
      <li>Fields such as <code>$F{item}</code> became placeholders such as <code>{{item}}</code>; the PDF shows them as they are.</li>
      <li>Open the design in the Designer to edit it and connect your data.</li>
    </ol>
    ${docLink('Guide: migrate report designs')}`,
  data: () => '<p class="tw-muted">The PVADE design the conversion made (JSON).</p>' + fileBlock('booking-summary.design.json'),
  limits: [
    'Layout and text are converted; data fields become placeholders such as {{item}}.',
    'Expressions, subreports and charts may need manual work; the report names each place.',
    'One prepared file; nothing is converted in your browser and there is no upload.',
  ],
  sampleText: () => 'Converted by PVADE when this site was built.',
  downloads: (option) => `${download('booking-summary.design.json', 'Download design', true)}${download(option.file, 'PDF')}${download(option.source, 'Source')}`,
});

// ---------------------------------------------------------------- Import a PDF into a design (W7, W17, E5-2-6)
const kind = (type) => (type === 'text' ? 'text' : 'shape');
/** Boxes over a page picture, in percent of the page (the importer measures from the top left in PDF points). */
const boxOverlay = (report) => report.boxes.map((box) => `<span class="tw-box tw-box--${kind(box.type)}" style="left:${(box.x / report.pageWidth * 100).toFixed(2)}%;top:${(box.y / report.pageHeight * 100).toFixed(2)}%;width:${(box.width / report.pageWidth * 100).toFixed(2)}%;height:${(box.height / report.pageHeight * 100).toFixed(2)}%"></span>`).join('');

export const importDemo = createTaskWorkspace({
  id: 'import', route: 'try/import', title: 'Import a PDF into a design', crumb: 'Import a PDF',
  lede: 'See which elements PVADE recognises in a supplied PDF, misses included. Expected result: an editable design that may need fixes.',
  label: 'Recognition preview – text boxes can be too narrow', reportTitle: 'Import report', optionLegend: 'Supplied PDF',
  options: [{ value: 'invoice', label: 'invoice.en.pdf', text: 'The sample invoice', file: 'invoice.imported.pdf', report: 'invoice.imported.report.json' }],
  viewToggle: { label: 'Show', options: [['boxes', 'Detected boxes'], ['rendered', 'Re-rendered'], ['side', 'Side by side']] },
  stageFile: (state, option) => (state.view === 'boxes' ? 'invoice.en.pdf' : option.file),
  outlines: (state, report) => (state.view === 'boxes' && report
    ? report.boxes.map((box) => ({ page: 1, x: box.x, y: report.pageHeight - box.y - box.height, width: box.width, height: box.height, kind: kind(box.type) }))
    : []),
  customStage: (state) => state.view === 'side',
  renderStage: (state, option, report) => `
    <div class="tw-side">
      <figure><div class="tw-boxes"><img src="${samplePath}invoice.en.png" alt="The original invoice with the boxes PVADE detected" width="640" height="906">${boxOverlay(report)}</div><figcaption>Original with detected boxes</figcaption></figure>
      <figure><img src="${samplePath}invoice.imported.png" alt="The invoice drawn again from the imported design" width="640" height="906"><figcaption>Re-rendered from the design</figcaption></figure>
    </div>`,
  steps: [['view:side', 'Compare the original with the re-rendered page'], ['view:rendered', 'Find the lines that wrap in the re-rendered page'], ['data', 'Open the design on the Data tab'], ['download', 'Download the design']],
  inputSummary: () => `
    <section class="tw-card" aria-labelledby="tw-import-input">
      <h2 id="tw-import-input">Supplied PDF</h2>
      <dl class="tw-facts"><dt>File</dt><dd><code>invoice.en.pdf</code></dd><dt>From</dt><dd><a href="#try/invoice">Create an invoice</a></dd></dl>
      <ul class="tw-legend"><li><span class="tw-box tw-box--text" aria-hidden="true"></span> Text box</li><li><span class="tw-box tw-box--shape" aria-hidden="true"></span> Rectangle or shape</li></ul>
      <p class="tw-muted">Imported when this page was built. This page has no upload.</p>
    </section>`,
  renderReport: (report) => {
    const types = report.elementTypes;
    const total = Object.values(types).reduce((sum, count) => sum + count, 0);
    return `
      <ul class="tw-report__list">
        ${reportRow('ok', `${report.pages} page, ${total} elements`, `${types.text ?? 0} text boxes, ${types.rect ?? 0} rectangles, ${types.shape ?? 0} other shapes.`)}
        ${reportRow('warn', 'Some text boxes are too narrow', 'In the re-rendered page, lines such as “Invoice date”, “10115 Berlin”, the customer name and some amounts wrap and overlap.')}
        ${reportRow('info', 'Nothing corrected by hand', 'You see the unedited result of the import.')}
      </ul>
      ${diagnostics(report.diagnostics.map((item) => ({ code: item.id, message: item.message })))}`;
  },
  code: () => apiCode('invoice.en.pdf', 'invoice.design.json'),
  guide: () => `
    <ol class="tw-guide">
      <li>PVADE read the sample invoice and turned its text, lines and areas into design elements.</li>
      <li>“Detected boxes” shows each element over the original; “Re-rendered” draws the page again from the design.</li>
      <li>Where a box is too narrow, the text wraps. Fix it in the Designer after the import.</li>
    </ol>
    ${docLink('Guide: import PDFs')}`,
  data: () => '<p class="tw-muted">The design the import made (JSON), unedited.</p>' + fileBlock('invoice.imported.design.json'),
  limits: [
    'Recognition is a preview: text boxes can be too narrow, so lines wrap and overlap.',
    'What you see here is the unedited result. Nothing is corrected by hand.',
    'Scanned pages have no text to read; see “Convert to PDF” for images.',
  ],
  sampleText: () => 'Imported by PVADE when this site was built.',
  downloads: (option) => `${download('invoice.imported.design.json', 'Download design', true)}${download(option.file, 'Re-rendered PDF')}${download('invoice.en.pdf', 'Original')}`,
});

// ---------------------------------------------------------------- Open a template in the Designer (W8, E5-2-7)
export const designerDemo = createTaskWorkspace({
  id: 'designer', route: 'try/designer', title: 'Open a template in the Designer', crumb: 'Open in the Designer',
  lede: 'Download a finished template and edit it in the Designer. Expected result: the invoice opens as an editable project.',
  label: 'Sample template', reportTitle: 'Template', optionLegend: 'Template',
  options: [{ value: 'invoice', label: 'Invoice template', text: '', file: 'invoice-template.pdf', report: 'invoice-template.report.json' }],
  steps: [['download', 'Download the template'], ['designer', 'Open the Designer'], ['search', 'Search the preview for the invoice number']],
  inputSummary: () => `
    <section class="tw-card" aria-labelledby="tw-designer-input">
      <h2 id="tw-designer-input">From here to the Designer</h2>
      <ol class="tw-flow">
        <li>${icon('download', 16)}<span><b>Download the template</b> <code>invoice-template.pvadp</code></span></li>
        <li>${icon('user', 16)}<span><b>Sign in</b> The Designer needs an account. No account yet? Start the free trial.</span></li>
        <li>${icon('layout', 16)}<span><b>Open it</b> Choose “Open project” and pick the downloaded file.</span></li>
      </ol>
      <div class="tw-actions">
        <a class="co-button co-button--primary co-button--small" href="${siteLinks.designer}" target="_blank" rel="noopener" data-progress="designer">${icon('external', 16)} Open the Designer</a>
        <a class="co-button co-button--outline co-button--small" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>
      </div>
    </section>`,
  renderReport: (report) => `
    <ul class="tw-report__list">
      ${reportRow('ok', `Designer project with ${report.elements} elements on ${report.pages} page`)}
      ${reportRow('ok', 'Opened again after writing', 'PVADE read the project back when this page was built.')}
      ${reportRow('info', 'Synthetic data', 'The template carries the data of the invoice example; replace it in the Designer.')}
    </ul>`,
  code: () => '<p class="tw-muted">No code needed: the template opens in the Designer. To make PDFs from a design in your application, see the guide.</p>' + docLink('Guide: Designer projects'),
  guide: () => `
    <ol class="tw-guide">
      <li>A <code>.pvadp</code> file is a Designer project: pages, elements and styles in one file.</li>
      <li>The preview on this page is the PDF PVADE made from the same template.</li>
      <li>In the Designer you can move elements, change texts and export the PDF again.</li>
    </ol>
    ${docLink('Guide: Designer projects')}`,
  data: () => '<p class="tw-muted">The template as design JSON, the input of the project file.</p>' + fileBlock('invoice-template.design.json'),
  limits: [
    'The Designer needs an account; this page does not open it without sign-in.',
    'The template is opened from the downloaded file; nothing is stored in your account until you save it.',
  ],
  sampleText: () => 'Made with PVADE when this site was built. Nothing is stored in an account.',
  downloads: (option) => `${download('invoice-template.pvadp', 'Download template', true)}${download(option.file, 'Preview PDF')}`,
});

export const wave3Demos = [spreadsheetDemo, migrateCodeDemo, migrateReportDemo, importDemo, designerDemo];
