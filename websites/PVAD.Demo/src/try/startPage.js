// Try PVADE start page (checklists/Try-PVADE-Redesign.md, step 6; decisions D1, D2, D7).
// The card data lives here, not in demoData.js: that file's fingerprint belongs to the documentation maintenance tasks.
import { publicDemos } from '../demoData.js';
import { icon, renderCrumbs, renderTrialCallout } from '../../../shared/siteChrome.js';
import { siteLinks } from '../../../shared/siteLinks.js';
import { demoRoutes } from '../../../shared/demoRoutes.js';
import { codeBlock, loadManifest } from './common.js';
import { codePackage, samplePath } from './invoiceModel.js';

// Old gallery links (#demo/<id>) lead to the demo that replaced them (shared with Company and Documentation).
export const legacyRoutes = Object.fromEntries(Object.entries(demoRoutes).filter(([, route]) => route.startsWith('#try/')));

// Public demos without a hands-on workspace stay reachable as "View example" pages under their old address.
export const viewExamples = publicDemos.filter((demo) => !legacyRoutes[demo.id]);

// E5-2-1: six task filters; wave 3 adds Spreadsheets, Migrate to PVADE and Edit a design.
export const tasks = ['Create a PDF', 'Check a PDF', 'Secure a PDF', 'Spreadsheets', 'Migrate to PVADE', 'Edit a design'];

