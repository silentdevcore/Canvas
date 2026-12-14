// The PDF task demos of wave 2 (checklists/Try-PVADE-Alle-Produktbereiche.md, decisions E2-1 to E2-8). Each one
// shows files and reports made at build time by tools/demo-samples; the labels say what a check does not cover (W3).
import invoice from '../../../../tools/demo-samples/input/invoice.en.json' with { type: 'json' };
import { icon } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import { codeBlock } from './common.js';
import { escapeHtml as e, samplePath } from './invoiceModel.js';
import { countMatches } from './pdfStage.js';
import { createTaskWorkspace, labelBadge, reportRow, tasksPackage } from './taskWorkspace.js';

export const download = (file, label, primary = false, progress = 'download') =>
  `<a class="co-button ${primary ? 'co-button--primary' : 'co-button--outline'} co-button--small" href="${samplePath}${file}" download data-progress="${progress}">${icon('download', 16)} ${e(label)}</a>`;
const packageLink = `<a class="co-button co-button--outline co-button--small" href="${tasksPackage}" download data-progress="download">${icon('package', 16)} Code package</a>`;
export const docLink = (text) => `<a class="tw-doc-link" href="${siteLinks.documentation}">${icon('book', 15)} ${e(text)}</a>`;
const status = (value) => ({ Valid: 'ok', Invalid: 'bad', Indeterminate: 'warn', NotApplicable: 'info' }[value] ?? 'info');
const statusText = { Valid: 'Valid', Invalid: 'Invalid', Indeterminate: 'Indeterminate', NotApplicable: 'Not applicable' };

/** A text file shown in a code block once it has loaded (Data tabs). */
export function fileBlock(name) {
  const id = `tw-file-${name.replace(/[^a-z0-9]/gi, '-')}`;
  fetch(`${samplePath}${name}`).then((response) => (response.ok ? response.text() : Promise.reject()))
    .then((text) => { const host = document.getElementById(id); if (host) host.outerHTML = codeBlock(text); })
    .catch(() => { const host = document.getElementById(id); if (host) host.innerHTML = `<a href="${samplePath}${name}" download>Download ${e(name)}</a>`; });
  return `<div id="${id}"><p class="tw-muted" role="status">Loading ${e(name)}…</p></div>`;
}

export const diagnostics = (items = []) => items.length
  ? `<details class="tw-report__more"><summary>PVADE messages (${items.length})</summary><ul>${items.map((item) => `<li><code>${e(item.code)}</code> ${e(item.message)}</li>`).join('')}</ul></details>`
  : '';

// ---------------------------------------------------------------- Create an e-invoice (E2-6)
export const einvoiceDemo = createTaskWorkspace({
  id: 'einvoice', route: 'try/einvoice', title: 'Create an e-invoice', crumb: 'Create an e-invoice',
  lede: 'The invoice example as Factur-X: a PDF/A-3 file with the invoice data as XML inside. Expected result: an e-invoice whose XML structure checks out.',
  label: 'Structure checked – conformance not evaluated', reportTitle: 'Structure report', excerpt: 'einvoice',
  optionLegend: 'E-invoice',
  options: [{ value: 'facturx', label: 'Factur-X 1.09.2, profile EN 16931', text: '', file: 'einvoice.facturx.pdf', report: 'einvoice.facturx.report.json' }],
  steps: [['data', 'Open the Data tab and find the total in the XML'], ['search', 'Search the PDF for the invoice number'], ['download', 'Download the PDF and open its attachment in your PDF reader']],
  inputSummary: () => `
    <section class="tw-card" aria-labelledby="tw-einv-data">
      <h2 id="tw-einv-data">Invoice data</h2>
      <dl class="tw-facts">
        <dt>Customer</dt><dd>${e(invoice.buyer.name)}</dd>
        <dt>Reference</dt><dd>${e(invoice.number)}</dd>
        <dt>Line items</dt><dd>${invoice.items.length}</dd>
        <dt>Format</dt><dd>Factur-X 1.09.2, EN 16931</dd>
      </dl>
      <p class="tw-muted">Made from the default data of the invoice example. Changes there are not in this file.</p>
      <a class="co-more" href="#try/invoice">Edit the data in the invoice example ${icon('arrow', 15)}</a>
    </section>`,
  renderReport: (report) => `
    <ul class="tw-report__list">
      ${reportRow(report.generationDiagnostics.length ? 'warn' : 'ok', 'Invoice XML generated', `${report.generationDiagnostics.length} diagnostics · ${e(report.syntax)} · ${e(report.guidelineIdentifier)}`)}
      ${reportRow('ok', 'XML attached to the PDF as factur-x.xml')}
      ${reportRow(report.isStructurallyValid ? 'ok' : 'bad', report.isStructurallyValid ? 'XML structure valid' : 'XML structure not valid')}
      ${reportRow('info', 'Conformance not evaluated', 'XSD and Schematron rules need validation files that are not part of this demo.')}
      ${reportRow(status(report.pdfA.status), `${e(report.pdfA.profile ?? 'PDF/A')}: ${statusText[report.pdfA.status] ?? e(report.pdfA.status)}`, 'PVADE structural validator – no independent validator')}
    </ul>
    ${diagnostics(report.validationDiagnostics)}`,
  guide: () => `
    <ol class="tw-guide">
      <li>The PDF is the e-invoice: people read the page, software reads the XML attached to it.</li>
      <li>The Data tab shows that XML. Its structure was checked when the page was built; the full rule set was not.</li>
      <li>The <a href="${tasksPackage}" download data-progress="download">code package</a> makes the same file from <code>input/invoice.en.json</code>.</li>
    </ol>
    ${docLink('Guide: e-invoices')}`,
  data: () => `<p class="tw-muted">The XML inside the PDF (<code>factur-x.xml</code>).</p>${fileBlock('einvoice.facturx.xml')}`,
  limits: [
    'The XML structure is checked. Conformance with the XSD and Schematron rules is <b>not evaluated</b> here.',
    'One format and profile only: Factur-X 1.09.2, EN 16931.',
    'The page layout of the PDF is the standard e-invoice layout of PVADE, not the invoice example’s template.',
  ],
  downloads: (option) => `${download(option.file, 'Download e-invoice', true)}${download('einvoice.facturx.xml', 'XML')}${packageLink}`,
});

