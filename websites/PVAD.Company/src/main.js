import './site.css';
import { initializeBrowserTelemetry } from '../../shared/browserTelemetry.js';
import { appendCampaignParams } from '../../shared/campaignAttribution.js';
import { pvadBrand } from '../../shared/brand.js';
import { pvadeLogo } from '../../shared/brandLogo.js';
import {
  bindSiteHeader, icon, platformTools, renderCrumbs, renderSiteFooter, renderSiteHeader, renderTrialCallout, syncOnWideScreens,
} from '../../shared/siteChrome.js';
import { companyPage, siteLinks } from '../../shared/siteLinks.js';
import { demoRoute } from '../../shared/demoRoutes.js';
import { consumeSignedInSignal } from '../../shared/signedInSignal.js';
import { initializeStorageNotice } from '../../shared/storageNotice.js';
import { bindStatusPage, renderStatusPage } from '../../shared/statusPages.ts';
import { renderSecurityPage } from './securityPage.js';
import {
  loadPublishedLegalDocument,
  loadPublishedLegalHistory,
  loadPublishedLegalVersion,
} from './legalSnapshot.js';

initializeBrowserTelemetry({ application: 'company' });

let signedInForCurrentNavigation = false;

function captureSignedInSignal() {
  const result = consumeSignedInSignal(window.location.search);
  if (!result) return;
  signedInForCurrentNavigation = true;
  const query = result.cleanedSearch;
  history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
}

captureSignedInSignal();

function isSignedIn() {
  return signedInForCurrentNavigation;
}

const companyRoutes = {
  '/': {
    section: null,
    title: 'PVADE Company | PVADE',
    description: 'PVADE helps .NET teams generate, migrate, import, review, and automate business documents with one connected platform.',
  },
  '/products': {
    section: 'products',
    title: 'Products | PVADE',
    description: 'Explore the PVADE product family for document generation, migration, import, design, PDF review, and spreadsheet automation.',
  },
  '/products.html': {
    section: 'products',
    title: 'Products | PVADE',
    description: 'Explore the PVADE product family for document generation, migration, import, design, PDF review, and spreadsheet automation.',
  },
  '/pricing': {
    section: 'pricing',
    title: 'Pricing | PVADE',
    description: 'Review placeholder Trial, Team, and Enterprise paths for PVADE.',
  },
  '/pricing.html': {
    section: 'pricing',
    title: 'Pricing | PVADE',
    description: 'Review placeholder Trial, Team, and Enterprise paths for PVADE.',
  },
  '/about': {
    section: 'about',
    title: 'About | PVADE',
    description: 'Learn how PVADE connects product, documentation, demos, and migration-first document workflows.',
  },
  '/about.html': {
    section: 'about',
    title: 'About | PVADE',
    description: 'Learn how PVADE connects product, documentation, demos, and migration-first document workflows.',
  },
  '/support': {
    section: 'support',
    title: 'Support | PVADE',
    description: 'Find support paths through PVADE documentation, demos, provider parity planning, and migration guidance.',
  },
  '/support.html': {
    section: 'support',
    title: 'Support | PVADE',
    description: 'Find support paths through PVADE documentation, demos, provider parity planning, and migration guidance.',
  },
  '/security': {
    section: 'security',
    title: 'Security and hosting | PVADE',
    description: 'How PVADE handles your documents, accounts and browser storage, where it runs, and how to report a security problem.',
  },
  '/security.html': {
    section: 'security',
    title: 'Security and hosting | PVADE',
    description: 'How PVADE handles your documents, accounts and browser storage, where it runs, and how to report a security problem.',
  },
  '/contact': {
    section: 'contact',
    title: 'Contact Sales | PVADE',
    description: 'Contact the PVADE team to plan product evaluation, migration work, or enterprise rollout.',
  },
  '/contact.html': {
    section: 'contact',
    title: 'Contact Sales | PVADE',
    description: 'Contact the PVADE team to plan product evaluation, migration work, or enterprise rollout.',
  },
  '/terms.html': {
    section: 'terms',
    title: 'Terms | PVADE',
    description: 'Review the Terms and Conditions for PVADE.',
  },
  '/privacy.html': {
    section: 'privacy',
    title: 'Privacy | PVADE',
    description: 'Learn how PVADE processes and protects personal data.',
  },
  '/license.html': {
    section: 'license',
    title: 'License | PVADE',
    description: 'Review software, service, SDK, and On-Premise license rights for PVADE.',
  },
  '/cookie-storage.html': {
    section: 'cookie-storage',
    title: 'Cookie & Storage Policy | PVADE',
    description: 'Understand the necessary cookies and browser storage used by PVADE.',
  },
  '/imprint.html': {
    section: 'imprint',
    title: 'Imprint | PVADE',
    description: 'Provider information for PVADE.',
  },
  '/withdrawal.html': {
    section: 'withdrawal',
    title: 'Consumer Withdrawal | PVADE',
    description: 'Consumer withdrawal information for PVADE.',
  },
  '/dpa.html': {
    section: 'dpa',
    title: 'Data Processing Agreement | PVADE',
    description: 'Data processing agreement information for PVADE.',
  },
};

const fallbackRoute = companyRoutes['/'];