export const examples = [
  {
    id: 'invoice', interactive: true, task: 'Create a PDF', title: 'Create an invoice', href: '#try/invoice',
    text: 'Change the recipient, line items, accent colour and language – English, German or Arabic (right to left).',
    downloads: 'Sample PDFs · Code package', image: 'invoice.en.png', alt: 'First page of the English sample invoice',
    terms: 'invoice receipt booking line items vat language german arabic rtl share link c# javascript curl json zip',
  },
  {
    id: 'report', interactive: true, task: 'Create a PDF', title: 'Multi-page report', href: '#try/report',
    text: 'Pick a data set and a length; check page breaks, repeated headers, subtotals and page numbers.',
    downloads: 'Sample PDFs · Code package', image: 'report.grouped.short.png', alt: 'First page of the grouped sample report',
    terms: 'report orders master detail grouped region subtotal chart pages page numbers c# zip',
  },
  {
    id: 'viewer', interactive: true, task: 'Check a PDF', title: 'Check and fill a PDF', href: '#try/viewer',
    text: 'Open a supplied PDF in the browser, search, zoom and fill in its form fields.',
    downloads: 'Sample PDFs · Filled PDF', image: 'form.png', alt: 'First page of the sample request form',
    terms: 'viewer form fields fill search zoom pages pdf.js check box download filled',
  },
  // Wave 2 (checklists/Try-PVADE-Alle-Produktbereiche.md, E2-8): PDF tasks with files and reports made at build time.
  {
    id: 'einvoice', interactive: true, task: 'Create a PDF', title: 'Create an e-invoice', href: '#try/einvoice',
    text: 'The sample invoice as Factur-X: the PDF, the XML inside it and the structure report.',
    downloads: 'Sample PDF · XML · Code package', image: 'einvoice.facturx.png', alt: 'First page of the sample e-invoice',
    terms: 'e-invoice einvoice factur-x zugferd xml en 16931 pdf/a-3 structure check',
  },
  {
    id: 'convert', interactive: true, task: 'Create a PDF', title: 'Convert to PDF', href: '#try/convert',
    text: 'Turn a supplied Markdown, Word or image file into PDF and compare it with the source.',
    downloads: 'Source file · PDF', image: 'release-checklist.png', alt: 'First page of the converted Markdown file',
    terms: 'convert markdown md word docx image png picture import file to pdf api',
  },
  {
    id: 'redact', interactive: true, task: 'Secure a PDF', title: 'Redact a PDF', href: '#try/redact',
    text: 'Choose what to remove, compare with the original, then search the result to see the text is gone.',
    downloads: 'Sample PDFs · Reports · Code package', image: 'invoice.redacted.names-amounts.png', alt: 'First page of the redacted sample invoice',
    terms: 'redact redaction remove names amounts privacy gdpr search',
  },
  {
    id: 'sign', interactive: true, task: 'Secure a PDF', title: 'Sign a PDF', href: '#try/sign',
    text: 'A signed sample and a copy changed after signing. Read both check reports.',
    downloads: 'Sample PDFs · Reports · Code package', image: 'invoice.signed.png', alt: 'First page of the signed sample invoice',
    terms: 'sign signature pades certificate validate tamper changed integrity',
  },
  {
    id: 'pdfa', interactive: true, task: 'Check a PDF', title: 'Make and check PDF/A', href: '#try/pdfa',
    text: 'Turn the invoice into PDF/A-3b, or check one of the supplied PDFs.',
    downloads: 'Sample PDFs · Reports · Code package', image: 'invoice.pdfa-3b.png', alt: 'First page of the PDF/A sample invoice',
    terms: 'pdf/a pdfa archive 3b 2b validate preflight convert output intent',
  },
  // Wave 3 (checklists/Try-PVADE-Alle-Produktbereiche.md, E5-2): spreadsheet, migration, import and Designer.
  {
    id: 'spreadsheet', interactive: true, task: 'Spreadsheets', title: 'Spreadsheet results', href: '#try/spreadsheet',
    text: 'Switch between sheet, PDF and image of a calculated workbook, and show its formulas.',
    downloads: 'XLSX · PDF · Image · Workbook JSON', image: 'budget.png', alt: 'The quarterly budget sheet as PDF',
    terms: 'spreadsheet excel xlsx workbook formula sum calculate budget sheet json',
  },
  {
    id: 'migrate-code', interactive: true, task: 'Migrate to PVADE', title: 'Migrate code', href: '#try/migrate-code',
    text: 'iText 7 and Aspose.Cells examples before and after the PVADE migration, with its report.',
    downloads: 'Converted code · Report', icon: 'repeat',
    terms: 'migration migrate convert code itext aspose cells c# roslyn diagnostics provider',
  },
  {
    id: 'migrate-report', interactive: true, task: 'Migrate to PVADE', title: 'Migrate a report design', href: '#try/migrate-report',
    text: 'A JasperReports file as PVADE design and PDF; data fields become placeholders.',
    downloads: 'Design · PDF · Source', image: 'booking-summary.png', alt: 'The converted booking summary with its placeholders',
    terms: 'migration migrate report designer jasperreports jrxml layout bands placeholders',
  },
  {
    id: 'import', interactive: true, task: 'Edit a design', title: 'Import a PDF into a design', href: '#try/import',
    text: 'Detected boxes over the original invoice, and the page drawn again from the design.',
    downloads: 'Design · PDF', image: 'invoice.imported.png', alt: 'The sample invoice drawn again from the imported design',
    terms: 'import pdf design recognise recognition boxes edit designer convert',
  },
  {
    id: 'designer', interactive: true, task: 'Edit a design', title: 'Open a template in the Designer', href: '#try/designer',
    text: 'Download the invoice as a Designer project and open it with a free trial.',
    downloads: 'Template · Preview PDF', image: 'invoice-template.png', alt: 'The invoice template',
    terms: 'designer template pvadp project edit layout trial',
  },
  ...viewExamples.map((demo) => ({
    id: demo.id, interactive: false, task: 'Create a PDF', title: demo.title, href: `#demo/${demo.id}`,
    text: demo.text, downloads: 'Example files', icon: 'file',
    terms: `${demo.area} ${demo.category} ${demo.tags.join(' ')} json javascript`,
  })),
];

// E5-2-8, W5: the mail merge pattern under "Integrate it" (tools/demo-samples/PVAD.DemoMailMerge).
export const mailMergePackage = `${samplePath}pvade-demo-mail-merge.zip`;
export const mailMergeFiles = [
  ['code', 'Program.cs', 'reads the CSV and writes one letter per row'],
  ['file', 'PVAD.DemoMailMerge.csproj', 'the project file'],
  ['grid', 'letters.csv', 'ten rows of fictitious recipients'],
  ['file', 'output/letter-01.pdf … letter-10.pdf', 'the letters it made when this page was built'],
  ['book', 'README.md', 'how to run it'],
];