// ---------------------------------------------------------------- Redact a PDF (E2-2, E2-3)
const redactSearch = (state) => `
  <section class="tw-card" aria-labelledby="tw-redact-search">
    <h2 id="tw-redact-search">Search both files</h2>
    <label class="tw-field">Search for<input type="search" value="${state.query ?? 'Northwind'}" data-redact-query></label>
    <ul class="tw-report__list" data-redact-matches aria-live="polite"></ul>
    <p class="tw-muted">${labelBadge('Runs in your browser', 'live')} pdf.js reads the files, not PVADE.</p>
  </section>`;

export const redactDemo = createTaskWorkspace({
  id: 'redact', route: 'try/redact', title: 'Redact a PDF', crumb: 'Redact a PDF',
  lede: 'Remove names and amounts for real, then search the result to see they are gone. Expected result: a PDF without the removed text.',
  label: 'PVADE check', excerpt: 'redact', optionLegend: 'What to remove',
  options: [
    { value: 'names-amounts', label: 'Names and amounts', text: 'Customer address, prices and totals', file: 'invoice.redacted.names-amounts.pdf', report: 'invoice.redacted.names-amounts.report.json' },
    { value: 'names', label: 'Names', text: 'Customer name and address', file: 'invoice.redacted.names.pdf', report: 'invoice.redacted.names.report.json' },
    { value: 'amounts', label: 'Amounts', text: 'Unit prices, line amounts and the totals', file: 'invoice.redacted.amounts.pdf', report: 'invoice.redacted.amounts.report.json' },
  ],
  viewToggle: { label: 'Show', options: [['after', 'Redacted'], ['before', 'Original with regions']] },
  stageFile: (state, option) => (state.view === 'before' ? 'invoice.en.pdf' : option.file),
  outlines: (state, report) => (state.view === 'before' && report ? report.regions : []),
  steps: [['view:before', 'Show the original with the regions'], ['search-zero', 'Search for Northwind: 0 matches in the redacted file'], ['option:amounts', 'Pick “Amounts”'], ['download', 'Download the redacted PDF and search it yourself']],
  extraInput: redactSearch,
  bindExtra: (root, { signal, option, progress }) => {
    let run = 0;
    const update = async () => {
      const mine = ++run;
      const input = root.querySelector('[data-redact-query]');
      const host = root.querySelector('[data-redact-matches]');
      if (!input || !host) return;
      const query = input.value;
      if (!query.trim()) { host.innerHTML = ''; return; }
      host.innerHTML = '<li class="tw-muted">Searching…</li>';
      try {
        const [before, after] = await Promise.all([countMatches(`${samplePath}invoice.en.pdf`, query), countMatches(`${samplePath}${option().file}`, query)]);
        if (mine !== run) return;
        host.innerHTML = reportRow('info', `Original: ${before} match${before === 1 ? '' : 'es'}`)
          + reportRow(after === 0 ? 'ok' : 'warn', `Redacted: ${after} match${after === 1 ? '' : 'es'}`);
        if (before > 0 && after === 0) progress('search-zero');
      } catch {
        if (mine === run) host.innerHTML = '<li class="tw-muted">The search could not run in this browser.</li>';
      }
    };
    root.addEventListener('input', (event) => { if (event.target.matches('[data-redact-query]')) update(); }, { signal });
    root.addEventListener('change', (event) => { if (event.target.name === 'option') update(); }, { signal });
    update();
  },
  renderReport: (report) => `
    <ul class="tw-report__list">
      ${reportRow('ok', `${report.regions.length} regions applied, ${report.removedElements} elements removed`)}
      ${reportRow(report.passed && report.residualExtractableMatches === 0 ? 'ok' : 'bad', 'No removed text left inside the regions')}
      ${reportRow(report.passed ? 'ok' : 'bad', 'Text outside the regions unchanged', 'Compared with the original before the file was written.')}
      ${reportRow('info', 'No black bar', 'PVADE removes the content and leaves the area empty. “Original with regions” shows where.')}
    </ul>
    ${diagnostics(report.findings)}`,
  guide: () => `
    <ol class="tw-guide">
      <li>Pick what to remove. Each choice is a file PVADE redacted when this page was built.</li>
      <li>“Original with regions” outlines the regions on the original invoice.</li>
      <li>Search both files: the search runs in your browser with pdf.js, independently of PVADE.</li>
      <li>The <a href="${tasksPackage}" download data-progress="download">code package</a> contains the regions and the redaction call.</li>
    </ol>
    ${docLink('Guide: redact PDFs')}`,
  data: (option) => `<p class="tw-muted">The report PVADE wrote for this file, with the regions in PDF points from the bottom left of the page.</p>${fileBlock(option.report)}`,
  limits: [
    'PVADE removes text, images and shapes inside the regions. It draws <b>no black bar</b>; the area stays empty.',
    'A region must enclose a shape completely. The total sits on a coloured band, so its region takes the whole row, label included.',
    'Only the three prepared versions can be picked; nothing is redacted in your browser and there is no upload.',
  ],
  downloads: (option) => `${download(option.file, 'Download redacted PDF', true)}${packageLink}`,
});