const products = [
  // Approved structure (checklists/Company-Website-Redesign.md, decisions A and D): two products and four tools
  // with their own page. Slugs and URLs stay as before. Texts are today's product texts, shortened, nothing stronger.
  {
    slug: 'generator', kind: 'product', logo: 'pdf', brand: pvadBrand.products.pdf,
    title: 'PDF documents', kicker: `${pvadBrand.products.pdf} · Product`,
    text: 'Invoices, reports, contracts and letters from templates and data.',
    detail: 'Generate invoices, reports, contracts and letters from structured data and reusable templates – designed visually or written in code.',
    image: '/images/home/designer-templates.webp', imageAlt: 'PVADE Designer showing the template catalog for PDF documents',
    fit: ['Server-side PDF output for your applications', 'Templates shared by designers and developers', 'One layout model for many documents'],
    workflows: ['Generate invoices, receipts, statements, and operational PDFs', 'Reuse shared layouts across applications', 'Connect generated output to preview and review'],
    capabilities: ['Template-backed PDF generation', 'Structured data binding', 'Code-first document composition (JSON, C#)', 'Reusable typography, tables and layout', 'Accessible PDFs', 'E-invoices'],
    works: [['designer', 'Author templates on a visual canvas.'], ['pdf-viewer', 'Review output before it goes out.'], ['docs:code-path', 'SDK guidance and code paths.']],
    demo: 'booking-receipt', demoTitle: 'Invoice / Booking Receipt', demoText: 'A business-ready document generated from structured data and a reusable layout.',
    docs: '#code-path',
  },
  {
    slug: 'spreadsheet', kind: 'product', logo: 'spreadsheet', brand: pvadBrand.products.spreadsheet,
    title: 'Spreadsheets', kicker: `${pvadBrand.products.spreadsheet} · Product`,
    text: 'Workbooks that calculate on the server and export where you need them.',
    detail: 'Connect workbook data, mappings, and spreadsheet-driven workflows to document generation and export.',
    image: '/images/products/spreadsheet.webp', imageAlt: 'PVADE spreadsheet editor with a sample sales workbook',
    fit: ['Workbook import', 'Data mapping', 'Document export flows'],
    workflows: ['Use workbook data as document input', 'Map spreadsheet structures into repeatable document flows', 'Prepare spreadsheet-backed exports and reports'],
    capabilities: ['Workbook import and mapping', 'Spreadsheet data modeling', 'Formula-aware workflow planning', 'Document export integration'],
    works: [['generator', 'Document output from workbook data.'], ['importer', 'Workbook inputs from existing files.'], ['migration', 'Spreadsheet provider work.']],
    demo: 'spreadsheet-import-export', demoTitle: 'Spreadsheet import/export', demoText: 'Bring a workbook in, work with its data and export it again.',
    // The Documentation has no general spreadsheet section yet; its start page is the honest target.
    docs: '',
  },
  {
    slug: 'designer', kind: 'tool', icon: 'layout', title: 'Designer', kicker: `Tool · part of ${pvadBrand.products.pdf}`,
    text: 'Create and inspect templates on a visual canvas connected to JSON and previews.',
    detail: 'A visual authoring surface for templates, reports, previews, JSON inspection, and code-oriented handoff.',
    image: '/images/home/designer-templates.webp', imageAlt: 'PVADE Designer template catalog',
    fit: ['Visual template editing', 'Preview workflow', 'JSON and code inspection'],
    workflows: ['Design reusable document templates visually', 'Inspect generated JSON and code-oriented output', 'Preview reports before connecting them to application workflows'],
    capabilities: ['Template editing canvas', 'Report and element layout', 'Preview and export paths', 'JSON and code inspection'],
    works: [['generator', 'Output from the templates you design.'], ['migration', 'Imported report designs.'], ['demos', 'Runnable examples.']],
    demo: 'master-detail-report', demoTitle: 'Master-detail report', demoText: 'A report layout with master and detail data, designed visually.',
    docs: '#editor-path',
  },
  {
    slug: 'importer', kind: 'tool', icon: 'upload', title: 'Import', kicker: `Tool · part of ${pvadBrand.products.pdf}`,
    text: 'Bring existing PDF, Office and image files into controlled document flows.',
    detail: 'Normalizes incoming files so PDF, Office, image, and related inputs can take part in generation, migration, and designer workflows.',
    image: null,
    fit: ['File normalization', 'Office and PDF inputs', 'Import diagnostics'],
    workflows: ['Accept existing customer or internal files', 'Normalize inputs before mapping or migration', 'Preserve diagnostics when a file cannot map cleanly'],
    capabilities: ['PDF and Office input normalization', 'Image and document import paths', 'Import diagnostics', 'Shared file-importer abstractions'],
    works: [['designer', 'Imported layouts to refine.'], ['migration', 'Provider conversion.'], ['generator', 'Regenerated output.']],
    // No public demo yet: the importer demo is still planned and hidden on the Demo site (decision L, checklists/Docs-Demo-Redesign.md).
    demo: null,
    docs: '#editor-path',
  },
  {
    slug: 'pdf-viewer', kind: 'tool', icon: 'eye', title: 'PDF Viewer', kicker: `Tool · part of ${pvadBrand.products.pdf}`,
    text: 'Review generated and imported PDFs in the browser: forms, annotations, checks.',
    detail: 'The browser review surface for generated or imported PDFs, with forms, annotations, and workflow inspection as product goals.',
    image: '/images/products/pdf-viewer.webp', imageAlt: 'PVADE PDF Viewer with the document check panel open',
    fit: ['Browser PDF review', 'Forms and annotations', 'Inspection workflows'],
    workflows: ['Inspect generated PDFs before release', 'Review annotations and form scenarios in the browser', 'Connect viewer behavior to demos and documentation'],
    capabilities: ['Browser-based PDF preview', 'Annotation workflow planning', 'Form review paths', 'Viewer feature parity tracking'],
    works: [['generator', 'Review what the generator produces.'], ['importer', 'Open imported files the same way.'], ['demos', 'Viewer scenarios to try.']],
    demo: 'pdf-viewer-annotations-forms', demoTitle: 'PDF viewer annotations/forms', demoText: 'Forms, annotations and generated output reviewed in a browser workflow connected to the docs.',
    docs: '#pdf-viewer-details',
  },
  {
    slug: 'migration', kind: 'tool', icon: 'repeat', title: 'Migration',
    kicker: `Tool · for ${pvadBrand.products.pdf} and ${pvadBrand.products.spreadsheet}`,
    text: 'Move reports and library code from other providers with diagnostics.',
    detail: 'Tracks provider parity, diagnostics, and conversion flows so legacy document code and report designs can move to PVADE deliberately.',
    image: null,
    fit: ['Provider mapping', 'Conversion diagnostics', 'Designer and code paths'],
    workflows: ['Assess provider-specific code and report designs', 'Convert known patterns into PVADE migration targets', 'Track unsupported elements with diagnostics instead of silent loss'],
    capabilities: ['Code migration planning', 'Designer migration mapping', 'Provider taxonomy', 'Compatibility diagnostics and parity tracking'],
    works: [['designer', 'Migrated report designs.'], ['demos', 'Migration examples.'], ['docs:migration', 'Migration guides.']],
    demo: 'provider-migration-examples', demoTitle: 'Provider migration examples', demoText: 'Known provider patterns converted, with the gaps that remain listed.',
    docs: '#migration',
  },
];

const productBySlug = (slug) => products.find((product) => product.slug === slug);
const productHref = (slug) => companyPage(`products/${slug}`);
const docsHref = (product) => `${siteLinks.documentation}${product.docs}`;

for (const product of products) {
  companyRoutes[`/products/${product.slug}.html`] = {
    section: `product:${product.slug}`,
    title: `${product.title} | PVADE`,
    description: product.text,
  };
}

const providers = ['DevExpress', 'Syncfusion', 'ActiveReports', 'JasperReports', 'GemBox', 'Aspose', 'iText', 'PDF Tools'];

const aboutPrinciples = [
  { title: 'Documents are product behavior',
    text: 'PDFs, reports, templates, imports and spreadsheets are part of the application architecture, not disconnected side effects.' },
  { title: 'Migration work should be explicit',
    text: 'Provider parity, unsupported features, manual follow-ups and conversion diagnostics are visible so teams can plan real migrations.' },
  { title: 'Docs, demos and product stay connected',
    text: 'Every workflow should be explainable, runnable and traceable from product page to documentation and demo.' },
];

// Support topics lead to the matching Documentation section (anchors checked in src/aboutSupport.test.js).
const supportTopics = [
  { title: 'Provider migration assessment', guide: 'Migration guide', href: `${siteLinks.documentation}#migration` },
  { title: 'Report designer conversion', guide: 'Migration guide', href: `${siteLinks.documentation}#migration` },
  { title: 'PDF generation architecture', guide: 'Code path', href: `${siteLinks.documentation}#code-path` },
  { title: 'Viewer and forms workflows', guide: 'PDF Viewer guide', href: `${siteLinks.documentation}#pdf-viewer-details` },
  { title: 'Template design', guide: 'Editor guide', href: `${siteLinks.documentation}#editor-path` },
  { title: 'Enterprise rollout and parity planning', guide: 'Contact sales', href: companyPage('contact') },
];

// Contact path (decision H, 2026-12-08): e-mail with a prepared subject. A form needs a backend first
// (COMPANY_STRATEGY.md: CRM and ticketing are post-MVP decisions).
const companyContactEmail = 'support@pvade.com';
const contactMail = (subject) => `mailto:${companyContactEmail}?subject=${encodeURIComponent(subject)}`;
const contactPaths = [
  { icon: 'users', title: 'Sales conversation', subject: 'PVADE sales conversation', cta: 'Write to sales',
    text: 'Product fit, rollout scope, procurement questions, or choosing the right adoption path.' },
  { icon: 'repeat', title: 'Migration assessment', subject: 'PVADE migration assessment', cta: 'Request assessment',
    text: 'Replacing DevExpress, Syncfusion, ActiveReports, JasperReports, Aspose, iText or similar provider stacks.' },
  { icon: 'code', title: 'Technical evaluation', subject: 'PVADE technical evaluation', cta: 'Plan evaluation',
    text: 'Validating generator, designer, viewer, importer or spreadsheet workflows before implementation.' },
];