// Contents of pvade-demo-samples-code.zip (tools/demo-samples/generate.mjs); a test keeps this list in step.
export const packageFiles = [
  ['code', 'Program.cs', 'renders every sample PDF on this page'],
  ['file', 'PVAD.DemoSamples.csproj', 'the project file'],
  ['book', 'README.md', 'which input makes which PDF, how to run it'],
  ['grid', 'input/*.json', 'the data behind each sample'],
];

const paths = [
  ['eye', 'See the result', 'Open a sample PDF in the viewer. Nothing to set up.', '#try/viewer?f=invoice'],
  ['edit', 'Edit it yourself', 'Change data, language or length and watch the preview update.', '#try/invoice'],
  ['code', 'Integrate it', 'See the C# behind the samples, including a mail merge pattern, and download it.', '#developers'],
];

function renderCard(example) {
  const picture = example.image
    ? `<img src="${samplePath}${example.image}" alt="${example.alt}" width="640" height="906" loading="lazy" decoding="async">`
    : `<span class="ts-card__icon">${icon(example.icon, 44)}</span>`;
  const action = example.interactive ? 'Try it' : 'View example';
  return `
    <article class="ts-card" data-task="${example.task}" data-search="${`${example.title} ${example.task} ${example.text} ${example.terms}`.toLowerCase()}">
      <div class="ts-card__picture${example.image ? '' : ' ts-card__picture--icon'}">${picture}</div>
      <div class="ts-card__body">
        <div class="ts-card__meta"><span class="ts-mode${example.interactive ? ' ts-mode--interactive' : ''}">${example.interactive ? 'Interactive' : 'View example'}</span><span>${example.task}</span></div>
        <h3>${example.title}</h3>
        <p>${example.text}</p>
        <p class="ts-card__facts"><span>${icon('user', 14)} No sign-in</span><span>${icon('download', 14)} ${example.downloads}</span></p>
        <a class="co-more ts-card__action" href="${example.href}" aria-label="${action}: ${example.title}">${action} ${icon('arrow', 15)}</a>
      </div>
    </article>`;
}

function renderChips() {
  const count = (task) => examples.filter((example) => task === 'All' || example.task === task).length;
  return ['All', ...tasks].filter((task) => count(task) > 0)
    .map((task, index) => `<button class="dm-filter" type="button" data-task="${task}" aria-pressed="${index === 0}">${task} <span class="ts-chip-count">${count(task)}</span></button>`)
    .join('');
}