// ---------------------------------------------------------------- Sign a PDF (E2-4)
const signatureRows = (report) => {
  const signature = report.signatures[0];
  if (!signature) return reportRow('bad', 'No signature found');
  const changed = signature.integrityStatus === 'Invalid';
  return [
    reportRow(status(report.status), `Result: ${statusText[report.status] ?? e(report.status)}`,
      changed ? 'The signed content was changed after signing.' : 'Intact, but signed with a certificate nobody trusts.'),
    reportRow(changed ? 'bad' : 'ok', changed ? 'Signed bytes changed' : 'Signed bytes unchanged', `${e(signature.digestAlgorithm)} · ${signature.coversWholeDocument ? 'covers the whole file' : 'covers an earlier version of the file'}`),
    reportRow('warn', 'Certificate not trusted', 'The demo certificate is self-issued. Real signatures use a certificate from a trusted provider.'),
    reportRow('info', `PAdES ${e(signature.padesProfile ?? '')}, no time stamp`, `Signer: ${e(signature.signerSubject ?? '')}`),
  ].join('');
};

export const signDemo = createTaskWorkspace({
  id: 'sign', route: 'try/sign', title: 'Sign a PDF and detect changes', crumb: 'Sign a PDF',
  lede: 'Compare a signed invoice with a copy changed after signing. Expected result: the check finds the change.',
  label: 'Signed with a demo certificate – not trusted', excerpt: 'sign', optionLegend: 'Pick a file',
  options: [
    { value: 'signed', label: 'Signed invoice', text: 'Signed once, not changed since', file: 'invoice.signed.pdf', report: 'invoice.signed.report.json', badge: labelBadge('Indeterminate', 'beta') },
    { value: 'changed', label: 'Changed after signing', text: 'One byte inside the signed part was changed', file: 'invoice.signed.changed.pdf', report: 'invoice.signed.changed.report.json', badge: labelBadge('Invalid', 'bad') },
  ],
  steps: [['open', 'Read the report of the signed invoice'], ['option:changed', 'Switch to the changed copy'], ['download', 'Download both and check them in your own PDF reader']],
  renderReport: (report) => `<ul class="tw-report__list">${signatureRows(report)}</ul>${diagnostics(report.diagnostics)}`,
  guide: () => `
    <ol class="tw-guide">
      <li>The signed invoice is intact. The check still says “Indeterminate”, because it cannot trust the demo certificate.</li>
      <li>In the changed copy one byte of the signed part (a letter of the document title) was changed: the check reports “Invalid”.</li>
      <li>Your own PDF reader shows the same: the signature of the changed copy is broken, the certificate is unknown.</li>
    </ol>
    ${docLink('Guide: sign and check PDFs')}`,
  data: (option) => `<p class="tw-muted">The check report PVADE wrote for this file.</p>${fileBlock(option.report)}`,
  limits: [
    'The certificate was made for this demo. Every check, here and in your PDF reader, reports it as not trusted.',
    'Signing here is PAdES B-B without a time stamp; levels with a time stamp need a time-stamp service.',
    'A later revision added to a signed file (for example a new page drawing) is reported by the check only as a note that later revisions exist; this demo changes a signed byte instead.',
    'The code makes a new demo certificate on every run and never saves it, so your signed file differs byte for byte from this one; its report is the same.',
  ],
  downloads: () => `${download('invoice.signed.pdf', 'Signed PDF', true)}${download('invoice.signed.changed.pdf', 'Changed copy')}${packageLink}`,
});