const legalPages = {
  terms: {
    kicker: 'Terms',
    title: 'Terms and Conditions for PVADE',
    text:
      'The Terms govern PVADE websites, Cloud, APIs, SDK-backed services, Designer, document operations, downloadable software, and On-Premise deployments under Swiss law, while preserving mandatory local rights.',
    sections: [
      {
        title: 'Accounts, plans, and services',
        text: 'The binding version defines account responsibilities, Free, Trial, Premium and Enterprise plans, ordering, payment, service changes, and termination.',
      },
      {
        title: 'Customer content and acceptable use',
        text: 'Customers retain their content and grant only the processing rights required to provide the service. Lawful content, authorization, and output review remain customer responsibilities.',
      },
      {
        title: 'Rights, warranties, and disputes',
        text: 'The Terms preserve non-excludable liability and consumer rights, distinguish business limitations, and use Switzerland as the contractual-law baseline.',
      },
    ],
    notice: 'The verified published database version and its effective date control.',
  },
  privacy: {
    kicker: 'Privacy',
    title: 'How PVADE currently processes personal and customer data',
    text:
      'This Notice explains PVADE processing as a Swiss controller for account and service data and as a processor for Customer Content, with additional mandatory privacy laws applying by market.',
    sections: [
      {
        title: 'Accounts and organizations',
        text: 'PVADE processes identity, contact, authentication, session, organization, membership, role, subscription, entitlement, usage, and license data to provide and secure customer workspaces.',
      },
      {
        title: 'Customer documents and templates',
        text: 'Documents, source code, images, OCR text, templates, spreadsheet data, and generated results are processed for customer-requested operations. Transient queued content is deleted after download or within 24 hours; explicit retained mode currently lasts seven days.',
      },
      {
        title: 'Mail, Legal, and administration',
        text: 'Transactional mail metadata supports verification, invitations, recovery, and security notices. Legal publication, acceptance evidence, and minimized administrative audit events support account and compliance workflows.',
      },
      {
        title: 'Operational telemetry',
        text: 'PVADE records minimized route groups, outcomes, timings, service health, traces, and browser Web Vitals for reliability and security. Browser telemetry does not include user identifiers or document bodies, and no optional marketing storage is enabled.',
      },
      {
        title: 'Providers, regions, and transfers',
        text: 'PostgreSQL, object storage, OCR, and the default observability stack run in the selected PVADE Server region. SMTP, external OTLP, S3-compatible observability storage, and backup destinations remain deployment choices and require provider, region, contract, and transfer review before production activation.',
      },
      {
        title: 'Retention and user rights',
        text: 'Technical deletion exists for jobs, mail, temporary files, browser state, and observability data. Final periods for accounts, organizations, billing, templates, audit, legal evidence, and backups remain production blockers pending legal approval. The final Privacy Notice will state applicable rights and contact details.',
      },
    ],
    notice: 'The verified published database version and its effective date control.',
  },
  license: {
    kicker: 'License',
    title: 'Software and Service License Agreement',
    text:
      'The License defines permitted use of PVADE software, On-Premise components, CLI tools, SDK clients, examples, documentation, and signed offline licenses.',
    sections: [
      {
        title: 'Evaluation',
        text: 'Teams can start by reviewing demos and documentation, then validate specific workflows against product and migration requirements.',
      },
      {
        title: 'Team adoption',
        text: 'Team usage is expected to focus on shared generator, designer, importer, viewer, spreadsheet, and documentation workflows.',
      },
      {
        title: 'Enterprise migration',
        text: 'Migration-heavy adoption should include provider assessment, parity planning, conversion expectations, and support boundaries.',
      },
    ],
    notice: 'The verified published database version and applicable order form control.',
  },
  'cookie-storage': {
    kicker: 'Cookie and storage policy',
    title: 'Necessary browser storage used by PVADE',
    text:
      'PVADE currently uses only first-party storage required for security, sessions, language, and application preferences explicitly requested by the user.',
    sections: [
      {
        title: 'Storage notice acknowledgement',
        text: 'The first-party PVAD.StorageNotice cookie stores only the notice version for 180 days. Acknowledgements from earlier versions remain recognized. Neither cookie contains a user or device identifier.',
      },
      {
        title: 'Security and authenticated sessions',
        text: 'Host-only PVADE session, Designer session, and anti-forgery cookies protect authenticated requests. They are HttpOnly, unavailable to application JavaScript, and retained for the browser session or up to eight hours with sliding renewal.',
      },
      {
        title: 'Language and interface preferences',
        text: 'Local keys pvad_locale, editor-storage, pvad_export_format, and the PDF and Spreadsheet sidebar keys retain interface choices. Earlier preferences remain readable. Preferences remain until changed, cleared, or removed during a tenant-state reset where applicable.',
      },
      {
        title: 'Temporary tab handoffs',
        text: 'The pvad.designer.auth-transaction session key completes authentication. An already started sign-in from an earlier version may be consumed once using its original verification state. Document keys pvad_migration_designer_handoff and pvad_pdf_viewer_handoff bind temporary transfers to the current user and organization. Document transfers expire after five minutes and are consumed by the target flow. Earlier unassigned document transfers are not loaded.',
      },
      {
        title: 'Local document working copies',
        text: 'Workbook keys beginning pvad-spreadsheet:v1: keep working copies for a specific user and organization until replacement or site-data deletion. Earlier unassigned workbook drafts can be downloaded explicitly for recovery; they are not automatically loaded. The pvad-code-editor-draft-v2 key offers an old code draft for explicit import. Legacy unassigned drafts are removed at sign-out or organization switch. All working copies may contain customer-entered content.',
      },
      {
        title: 'Retention and control',
        text: 'Sign-out and organization switching clear transient and unassigned workflow state. Scoped workbook drafts remain for the same user and organization; remove these through browser site-data controls. PVADE does not use this storage for cross-site tracking.',
      },
      {
        title: 'No optional tracking at launch',
        text: 'PVADE does not load optional analytics or marketing storage. A consent center will be introduced before that changes.',
      },
    ],
    notice: 'The verified published database version and machine-readable storage inventory control.',
  },
  imprint: {
    kicker: 'Imprint',
    title: 'Provider information',
    text: 'The legally required operator details must be completed and approved before public production launch.',
    sections: [
      { title: 'Operator', text: '[Legal company name and legal form]' },
      { title: 'Address and representation', text: '[Registered address and authorized representative]' },
      { title: 'Register and tax details', text: '[Commercial register, registration number, and VAT ID]' },
    ],
    notice: 'Launch blocker: replace every bracketed placeholder with verified company information.',
  },
  withdrawal: {
    kicker: 'Consumer withdrawal',
    title: 'Withdrawal information for consumers',
    text: 'Swiss law has no general withdrawal right for ordinary online purchases. Mandatory withdrawal rights in an enabled consumer market remain unaffected and are disclosed at checkout.',
    sections: [
      { title: 'Applicable right', text: 'The checkout and confirmation identify the period, method, consequences, and exceptions required at the consumer\'s habitual residence.' },
      { title: 'Digital performance', text: 'Where required, early digital performance is requested separately from acceptance of the Terms.' },
      { title: 'Model form', text: 'Consumers may use the published model form or any other unambiguous withdrawal statement where a right applies.' },
    ],
    notice: 'Paid B2C checkout remains disabled until the relevant market workflow and published version are approved.',
  },
  dpa: {
    kicker: 'Data Processing Agreement',
    title: 'Processing Customer Content on behalf of organizations',
    text: 'The DPA covers the Swiss FADP and, where applicable, GDPR, UK GDPR, and mandatory local data-protection requirements.',
    sections: [
      { title: 'Processing scope', text: 'The agreement defines roles, instructions, products, purposes, data categories, data subjects, duration, return, and deletion.' },
      { title: 'Security and assistance', text: 'PVADE commits to confidentiality, risk-appropriate measures, incident notice, rights assistance, compliance support, and controlled audits.' },
      { title: 'Subprocessors and transfers', text: 'Production providers, processing locations, notice, objections, and lawful international-transfer safeguards are deployment-specific.' },
    ],
    notice: 'The DPA, security measures, and subprocessor list require legal and operational approval.',
  },
};

const legalDocumentNavigation = [
  { kind: 'terms', label: 'Terms and Conditions', href: '/terms.html' },
  { kind: 'privacy', label: 'Privacy Notice', href: '/privacy.html' },
  { kind: 'cookie-storage', label: 'Cookie and Storage', href: '/cookie-storage.html' },
  { kind: 'imprint', label: 'Imprint', href: '/imprint.html' },
  { kind: 'withdrawal', label: 'Consumer Withdrawal', href: '/withdrawal.html' },
  { kind: 'dpa', label: 'Data Processing Agreement', href: '/dpa.html' },
  { kind: 'license', label: 'License Agreement', href: '/license.html' },
];

const showcases = [
  {
    title: 'Invoice / Booking Receipt',
    text: 'Generate a business-ready document from structured data and reusable layout primitives.',
    status: 'Ready',
    route: 'booking-receipt',
    docs: 'demo-examples',
  },
  {
    title: 'Report migration gallery',
    text: 'Compare report migration behavior across providers and track remaining conversion gaps.',
    status: 'Preview',
    route: 'master-detail-report',
    docs: 'migration',
  },
  {
    title: 'PDF viewer workflows',
    text: 'Review forms, annotations, and generated output in a browser workflow connected to docs.',
    status: 'Preview',
    route: 'pdf-viewer-annotations-forms',
    docs: 'pdf-viewer',
  },
];