export function renderStartPage() {
  return `
      <div data-try-start>
      <section class="ts-hero">
        <div class="co-container ts-hero__inner">
          <div class="ts-hero__text">
            ${renderCrumbs([['Home', siteLinks.company], ['Try PVADE']])}
            <p class="ts-kicker">Try PVADE</p>
            <h1 id="tw-title" tabindex="-1">Pick an example, change the data and check the result.</h1>
            <p class="ts-hero__lede">The interactive examples use synthetic data and come with their code and real PDFs made with PVADE. No sign-in needed.</p>
            <div class="co-actions">
              <a class="co-button co-button--primary" href="#try/invoice">Start with an invoice ${icon('arrow', 16)}</a>
              <a class="co-button co-button--ghost" href="#examples">Browse all examples</a>
            </div>
          </div>
          <figure class="ts-hero__sample">
            <a href="#try/invoice" tabindex="-1" aria-hidden="true"><img src="${samplePath}invoice.en.png" alt="" width="640" height="906" fetchpriority="high"></a>
            <figcaption>${icon('info', 14)} Sample file · made with PVADE when this page was built</figcaption>
          </figure>
        </div>
      </section>

      <section class="ts-section" aria-labelledby="ts-paths-title">
        <div class="co-container">
          <h2 id="ts-paths-title">How do you want to start?</h2>
          <div class="ts-paths">
            ${paths.map(([name, title, text, href]) => `<a class="ts-path" href="${href}"><span class="ts-path__icon">${icon(name, 20)}</span><span><strong>${title}</strong><span>${text}</span></span></a>`).join('')}
          </div>
        </div>
      </section>

      <section class="ts-section" id="examples" aria-labelledby="ts-examples-title" tabindex="-1">
        <div class="co-container">
          <div class="ts-examples__head">
            <div>
              <h2 id="ts-examples-title">Examples</h2>
              <p>Interactive examples let you change the data. The others show a finished example.</p>
            </div>
            <label class="dm-search">${icon('search', 16)}<span class="dm-visually-hidden">Search examples</span>
              <input type="search" placeholder="Search tasks and formats" data-example-search></label>
          </div>
          <div class="dm-filters ts-chips" role="group" aria-label="Filter by task">${renderChips()}</div>
          <div class="ts-grid" data-example-gallery>${examples.map(renderCard).join('')}</div>
          <div class="dm-empty" data-example-empty hidden>
            <p role="status">No example matches this search.</p>
            <button class="co-button co-button--outline co-button--small" type="button" data-example-reset>Show all examples</button>
          </div>
        </div>
      </section>

      <section class="ts-section ts-section--tight" id="developers" aria-labelledby="ts-dev-title" tabindex="-1">
        <div class="co-container">
          <div class="ts-dev">
            <div class="ts-dev__text">
              <p class="ts-kicker">For developers</p>
              <h2 id="ts-dev-title">Input, code and result belong together</h2>
              <p>One C# program renders every sample PDF on this page from the input files shown in the examples. The code package contains that program and those files, so you can run it yourself.</p>
              <div class="co-actions">
                <a class="co-button co-button--primary" href="${codePackage}" download>${icon('package', 16)} Download the code package</a>
                <a class="ts-dev__link" href="${siteLinks.documentation}#code-path">Read the integration guide ${icon('arrow', 15)}</a>
              </div>
            </div>
            <ul class="ts-dev__files" aria-label="Contents of the code package">
              ${packageFiles.map(([name, file, text]) => `<li>${icon(name, 16)}<code>${file}</code><span>${text}</span></li>`).join('')}
            </ul>
          </div>
          <div class="ts-dev ts-dev--merge" id="mail-merge">
            <div class="ts-dev__text">
              <p class="ts-kicker">Pattern</p>
              <h3>Mail merge: one PDF per row</h3>
              <p>A short program reads ten rows from a CSV file and writes one letter for each. The package holds the program, the CSV and the ten letters it made when this page was built.</p>
              <div data-mail-merge-code></div>
              <div class="co-actions">
                <a class="co-button co-button--primary" href="${mailMergePackage}" download>${icon('package', 16)} Download the mail merge package</a>
                <a class="ts-dev__link" href="${samplePath}letter-01.pdf" target="_blank" rel="noopener">Open letter 1 of 10 ${icon('external', 15)}</a>
              </div>
            </div>
            <ul class="ts-dev__files" aria-label="Contents of the mail merge package">
              ${mailMergeFiles.map(([name, file, text]) => `<li>${icon(name, 16)}<code>${file}</code><span>${text}</span></li>`).join('')}
            </ul>
          </div>
        </div>
      </section>

      ${renderTrialCallout()}
      </div>`;
}

function applyFilters(root) {
  const task = root.querySelector('[data-task][aria-pressed="true"]')?.dataset.task ?? 'All';
  const query = root.querySelector('[data-example-search]').value.trim().toLowerCase();
  const words = query.split(/\s+/).filter(Boolean);
  let visible = 0;
  root.querySelectorAll('[data-example-gallery] > .ts-card').forEach((card) => {
    const show = (task === 'All' || card.dataset.task === task) && words.every((word) => card.dataset.search.includes(word));
    card.hidden = !show;
    if (show) visible += 1;
  });
  root.querySelector('[data-example-empty]').hidden = visible > 0;
}

export function bindStartPage(root = document) {
  const mergeCode = root.querySelector('[data-mail-merge-code]');
  if (mergeCode) {
    loadManifest().then((manifest) => {
      const excerpt = manifest?.wave3?.mailMerge?.excerpt;
      if (excerpt && mergeCode.isConnected) mergeCode.innerHTML = codeBlock(excerpt);
    });
  }
  const chips = Array.from(root.querySelectorAll('.ts-chips [data-task]'));
  const search = root.querySelector('[data-example-search]');
  if (!search) return;
  const press = (chip) => chips.forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
  chips.forEach((chip) => chip.addEventListener('click', () => { press(chip); applyFilters(root); }));
  search.addEventListener('input', () => applyFilters(root));
  root.querySelector('[data-example-reset]').addEventListener('click', () => {
    search.value = '';
    press(chips[0]);
    applyFilters(root);
    search.focus();
  });
}