// ---------------------------------------------------------------- Make and check PDF/A (E2-5, W4-neu)
const pdfaRows = (report, option) => {
  const claim = report.pdfA;
  const rows = [
    reportRow('info', claim.isClaimed ? `Claims ${e(claim.profile)}` : 'No PDF/A claim'),
    reportRow(status(claim.status), `Result: ${statusText[claim.status] ?? e(claim.status)}`, claim.isClaimed ? `Checked: ${e(claim.evidence)}` : 'Nothing to check: the file does not say it is PDF/A.'),
    ...report.diagnostics.map((item) => reportRow(item.severity === 'Error' ? 'bad' : 'warn', e(item.message), e(item.code))),
  ];
  if (option.value === 'make') rows.unshift(reportRow('ok', 'Converted from invoice.en.pdf to PDF/A-3b'));
  return rows.join('');
};

export const pdfaDemo = createTaskWorkspace({
  id: 'pdfa', route: 'try/pdfa', title: 'Make and check PDF/A', crumb: 'Make and check PDF/A',
  lede: 'Turn the invoice into PDF/A-3b, or check one of three supplied PDFs. Expected result: a report per file.',
  label: 'PVADE structural validator – PDF/A-2b/3b only, no independent validator', excerpt: 'pdfa', optionLegend: 'File',
  options: [
    { value: 'make', group: 'Make PDF/A', label: 'Convert the invoice to PDF/A-3b', text: 'invoice.en.pdf → invoice.pdfa-3b.pdf', file: 'invoice.pdfa-3b.pdf', report: 'invoice.pdfa-3b.report.json', badge: labelBadge('Valid', 'ok') },
    { value: 'plain', group: 'Check a supplied PDF', label: 'invoice.en.pdf', text: 'A plain PDF, no PDF/A claim', file: 'invoice.en.pdf', report: 'invoice.en.pdfa-report.json', badge: labelBadge('Not applicable', 'neutral') },
    { value: 'broken', group: 'Check a supplied PDF', label: 'invoice.broken-pdfa.pdf', text: 'Claims PDF/A-3b, but its colour profile (output intent) was removed on purpose', file: 'invoice.broken-pdfa.pdf', report: 'invoice.broken-pdfa.report.json', badge: labelBadge('Invalid', 'bad') },
  ],
  steps: [['open', 'Read the report of the converted invoice'], ['option:broken', 'Check the broken file and read the finding'], ['option:plain', 'Check the plain PDF'], ['download', 'Download a file and its report']],
  renderReport: (report, option) => `<ul class="tw-report__list">${pdfaRows(report, option)}</ul>`,
  guide: () => `
    <ol class="tw-guide">
      <li>“Make PDF/A” converted the invoice example to PDF/A-3b when this page was built; the check then reads the result like any received file.</li>
      <li>“Check a supplied PDF” runs the same check on a plain PDF and on a file whose PDF/A claim is not met.</li>
      <li>The <a href="${tasksPackage}" download data-progress="download">code package</a> contains the conversion and the check.</li>
    </ol>
    ${docLink('Guide: PDF/A')}`,
  data: (option) => `<p class="tw-muted">The report PVADE wrote for this file.</p>${fileBlock(option.report)}`,
  limits: [
    'Checks PDF/A-2b and PDF/A-3b only, and only the structure PVADE can verify (metadata, output intent, fonts, actions, attachments).',
    'No independent validator: for an audit, also check the file with one.',
    'Only the supplied files can be checked here; this page has no upload.',
  ],
  downloads: (option) => `${download(option.file, 'Download PDF', true)}${download(option.report, 'Report')}${packageLink}`,
});