// Prices stay placeholders until licensing is decided (COMPANY_STRATEGY.md; decision G, 2026-12-08).
const pricingTiers = [
  {
    title: 'Trial', featured: true,
    bestFor: 'Developers and teams validating product fit.',
    price: { amount: 'Free', note: '30 days' },
    text: 'Explore the product family, run demos and validate whether PVADE fits your generation or migration scenario.',
    features: ['Full product access for 30 days', 'No credit card required', 'Demos, examples and documentation'],
    cta: 'Start free trial', href: appendCampaignParams(`${siteLinks.account}register`),
  },
  {
    title: 'Team',
    bestFor: 'Product teams building document automation into applications.',
    price: null,
    text: 'Adopt PVADE across generator, designer, importer, viewer and spreadsheet workflows with a shared implementation model.',
    features: ['Build repeatable document workflows', 'Connect design, generation and review', 'Product documentation as the team baseline'],
    cta: 'Talk to sales', href: companyPage('contact'),
  },
  {
    title: 'Enterprise',
    bestFor: 'Organizations planning provider migrations or a broad rollout.',
    price: null,
    text: 'Plan larger migration programs, provider parity work, support expectations and rollout guidance with the PVADE team.',
    features: ['Migration assessment', 'Provider parity planning', 'Rollout and support path definition'],
    cta: 'Contact sales', href: companyPage('contact'),
  },
];




function renderLegalSections(items) {
  return items
    .map(
      (item) => `
        <article class="pvad-card pvad-company-legal-section">
          <h2>${item.title}</h2>
          <p>${item.text}</p>
        </article>
      `,
    )
    .join('');
}


function updateRouteMetadata(route) {
  document.title = route.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute('content', route.description);
  }
}

// Hosting accepts a trailing slash on the clean aliases (deploy/websites/route-patterns.env.example), so /security/
// is the same page as /security. The address is shown without the slash; unknown paths stay a 404.
const routePath = window.location.pathname.length > 1 ? window.location.pathname.replace(/\/+$/, '') : window.location.pathname;
const routeExists = Object.hasOwn(companyRoutes, routePath);
if (routeExists && routePath !== window.location.pathname)
  history.replaceState(history.state, '', `${routePath}${window.location.search}${window.location.hash}`);
const currentRoute = routeExists ? companyRoutes[routePath] : {
  ...fallbackRoute,
  section: 'notFound',
  title: 'Page not found | PVADE',
  description: 'The requested PVADE page could not be found.',
};
updateRouteMetadata(currentRoute);

// Header area for the shared site chrome (websites/shared/siteChrome.js).
function headerActive() {
  const section = currentRoute.section;
  if (section === 'product:migration') return 'migration';
  if (section === 'products' || section?.startsWith('product:')) return 'products';
  if (section === 'pricing') return 'pricing';
  if (section === 'about') return 'company';
  return null;
}

function signInUrl() {
  return `${siteLinks.account}login?returnUrl=${encodeURIComponent(window.location.href)}`;
}

function renderBrowserShot(src, alt, className = '') {
  return `
    <figure class="co-shot ${className}">
      <div class="co-shot__bar" aria-hidden="true"><i></i><i></i><i></i></div>
      <img src="${src}" alt="${alt}" width="1280" height="720" loading="lazy" decoding="async">
    </figure>`;
}

function renderHeroSection() {
  return `
    <section class="co-hero">
      <div class="co-container co-hero__grid">
        <div class="co-hero__copy">
          <p class="co-kicker co-kicker--on-dark">Document automation for .NET teams</p>
          <h1>Design, generate and review PDFs and spreadsheets – on one platform.</h1>
          <p class="co-hero__lede">Build templates visually or in code, fill them with your data and check the result before it reaches your customers.</p>
          <div class="co-actions">
            <a class="co-button co-button--light" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial ${icon('arrow', 16)}</a>
            <a class="co-button co-button--ghost" href="${siteLinks.demo}">${icon('play', 14)} Watch the demos</a>
          </div>
          <ul class="co-hero__notes">
            <li>${icon('check', 14)} 30-day Premium Trial, full product</li>
            <li>${icon('check', 14)} No credit card required</li>
          </ul>
        </div>
        ${renderBrowserShot('/images/home/designer-templates.webp', 'PVADE Designer showing the template catalog for PDF documents', 'co-shot--hero')}
      </div>
    </section>
  `;
}

function renderProductCard(product, logo, title, text, points, link) {
  return `
    <article class="co-product-card">
      ${pvadeLogo({ product: logo, alt: product, className: 'co-product-card__logo' })}
      <h3>${title}</h3>
      <p>${text}</p>
      <ul class="co-checks">${points.map((point) => `<li>${icon('check', 16)}<span>${point}</span></li>`).join('')}</ul>
      <a class="co-more" href="${link}">Explore ${product} ${icon('arrow', 16)}</a>
    </article>`;
}

function renderProductsSection() {
  return `
    <section class="co-section" id="products">
      <div class="co-container">
        <p class="co-kicker">Products</p>
        <h2>Two products. One document model.</h2>
        <p class="co-lede">PDF and spreadsheet work share the same templates, data binding and tooling – so teams learn it once.</p>
        <div class="co-product-grid">
          ${renderProductCard(pvadBrand.products.pdf, 'pdf', 'PDF documents', 'Invoices, reports, contracts and letters from templates and data.',
            ['Visual designer and code (JSON, C#)', 'Data binding, tables, charts, barcodes', 'Accessible PDFs and e-invoices'], companyPage('products/generator'))}
          ${renderProductCard(pvadBrand.products.spreadsheet, 'spreadsheet', 'Spreadsheets', 'Workbooks that calculate on the server and export where you need them.',
            ['Formulas calculated server-side', 'Import and export of common formats', 'Templates filled from your data'], companyPage('products/spreadsheet'))}
        </div>
        <h3 class="co-subheading">Tools on the platform</h3>
        <ul class="co-tools">
          ${platformTools.map((tool) => `
            <li class="co-tool">
              <span class="co-tool__icon">${icon(tool.icon, 18)}</span>
              ${tool.href ? `<a href="${tool.href}"><strong>${tool.title}</strong></a>` : `<strong>${tool.title}</strong>`}
              <span>${tool.text}</span>
            </li>`).join('')}
        </ul>
      </div>
    </section>
  `;
}

function renderStepsSection() {
  return `
    <section class="co-section co-section--soft" id="how-it-works">
      <div class="co-container">
        <p class="co-kicker">How it works</p>
        <h2>From template to finished document in three steps.</h2>
        <ol class="co-steps">
          <li class="co-step">
            <div class="co-step__picture"><img src="/images/home/designer-templates.webp" alt="" width="1280" height="720" loading="lazy" decoding="async"></div>
            <span class="co-step__number">1 · Design</span><h3>Build the template</h3>
            <p>Start from the template catalog or a blank page, visually or in code.</p>
          </li>
          <li class="co-step">
            <div class="co-step__picture"><img src="/images/home/code-workspace.webp" alt="" width="1280" height="800" loading="lazy" decoding="async"></div>
            <span class="co-step__number">2 · Connect</span><h3>Bind your data</h3>
            <p>Fields, tables and repeating rows follow your JSON or C# models.</p>
          </li>
          <li class="co-step">
            <div class="co-step__picture co-step__picture--icon">${icon('file', 56)}</div>
            <span class="co-step__number">3 · Deliver</span><h3>Generate and check</h3>
            <p>Create PDFs and workbooks from your app, then review them in the viewer.</p>
          </li>
        </ol>
      </div>
    </section>
  `;
}

function renderMigrationSection() {
  const flow = [
    ['Report designer file', 'PVADE template + diagnostics'],
    ['Library code (C#)', 'PVADE API calls + parity notes'],
    ['Workbook code', 'Canvas Workbook JSON'],
  ];
  return `
    <section class="co-section" id="migration">
      <div class="co-container co-migration">
        <div>
          <p class="co-kicker">Migration</p>
          <h2>Coming from another document library?</h2>
          <p class="co-lede">Bring existing reports and code over with converters, diagnostics and an approval step – gaps are listed, not hidden.</p>
          <ul class="co-chips" aria-label="Libraries with migration support">${providers.map((name) => `<li>${name}</li>`).join('')}</ul>
          <div class="co-actions">
            <a class="co-button co-button--primary" href="${companyPage('products/migration')}">Plan a migration</a>
            <a class="co-button co-button--outline" href="${siteLinks.documentation}#migration">Migration guides</a>
          </div>
        </div>
        <ul class="co-flow" aria-label="What a migration produces">
          ${flow.map(([from, to]) => `<li><span class="co-flow__from">${from}</span>${icon('arrow', 20)}<span class="co-flow__to">${to}</span></li>`).join('')}
        </ul>
      </div>
    </section>
  `;
}