// ---------------------------------------------------------------- Convert to PDF (E2-7; image and DOCX wait for W10/W11)
const convertSources = {
  markdown: (option) => `<p class="tw-muted">The supplied Markdown file <code>${e(option.source)}</code>.</p>${fileBlock(option.source)}`,
  docx: (option) => `<p class="tw-muted">The supplied Word file <code>${e(option.source)}</code>: a heading, three short paragraphs and a table. Word files are binary; download the file to open it.</p>
    <p>${download(option.source, 'Word file', false, 'data')}</p>`,
  image: (option) => `<p class="tw-muted">The supplied image <code>${e(option.source)}</code>. It is placed on a page as it is; its content is not recognised as text.</p>
    <img class="tw-source-image" src="${samplePath}${option.source}" alt="Supplied image: a bar chart with four bars and no labels" width="400" height="250">`,
};

export const convertDemo = createTaskWorkspace({
  id: 'convert', route: 'try/convert', title: 'Convert to PDF', crumb: 'Convert to PDF',
  lede: 'Turn a supplied Markdown, Word or image file into PDF. Expected result: the same content in a PDF; an image is placed on a page.',
  label: 'PVADE conversion', reportTitle: 'Conversion report', optionLegend: 'Supplied file',
  options: [
    { value: 'markdown', label: 'release-checklist.md', text: 'Markdown: headings, a list and a table', file: 'release-checklist.pdf', report: 'release-checklist.report.json', source: 'release-checklist.md' },
    { value: 'docx', label: 'project-brief.docx', text: 'Word: headings, paragraphs and a table', file: 'project-brief.pdf', report: 'project-brief.report.json', source: 'project-brief.docx' },
    { value: 'image', label: 'quarterly-chart.png', text: 'Image placed on a page – no text recognition', file: 'quarterly-chart.on-page.pdf', report: 'quarterly-chart.on-page.report.json', source: 'quarterly-chart.png' },
  ],
  steps: [['data', 'Open the Data tab and compare the source with the PDF'], ['option:docx', 'Pick the Word file'], ['option:image', 'Pick the image and note that its PDF has no searchable text'], ['download', 'Download a PDF and its source file']],
  renderReport: (report) => `
    <ul class="tw-report__list">
      ${reportRow('ok', `Converted ${e(report.source)} to a ${report.pages}-page PDF`)}
      ${reportRow('ok', `${report.elements} element${report.elements === 1 ? '' : 's'}: ${Object.entries(report.elementTypes).map(([type, count]) => `${count} ${e(type)}`).join(', ')}`)}
      ${report.elementTypes.text ? '' : reportRow('info', 'No text in this PDF', 'The image is not recognised as text, so the PDF cannot be searched.')}
    </ul>`,
  code: (option) => `
    <p class="tw-muted">Files are converted by the PVADE API. Endpoint and options are in the API reference.</p>
    ${codeBlock(`curl -X POST "[API ENDPOINT]" \\\n  -H "[AUTH HEADER]" \\\n  -F "file=@${option.source}" \\\n  -o ${option.file}`)}
    <p class="tw-muted">C#: <code>[SDK CALL]</code> – not part of the code package yet.</p>`,
  guide: () => `
    <ol class="tw-guide">
      <li>The Data tab shows the supplied file; the viewer shows the PDF PVADE made from it.</li>
      <li>OpenDocument and PowerPoint files are converted the same way. HTML files are not converted.</li>
      <li>An image is placed on an A4 page, scaled to fit. Text in the image is not recognised here.</li>
    </ol>
    ${docLink('Guide: convert files to PDF')}`,
  data: (option) => convertSources[option.value](option),
  limits: [
    'Only the supplied files can be converted here; this page has no upload.',
    'Images are placed on a page; text in an image is <b>not recognised</b>.',
    'HTML files are not converted.',
    'The files were converted when this page was built, the way the PVADE API converts uploads.',
  ],
  downloads: (option) => `${download(option.file, 'Download PDF', true)}${download(option.source, 'Source file')}`,
});

export const taskDemos = [einvoiceDemo, redactDemo, signDemo, pdfaDemo, convertDemo];