function renderExamplesSection() {
  const exampleIcons = ['file', 'repeat', 'eye'];
  const examples = showcases.map((item, index) => ({ ...item, icon: exampleIcons[index] ?? 'file' }));
  return `
    <section class="co-section co-section--soft" id="examples">
      <div class="co-container">
        <p class="co-kicker">See it working</p>
        <h2>Runnable examples, not slideware.</h2>
        <div class="co-examples">
          ${examples.map((item) => `
            <article class="co-example">
              <div class="co-example__thumb">${icon(item.icon, 44)}</div>
              <div class="co-example__body">
                <h3>${item.title}</h3>
                <p>${item.text}</p>
                <p class="co-example__status">${item.status === 'Ready' ? 'Ready to try' : 'Preview'}</p>
                <div class="co-example__links">
                  <a href="${siteLinks.demo}${demoRoute(item.route)}">Open demo ${icon('arrow', 14)}</a>
                  <a href="${siteLinks.documentation}#${item.docs}">Read docs</a>
                </div>
              </div>
            </article>`).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderTeamsSection() {
  // Statements confirmed for publication by the user (decision C, 2026-12-08); hosted service marked as planned (2026-12-16).
  const points = [
    ['server', 'Your servers, cloud planned', 'Run it on-premises. A hosted PVADE Cloud is planned.'],
    ['users', 'Organizations and roles', 'Data is separated per organization; roles control who may do what.'],
    ['terminal', 'SDK, API and CLI', 'Generate documents from .NET, over REST or in build pipelines.'],
    ['shield', 'Checked output', 'Validation for accessible PDFs and e-invoices before delivery.'],
  ];
  return `
    <section class="co-section" id="teams">
      <div class="co-container">
        <p class="co-kicker">Built for teams</p>
        <h2>Fits how you run software.</h2>
        <ul class="co-points">
          ${points.map(([name, title, text]) => `<li><span class="co-points__icon">${icon(name, 20)}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}
        </ul>
      </div>
    </section>
  `;
}

function renderWorksWith(ref) {
  if (ref === 'demos') return { title: 'Demos', href: siteLinks.demo, label: 'Open demos' };
  if (ref.startsWith('docs:')) return { title: 'Documentation', href: `${siteLinks.documentation}#${ref.slice(5)}`, label: 'Read docs' };
  const product = productBySlug(ref);
  return { title: product.title, href: productHref(product.slug), label: product.title };
}

function renderProductsPage() {
  const fit = [
    ['Generate invoices, reports or letters from data', 'generator', 'Designer, Code'],
    ['Work with workbook data and export it', 'spreadsheet', 'Import'],
    ['Replace DevExpress, Syncfusion, ActiveReports …', 'generator', 'Migration'],
    ['Check PDFs before they go out', 'generator', 'PDF Viewer, E-invoices'],
    ['Turn existing files into templates', 'generator', 'Import, Designer'],
  ];
  const toolCards = [
    ...products.filter((product) => product.kind === 'tool').map((tool) => ({ icon: tool.icon, title: tool.title, text: tool.text, href: productHref(tool.slug), note: 'Page · demo · docs' })),
    { icon: 'code', title: 'Code', text: 'Work on the same template as JSON or C# next to a live preview.', href: `${siteLinks.documentation}#code-path`, note: 'Documentation' },
    { icon: 'dollar', title: 'E-invoices', text: 'Create and check e-invoices inside the PDF product.', href: null, note: 'Part of PDF documents' },
  ];
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Products']])}
        <h1>Two products. One document model.</h1>
        <p class="co-lede">PDF documents and spreadsheets share templates, data binding and tooling. Start with the product that matches your work; the tools below come with it.</p>
      </div>
    </section>
    <section class="co-section co-section--tight" id="products">
      <div class="co-container co-product-big-grid">
        ${products.filter((product) => product.kind === 'product').map((product) => `
          <article class="co-product-big">
            <div class="co-product-big__picture"><img src="${product.image}" alt="${product.imageAlt}" width="1280" height="720" loading="lazy" decoding="async"></div>
            <div class="co-product-big__body">
              ${pvadeLogo({ product: product.logo, alt: product.brand, className: 'co-product-card__logo' })}
              <h2>${product.title}</h2>
              <p>${product.text}</p>
              <ul class="co-checks">${(product.slug === 'generator'
                ? ['Visual designer and code (JSON, C#)', 'Data binding, tables, charts, barcodes', 'Accessible PDFs and e-invoices']
                : product.fit).map((point) => `<li>${icon('check', 16)}<span>${point}</span></li>`).join('')}</ul>
              <div class="co-product-big__links">
                <a class="co-button co-button--primary co-button--small" href="${productHref(product.slug)}">Explore ${product.brand}</a>
                <a class="co-more" href="${siteLinks.demo}${demoRoute(product.demo)}">Open demo ${icon('arrow', 14)}</a>
                <a class="co-more" href="${docsHref(product)}">Read docs</a>
              </div>
            </div>
          </article>`).join('')}
      </div>
    </section>
    <section class="co-section co-section--soft" id="tools">
      <div class="co-container">
        <p class="co-kicker">Tools on the platform</p>
        <h2>The tools you work with.</h2>
        <ul class="co-tool-grid">
          ${toolCards.map((tool) => `
            <li class="co-tool-card">
              <span class="co-tool__icon co-tool__icon--large">${icon(tool.icon, 22)}</span>
              <h3>${tool.href ? `<a href="${tool.href}">${tool.title}</a>` : tool.title}</h3>
              <p>${tool.text}</p>
              <span class="co-tool-card__note">${tool.note}</span>
            </li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="co-section" id="which-one">
      <div class="co-container">
        <p class="co-kicker">Which one fits?</p>
        <h2>Start from what you need to do.</h2>
        <div class="co-table-wrap">
          <table class="co-fit-table">
            <thead><tr><th scope="col">You want to …</th><th scope="col">Product</th><th scope="col">Tools you will use</th></tr></thead>
            <tbody>${fit.map(([need, slug, tools]) => `<tr><td>${need}</td><td><a href="${productHref(slug)}">${productBySlug(slug).title}</a></td><td>${tools}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    </section>
    ${renderTrialCallout()}
  `;
}

function renderProductDetailPage(product) {
  if (!product) return renderProductsPage();
  const mark = product.kind === 'product'
    ? pvadeLogo({ product: product.logo, alt: product.brand, className: 'co-detail__logo' })
    : `<span class="co-detail__tool">${icon(product.icon, 34)}</span>`;
  const picture = product.image
    ? renderBrowserShot(product.image, product.imageAlt, 'co-shot--detail')
    : `<div class="co-detail__placeholder" aria-hidden="true">${icon(product.icon, 80)}</div>`;
  return `
    <section class="co-detail-head" id="${product.slug}">
      <div class="co-container co-detail-head__grid">
        <div>
          ${renderCrumbs([['Home', siteLinks.company], ['Products', companyPage('products')], [product.title]])}
          <div class="co-detail__mark">${mark}</div>
          <p class="co-kicker">${product.kicker}</p>
          <h1>${product.title}</h1>
          <p class="co-lede">${product.detail}</p>
          <div class="co-actions">
            <a class="co-button co-button--primary" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>
            ${product.demo ? `<a class="co-button co-button--outline" href="${siteLinks.demo}${demoRoute(product.demo)}">${icon('play', 14)} Open demo</a>` : ''}
            <a class="co-button co-button--outline" href="${docsHref(product)}">Read docs</a>
          </div>
        </div>
        ${picture}
      </div>
    </section>
    <div class="co-container">
      <div class="co-fit-bar">
        <strong>Best fit</strong>
        <ul>${product.fit.map((item) => `<li>${icon('check', 16)}<span>${item}</span></li>`).join('')}</ul>
      </div>
    </div>
    <section class="co-section">
      <div class="co-container co-detail-columns">
        <div>
          <p class="co-kicker">Typical workflows</p>
          <h2>What teams do with it</h2>
          <ol class="co-numbered">${product.workflows.map((item) => `<li>${item}</li>`).join('')}</ol>
        </div>
        <div>
          <p class="co-kicker">Core capabilities</p>
          <h2>What is included</h2>
          <ul class="co-capabilities">${product.capabilities.map((item) => `<li>${icon('check', 18)}<span>${item}</span></li>`).join('')}</ul>
        </div>
      </div>
    </section>
    <section class="co-section co-section--soft">
      <div class="co-container">
        <p class="co-kicker">Works with</p>
        <h2>Connected to the rest of the platform</h2>
        <ul class="co-works">${product.works.map(([ref, text]) => {
          const target = renderWorksWith(ref);
          return `<li><h3>${target.title}</h3><p>${text}</p><a class="co-more" href="${target.href}">${target.label} ${icon('arrow', 14)}</a></li>`;
        }).join('')}</ul>
      </div>
    </section>
    ${product.demo ? `
    <section class="co-section">
      <div class="co-container">
        <div class="co-demo">
          <div class="co-demo__body">
            <p class="co-kicker">See it working</p>
            <h2>${product.demoTitle}</h2>
            <p>${product.demoText}</p>
            <div class="co-actions">
              <a class="co-button co-button--primary" href="${siteLinks.demo}${demoRoute(product.demo)}">Open demo</a>
              <a class="co-button co-button--outline" href="${docsHref(product)}">Read the guide</a>
            </div>
          </div>
          <div class="co-demo__picture" aria-hidden="true">${icon(product.kind === 'product' ? 'file' : product.icon, 72)}</div>
        </div>
      </div>
    </section>
` : ''}
    ${renderTrialCallout()}
  `;
}

function renderPricingPage() {
  const faq = [
    ['How long is the trial?', '30 days with full product access.'],
    ['Do I need a credit card?', 'No. You register with PVADE Account and start right away.'],
    ['Can we move from DevExpress, Syncfusion, ActiveReports …?', 'Yes – migration converters and diagnostics cover known patterns, and gaps are listed. Start with a migration assessment.'],
  ];
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Pricing']])}
        <h1>Start free. Grow into a team or enterprise rollout.</h1>
        <p class="co-lede">Every path starts with the full product. Choose how your team adopts PVADE – evaluate it, build with it, or plan a larger migration.</p>
      </div>
    </section>
    <section class="co-section co-section--tight" id="plans">
      <div class="co-container">
        <div class="co-plans">
          ${pricingTiers.map((tier) => `
            <article class="co-plan${tier.featured ? ' co-plan--featured' : ''}">
              ${tier.featured ? '<span class="co-plan__badge">Start here</span>' : ''}
              <h2>${tier.title}</h2>
              <p class="co-plan__for">${tier.bestFor}</p>
              ${tier.price
                ? `<p class="co-plan__price">${tier.price.amount}<small>${tier.price.note}</small></p>`
                : '<p class="co-plan__price co-plan__price--tba"><span>Price to be announced</span></p>'}
              <p>${tier.text}</p>
              <ul class="co-checks">${tier.features.map((feature) => `<li>${icon('check', 16)}<span>${feature}</span></li>`).join('')}</ul>
              <a class="co-button ${tier.featured ? 'co-button--primary' : 'co-button--outline'}" href="${tier.href}">${tier.cta}</a>
            </article>`).join('')}
        </div>
        <p class="co-plan-note" role="note">${icon('info', 20)}<span><strong>Prices are being finalized.</strong> Until they are published here, talk to us for a quote – the trial is available now.</span></p>
      </div>
    </section>
    <section class="co-section co-section--soft" id="migration-projects">
      <div class="co-container">
        <div class="co-callout">
          <div>
            <p class="co-kicker">Migration-heavy projects</p>
            <h2>Replacing an existing provider stack?</h2>
            <p>Start with an Enterprise conversation. The useful first step is usually a migration assessment, not a generic license quote.</p>
          </div>
          <div class="co-actions">
            <a class="co-button co-button--primary" href="${companyPage('contact')}">Plan a migration</a>
            <a class="co-button co-button--outline" href="${siteLinks.documentation}#migration">Migration guides</a>
          </div>
        </div>
      </div>
    </section>
    <section class="co-section" id="questions">
      <div class="co-container">
        <p class="co-kicker">Questions</p>
        <h2>Before you start</h2>
        <div class="co-faq">
          ${faq.map(([question, answer]) => `<details><summary>${question}${icon('chevron', 18)}</summary><p>${answer}</p></details>`).join('')}
        </div>
      </div>
    </section>
    ${renderTrialCallout()}
  `;
}

// Company details (decision I, 2026-12-08): the page points to the Imprint, which shows the legal entity from the
// Legal API, until the owner provides entity, location and founding year for this page.
function renderAboutPage() {
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['About']])}
        <h1>Built for teams modernizing document-heavy software.</h1>
        <p class="co-lede">PVADE makes document automation less fragmented: one family for generating output, migrating legacy providers, importing files, reviewing PDFs and connecting spreadsheet-backed workflows.</p>
      </div>
    </section>
    <section class="co-section" id="about">
      <div class="co-container co-story">
        <div>
          <p class="co-kicker">Why PVADE exists</p>
          <h2>Document stacks grow by accident.</h2>
          <p>One library for PDF generation, one reporting designer, one viewer, one spreadsheet workflow – and a set of migration scripts nobody wants to touch.</p>
          <p>PVADE exists to make those flows deliberate and connected.</p>
        </div>
        <blockquote class="co-quote"><p>Documents are product behavior – not side effects.</p><footer>The idea behind every PVADE product.</footer></blockquote>
      </div>
    </section>
    <section class="co-section co-section--soft" id="principles">
      <div class="co-container">
        <p class="co-kicker">How we work</p>
        <h2>Three principles</h2>
        <ol class="co-principles">
          ${aboutPrinciples.map((item) => `<li><h3>${item.title}</h3><p>${item.text}</p></li>`).join('')}
        </ol>
      </div>
    </section>
    <section class="co-section" id="audience">
      <div class="co-container co-about-grid">
        <article class="co-about-card">
          <p class="co-kicker">Who it is for</p>
          <h3>.NET teams building business software</h3>
          <p>Internal platforms, reporting systems, migration tooling and document-heavy workflows where correctness and maintainability matter.</p>
        </article>
        <article class="co-about-card">
          <p class="co-kicker">How we build it</p>
          <h3>Focused products, one document model</h3>
          <p>Focused products, shared document models, provider-aware migration paths and public demos that keep product claims testable.</p>
        </article>
        <p class="co-company-facts">${icon('info', 18)}<span>The legal entity behind PVADE is listed in the <a href="${companyPage('imprint')}">Imprint</a>.</span></p>
      </div>
    </section>
    <section class="co-section co-section--closing">
      <div class="co-container">
        <div class="co-cta">
          <div>
            <h2>Talk to the team behind PVADE.</h2>
            <p>Questions about fit, migration or rollout – or just try it.</p>
          </div>
          <div class="co-actions">
            <a class="co-button co-button--light" href="${companyPage('contact')}">Contact sales</a>
            <a class="co-button co-button--ghost" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderSupportPage() {
  const paths = [
    { icon: 'book', title: 'Documentation', text: 'Guides for generator, designer, viewer, importer, spreadsheet and migration work.', cta: 'Open documentation', href: siteLinks.documentation },
    { icon: 'play', title: 'Demos', text: 'Runnable examples to see how a workflow behaves before you build it.', cta: 'Explore demos', href: siteLinks.demo },
    { icon: 'mail', title: 'Write to support', text: 'Questions about your setup or something that does not work as expected.', cta: companyContactEmail, href: contactMail('PVADE support request'), main: true },
    { icon: 'repeat', title: 'Migration review', text: 'Bring provider code, report files or spreadsheet workflows and review them with the team.', cta: 'Contact sales', href: companyPage('contact') },
  ];
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Support']])}
        <h1>How can we help?</h1>
        <p class="co-lede">Find answers in the documentation and demos, write to support, or bring a migration question to the team.</p>
      </div>
    </section>
    <section class="co-section co-section--tight" id="support">
      <div class="co-container">
        <ul class="co-support-paths">
          ${paths.map((item) => `
            <li class="co-support-path${item.main ? ' co-support-path--main' : ''}">
              <span class="co-tool__icon co-tool__icon--large">${icon(item.icon, 22)}</span>
              <h2>${item.title}</h2>
              <p>${item.text}</p>
              <a class="co-more" href="${item.href}">${item.cta} ${icon('arrow', 14)}</a>
            </li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="co-section co-section--soft" id="topics">
      <div class="co-container co-support-grid">
        <div>
          <p class="co-kicker">Common topics</p>
          <h2>Start with the right guide</h2>
          <ul class="co-topics">
            ${supportTopics.map((topic) => `<li><a href="${topic.href}"><span>${topic.title}<small>${topic.guide}</small></span>${icon('arrow', 16)}</a></li>`).join('')}
          </ul>
        </div>
        <aside class="co-contact__side" aria-label="Customers and preparation">
          <div class="co-side-box co-side-box--plain">
            <h3>Already a customer?</h3>
            <p>Sign in to manage your account, organization and licenses.</p>
            <a class="co-button co-button--primary" href="${signInUrl()}">Sign in</a>
          </div>
          <div class="co-side-box">
            <h3>Before you write</h3>
            <ul>
              <li>The product and version (shown in the footer and the app).</li>
              <li>What you did, what you expected, what happened.</li>
              <li>A sample file without personal or confidential data, if possible.</li>
            </ul>
          </div>
          <div class="co-side-box">
            <h3>Security and hosting</h3>
            <p>How PVADE handles documents, accounts and browser storage, and how to report a security problem.</p>
            <a href="${companyPage('security')}">${icon('shield', 16)} Security and hosting</a>
          </div>
        </aside>
      </div>
    </section>
  `;
}

function renderContactPage() {
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Contact sales']])}
        <h1>Talk to the PVADE team.</h1>
        <p class="co-lede">Tell us what you are building and what you are replacing – we route you to the right conversation.</p>
      </div>
    </section>
    <section class="co-section co-section--tight" id="contact">
      <div class="co-container co-contact">
        <div class="co-contact__paths">
          ${contactPaths.map((item) => `
            <article class="co-contact-path">
              <span class="co-tool__icon co-tool__icon--large">${icon(item.icon, 22)}</span>
              <div><h2>${item.title}</h2><p>${item.text}</p></div>
              <a class="co-button co-button--outline co-button--small" href="${contactMail(item.subject)}">${item.cta} ${icon('arrow', 14)}</a>
            </article>`).join('')}
          <p class="co-contact__mail">${icon('mail', 16)}<span>The buttons open your e-mail program with a prepared subject. You can also write to <a href="mailto:${companyContactEmail}">${companyContactEmail}</a>.</span></p>
        </div>
        <aside class="co-contact__side" aria-label="More ways forward">
          <div class="co-side-box">
            <h3>Useful context to prepare</h3>
            <ul>
              <li>Which provider, report designer, PDF SDK or spreadsheet workflow you use today.</li>
              <li>Which documents matter most: invoices, reports, forms, statements, receipts.</li>
              <li>Whether the first goal is generation, migration, import, viewer review or spreadsheets.</li>
            </ul>
          </div>
          <div class="co-side-box">
            <h3>Not a sales question?</h3>
            <a href="${siteLinks.documentation}">${icon('book', 16)} Documentation</a>
            <a href="${siteLinks.demo}">${icon('play', 16)} Try the demos</a>
            <a href="${companyPage('support')}">${icon('users', 16)} Support</a>
          </div>
          <div class="co-side-box co-side-box--plain">
            <h3>Want to try it first?</h3>
            <p>30 days, full product, no credit card.</p>
            <a class="co-button co-button--primary" href="${appendCampaignParams(`${siteLinks.account}register`)}">Start free trial</a>
          </div>
        </aside>
      </div>
    </section>
  `;
}

// Legal pages (step 5): only the frame is redesigned. Texts, versions, notices and the hooks the Legal API
// hydration fills (data-legal-*, .pvad-company-legal-notice) stay as they were.
function renderLegalPage(kind) {
  const page = legalPages[kind] || legalPages.terms;
  const current = legalDocumentNavigation.find((item) => item.kind === kind);
  return `
    <section class="co-page-head">
      <div class="co-container">
        ${renderCrumbs([['Home', siteLinks.company], ['Legal'], [current?.label ?? page.title]])}
        <h1>${page.title}</h1>
        <p class="co-lede">${page.text}</p>
      </div>
    </section>
    <section class="co-section co-section--tight" id="${kind}">
      <div class="co-container co-legal">
        <details class="co-legal__picker pvad-company-legal-sidebar" open>
          <summary><span>${current?.label ?? page.title}</span>${icon('chevron', 18)}</summary>
          <nav aria-label="Legal document navigation">
            <h2>Legal documents</h2>
            ${legalDocumentNavigation.map((item) => `
              <a href="${item.href}"${item.kind === kind ? ' aria-current="page"' : ''}>${item.label}</a>
            `).join('')}
          </nav>
        </details>
        <div class="co-legal__main pvad-company-legal-main">
          <section class="pvad-company-legal-metadata" data-legal-metadata aria-label="Document status">
            <p role="status">Loading verified publication details...</p>
          </section>
          <article class="pvad-company-legal-grid" data-legal-content>
            ${renderLegalSections(page.sections)}
          </article>
          <div class="pvad-company-legal-notice" role="note">
            <strong>${page.notice}</strong>
          </div>
          <section class="pvad-company-legal-history" id="version-history" aria-labelledby="legal-history-title">
            <div>
              <p class="co-kicker">Change transparency</p>
              <h2 id="legal-history-title">Version history</h2>
              <p>Published versions remain available as an immutable public record.</p>
            </div>
            <div data-legal-history aria-live="polite">
              <p>Loading published versions...</p>
            </div>
          </section>
        </div>
        <aside class="co-legal__aside" aria-label="On this page">
          <nav class="co-legal__toc" data-legal-toc hidden aria-labelledby="legal-toc-title">
            <h2 id="legal-toc-title">On this page</h2>
            <ol data-legal-toc-list></ol>
          </nav>
          <div class="co-legal__tools">
            <button type="button" class="co-legal__tool" data-legal-print>${icon('printer', 16)} Print or save as PDF</button>
            <a class="co-legal__tool" href="#version-history">${icon('clock', 16)} Version history</a>
          </div>
        </aside>
      </div>
    </section>
  `;
}

// "On this page" (decision J): built from the section headings of the published text. Headings without an id get
// one derived from their text; the wording itself is never changed. No headings, no list.
function renderLegalToc() {
  const toc = document.querySelector('[data-legal-toc]');
  const list = document.querySelector('[data-legal-toc-list]');
  const content = document.querySelector('[data-legal-content]');
  if (!toc || !list || !content) return;
  const used = new Set();
  const headings = [...content.querySelectorAll('h2')].filter((heading) => heading.textContent.trim());
  const items = headings.map((heading) => {
    if (!heading.id) {
      const base = `section-${heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part'}`;
      let id = base;
      for (let n = 2; used.has(id) || document.getElementById(id); n += 1) id = `${base}-${n}`;
      heading.id = id;
    }
    used.add(heading.id);
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent.trim();
    item.append(link);
    return item;
  });
  list.replaceChildren(...items);
  toc.hidden = items.length < 2;
}

function bindLegalTools() {
  document.querySelector('[data-legal-print]')?.addEventListener('click', () => window.print());
  // The document picker is open on wide screens and a collapsible choice on phones, like the footer groups.
  syncOnWideScreens('.co-legal__picker');
}

function renderHomePage() {
  return `
    ${renderHeroSection()}
    ${renderProductsSection()}
    ${renderStepsSection()}
    ${renderMigrationSection()}
    ${renderExamplesSection()}
    ${renderTeamsSection()}
    ${renderTrialCallout()}
  `;
}

function renderMainContent() {
  if (currentRoute.section?.startsWith('product:')) {
    const slug = currentRoute.section.split(':')[1];
    return renderProductDetailPage(products.find((product) => product.slug === slug));
  }
  switch (currentRoute.section) {
    case 'products':
      return renderProductsPage();
    case 'pricing':
      return renderPricingPage();
    case 'about':
      return renderAboutPage();
    case 'support':
      return renderSupportPage();
    case 'contact':
      return renderContactPage();
    case 'security':
      return renderSecurityPage({ contactEmail: companyContactEmail, contactHref: contactMail('PVADE security report') });
    case 'terms':
      return renderLegalPage('terms');
    case 'privacy':
      return renderLegalPage('privacy');
    case 'license':
      return renderLegalPage('license');
    case 'cookie-storage':
      return renderLegalPage('cookie-storage');
    case 'imprint':
      return renderLegalPage('imprint');
    case 'withdrawal':
      return renderLegalPage('withdrawal');
    case 'dpa':
      return renderLegalPage('dpa');
    default:
      return renderHomePage();
  }
}

if (!routeExists) {
  document.querySelector('#app').innerHTML = renderStatusPage('notFound', {
    product: 'PVADE Company',
    title: 'We can’t find that page',
    message: 'The address may be wrong, or the page has moved. These links lead to the most visited places.',
    primaryLabel: 'Go to the homepage',
    homeHref: siteLinks.company,
    supportHref: companyPage('support'),
    secondaryHref: companyPage('support'),
    secondaryLabel: 'Contact support',
    header: renderSiteHeader({ signedIn: isSignedIn() }),
    footer: renderSiteFooter(),
    links: [
      { title: 'Products', text: 'PDF documents, spreadsheets and tools', href: companyPage('products') },
      { title: 'Documentation', text: 'Guides, API reference, migration', href: siteLinks.documentation },
      { title: 'Try PVADE', text: 'Interactive demos in the browser', href: siteLinks.demo },
      { title: 'Pricing', text: '30-day trial, plans for teams', href: companyPage('pricing') },
    ],
    allowedOrigins: [siteLinks.documentation, siteLinks.demo].map((href) => new URL(href).origin).join(','),
  });
  bindSiteHeader();
  bindStatusPage();
} else {
  document.querySelector('#app').innerHTML = `
    <div class="pvad-site pvad-site--company">
      <a class="co-skip-link" href="#co-main">Skip to content</a>
      ${renderSiteHeader({ active: headerActive(), signedIn: isSignedIn() })}
      <main class="pvad-site-main" id="co-main" tabindex="-1">
        ${renderMainContent()}
      </main>

      ${renderSiteFooter()}
    </div>
  `;
}

function formatLegalDate(value, includeTime = false) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'long',
    ...(includeTime ? { timeStyle: 'short' } : {}),
  }).format(new Date(value));
}

function appendLegalMetadata(container, label, value, code = false) {
  const group = document.createElement('div');
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  if (code) {
    const codeElement = document.createElement('code');
    codeElement.textContent = value;
    description.append(codeElement);
  } else {
    description.textContent = value;
  }
  group.append(term, description);
  container.append(group);
}

function renderLegalMetadata(result, requestedVersion) {
  const container = document.querySelector('[data-legal-metadata]');
  if (!container) return;
  const legalDocument = result.document;
  const status = document.createElement('div');
  status.className = 'pvad-company-legal-publication-status';
  const badge = document.createElement('span');
  badge.className = `pvad-status ${result.source === 'live' ? 'pvad-status--ready' : 'pvad-status--planned'}`;
  badge.textContent = requestedVersion ? 'Archived publication' : result.source === 'live' ? 'Current publication' : 'Verified snapshot';
  const statusText = document.createElement('span');
  statusText.textContent = result.source === 'live'
    ? 'Loaded from the public Legal API.'
    : `API unavailable. Snapshot generated ${formatLegalDate(result.generatedAt, true)}${result.stale ? ' and older than 30 days.' : '.'}`;
  status.append(badge, statusText);

  const details = document.createElement('dl');
  details.className = 'co-legal-facts';
  appendLegalMetadata(details, 'Version', legalDocument.version);
  appendLegalMetadata(details, 'Effective', formatLegalDate(legalDocument.effectiveAt));
  appendLegalMetadata(details, 'Language', `${legalDocument.locale.toUpperCase()} · ${legalDocument.isAuthoritative ? 'Authoritative' : 'Convenience translation'}`);

  // The content hash matters for verification, not for reading: it stays available under "Technical details".
  const technical = document.createElement('details');
  technical.className = 'co-legal-technical';
  const technicalSummary = document.createElement('summary');
  technicalSummary.textContent = 'Technical details';
  const technicalList = document.createElement('dl');
  appendLegalMetadata(technicalList, 'Content hash', legalDocument.contentHash, true);
  technical.append(technicalSummary, technicalList);

  const summary = document.createElement('p');
  summary.className = 'pvad-company-legal-change-summary';
  const summaryLabel = document.createElement('strong');
  summaryLabel.textContent = 'Change summary: ';
  summary.append(summaryLabel, legalDocument.changeSummary || 'No public change summary was provided for this version.');
  container.replaceChildren(status, details, technical, summary);
}

function renderLegalHistory(kind, history, selectedVersion) {
  const container = document.querySelector('[data-legal-history]');
  if (!container) return;
  const list = document.createElement('ol');
  list.className = 'pvad-company-legal-version-list';
  for (const version of history.versions) {
    const item = document.createElement('li');
    const heading = document.createElement('div');
    const link = document.createElement('a');
    const isCurrent = version.version === history.currentVersion;
    const isSelected = version.version === (selectedVersion || history.currentVersion);
    link.href = isCurrent
      ? window.location.pathname
      : `${window.location.pathname}?version=${encodeURIComponent(version.version)}`;
    link.textContent = `Version ${version.version}`;
    if (isSelected) link.setAttribute('aria-current', 'page');
    const badge = document.createElement('span');
    badge.className = `pvad-status ${isCurrent ? 'pvad-status--ready' : 'pvad-status--planned'}`;
    badge.textContent = isCurrent ? 'Current' : 'Archived';
    heading.append(link, badge);

    const effective = document.createElement('p');
    effective.textContent = `Effective ${formatLegalDate(version.effectiveAt)}`;
    const summary = document.createElement('p');
    summary.textContent = version.changeSummary || 'No public change summary was provided.';
    item.append(heading, effective, summary);
    list.append(item);
  }
  container.replaceChildren(list);
}

async function hydratePublishedLegalDocument(kind) {
  if (!legalPages[kind]) return;
  const requestedVersion = new URLSearchParams(window.location.search).get('version');
  try {
    const result = requestedVersion
      ? await loadPublishedLegalVersion({ kind, version: requestedVersion, locale: 'en' })
      : await loadPublishedLegalDocument({ kind, locale: 'en' });
    const legalDocument = result.document;
    const content = document.querySelector('[data-legal-content]');
    if (!content) return;
    content.className = 'pvad-company-legal-document';
    content.dataset.legalSource = result.source;
    content.innerHTML = legalDocument.renderedHtml;
    renderLegalMetadata(result, requestedVersion);
    renderLegalToc();
    const notice = document.querySelector('.pvad-company-legal-notice strong');
    if (notice) {
      notice.textContent = requestedVersion
        ? `You are reading an archived version. Version ${legalDocument.version} is preserved for reference and does not replace the current publication.`
        : result.source === 'live'
          ? 'This is the current verified publication.'
          : 'This verified snapshot remains readable during the API outage. Transactions requiring current-version verification remain disabled.';
    }

    try {
      const history = await loadPublishedLegalHistory({ kind, locale: 'en' });
      renderLegalHistory(kind, history, requestedVersion);
    } catch {
      const historyContainer = document.querySelector('[data-legal-history]');
      if (historyContainer)
        historyContainer.innerHTML = '<p>Version history is temporarily unavailable while the Legal API cannot be reached.</p>';
    }
  } catch {
    const content = document.querySelector('[data-legal-content]');
    if (content) {
      content.className = 'pvad-company-legal-document pvad-company-legal-document--unavailable';
      content.dataset.legalSource = 'unavailable';
      content.innerHTML = `
        <section role="status" aria-live="polite">
          <h2>Verified legal content is temporarily unavailable</h2>
          <p>Neither the Legal API nor its last-known-good published snapshot could be verified. Please try again later.</p>
        </section>
      `;
    }
    const notice = document.querySelector('.pvad-company-legal-notice strong');
    if (notice)
      notice.textContent = 'Registration and other transactions requiring current legal versions remain disabled.';
    const metadata = document.querySelector('[data-legal-metadata]');
    if (metadata)
      metadata.innerHTML = '<p role="alert">Publication details could not be verified.</p>';
    const history = document.querySelector('[data-legal-history]');
    if (history)
      history.innerHTML = '<p>Version history is temporarily unavailable.</p>';
  }
}

bindSiteHeader();
bindLegalTools();
initializeStorageNotice();
hydratePublishedLegalDocument(currentRoute.section);
