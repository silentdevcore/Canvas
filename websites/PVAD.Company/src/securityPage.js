import { icon, renderCrumbs } from '../../shared/siteChrome.js';
import { companyPage, siteLinks } from '../../shared/siteLinks.js';

// Security and hosting (proposal H1–H5, checklists/Security-Page.md). Every statement comes from the published
// legal texts in main.js, the cookie and storage policy or the demos; open legal points are marked "Pending".
const securityLastUpdated = '16 December 2026';

const securityFacts = [
  { icon: 'server', title: 'Your own servers', text: 'Run PVADE on-premises. A hosted PVADE Cloud is planned.' },
  { icon: 'clock', title: 'Queued files are deleted', text: 'After download, or at the latest after 24 hours. Results you choose to keep: seven days.' },
  { icon: 'eye', title: 'No marketing tracking', text: 'No analytics or marketing cookies. Only minimized technical telemetry for reliability and security.' },
  { icon: 'lock', title: 'Protected sessions', text: 'Sign-in cookies that scripts cannot read, ending after at most eight hours without activity.' },
];

const securitySections = [
  {
    id: 'documents', icon: 'file', title: 'Your documents', moreLabel: 'Privacy Notice', moreHref: companyPage('privacy'),
    lead: 'Files, templates, code and spreadsheet data are processed only for the operation you start. You keep your content.',
    points: [
      { text: 'Queued files are deleted after download or within 24 hours.' },
      { text: 'If you choose to keep results, they are kept for seven days.' },
      { text: 'Final retention periods for accounts, templates and backups are being set.', pending: true },
    ],
  },
  {
    id: 'accounts', icon: 'users', title: 'Accounts and access', moreLabel: 'Terms', moreHref: companyPage('terms'),
    lead: 'Work happens inside an organization. Roles and permissions decide who may open, create or administer what.',
    points: [
      { text: 'Access follows the active organization and your permissions in it.' },
      { text: 'Signed-in requests are protected against forgery from other websites.' },
      { text: 'Signing out or switching organization clears temporary work in the browser.' },
    ],
  },
  {
    id: 'browser', icon: 'layout', title: 'What stays in your browser', moreLabel: 'Cookie and storage policy', moreHref: companyPage('cookie-storage'),
    lead: 'PVADE uses only first-party storage. There are no analytics or marketing cookies.',
    points: [
      { text: 'Language and interface choices stay until you change them.' },
      { text: 'Local working copies belong to one user and organization.' },
      { text: 'Hand-overs between apps, such as opening a PDF in the viewer, expire after five minutes.' },
    ],
  },
  {
    id: 'demos', icon: 'play', title: 'Demos', moreLabel: 'Try PVADE', moreHref: siteLinks.demo,
    lead: 'The public demos work without an account and use sample data only.',
    points: [
      { text: 'The PDF viewer demo opens files in your browser; they are not uploaded.' },
      { text: 'Examples were generated when the site was built, not from your input.' },
    ],
  },
];

const securityDocuments = [
  { title: 'Privacy Notice', text: 'Which personal and customer data PVADE processes.', href: companyPage('privacy') },
  { title: 'Data processing agreement', text: 'For organizations processing customer content.', href: companyPage('dpa'), pending: true },
  { title: 'Cookie and storage policy', text: 'Every cookie and browser key, with its retention.', href: companyPage('cookie-storage') },
  { title: 'Terms', text: 'Rights and responsibilities for PVADE services.', href: companyPage('terms') },
];

const pendingBadge = '<span class="co-pending">Pending</span>';
// The hosted service is not available yet: no provider or region is chosen (owner decision, 2026-12-16).
const plannedBadge = '<span class="co-pending co-pending--planned">Planned</span>';

export function renderSecurityPage({ contactEmail, contactHref }) {
  const tocLinks = [
    ...securitySections.map((section) => [section.id, section.title]),
    ['hosting', 'Cloud or your own servers'],
    ['report', 'Report a problem'],
    ['documents-legal', 'Privacy and contracts'],
  ];
  return `
    <section class="co-page-head">
      <div class="co-container co-security-head">
        ${renderCrumbs([['Home', siteLinks.company], ['Support', companyPage('support')], ['Security and hosting']])}
        <div class="co-security-head__row">
          <div class="co-security-head__text">
            <p class="co-kicker">Security and hosting</p>
            <h1>How PVADE handles your documents and accounts</h1>
            <p class="co-lede">What happens to the files you process, what stays in your browser, where PVADE runs and how to report a security problem.</p>
          </div>
          <div class="co-security-head__side">
            <a class="co-button co-button--primary" href="#report">Report a security problem</a>
            <a class="co-button co-button--outline" href="#documents-legal">Privacy and contract documents</a>
            <p>Last updated ${securityLastUpdated}. Points marked ${pendingBadge} are still being finalized with legal review.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="co-security-facts" aria-label="At a glance">
      <div class="co-container">
        <ul class="co-security-facts__list">
          ${securityFacts.map((fact) => `
            <li>
              <span class="co-tool__icon">${icon(fact.icon, 20)}</span>
              <strong>${fact.title}</strong>
              <span>${fact.text}</span>
            </li>`).join('')}
        </ul>
      </div>
    </section>

    <div class="co-container co-security">
      <nav class="co-security__toc" aria-label="On this page">
        <h2>On this page</h2>
        <ul>${tocLinks.map(([id, title]) => `<li><a href="#${id}">${title}</a></li>`).join('')}</ul>
      </nav>
      <div class="co-security__body">
        ${securitySections.map((section) => `
          <section class="co-security-card" id="${section.id}" aria-labelledby="${section.id}-title">
            <div class="co-security-card__head">
              <span class="co-points__icon">${icon(section.icon, 20)}</span>
              <h2 id="${section.id}-title">${section.title}</h2>
            </div>
            <p>${section.lead}</p>
            <ul class="co-security-card__points">
              ${section.points.map((point) => `<li>${icon('check', 18)}<span>${point.text}${point.pending ? ` ${pendingBadge}` : ''}</span></li>`).join('')}
            </ul>
            <a class="co-more" href="${section.moreHref}">${section.moreLabel} ${icon('arrow', 14)}</a>
          </section>`).join('')}

        <section class="co-security-hosting" id="hosting" aria-labelledby="hosting-title">
          <h2 id="hosting-title">Cloud or your own servers</h2>
          <p>Run PVADE on-premises today. A hosted PVADE Cloud is planned; its provider and region are not chosen yet. Who is responsible for what:</p>
          <div class="co-security-hosting__grid">
            <div class="co-security-hosting__option">
              <p class="co-kicker">PVADE Cloud ${plannedBadge}</p>
              <h3>We will run it for you</h3>
              <dl>
                <dt>Data location</dt><dd>Database, file storage, OCR and monitoring will run in the selected PVADE Server region. ${pendingBadge}</dd>
                <dt>Other providers</dt><dd>Mail, backups and external monitoring only after provider, region and contract review.</dd>
                <dt>Updates</dt><dd>Will be applied by PVADE, with release notes in every app.</dd>
              </dl>
            </div>
            <div class="co-security-hosting__option co-security-hosting__option--own">
              <p class="co-kicker">On-premises</p>
              <h3>You run it on your servers</h3>
              <dl>
                <dt>Data location</dt><dd>Your own infrastructure.</dd>
                <dt>Your tasks</dt><dd>Allowed sign-in addresses, TLS, mail and backups.</dd>
                <dt>Guidance</dt><dd><a href="${siteLinks.documentation}">PVADE documentation</a></dd>
              </dl>
            </div>
          </div>
        </section>

        <section class="co-security-report" id="report" aria-labelledby="report-title">
          <div class="co-security-report__text">
            <p class="co-security-report__kicker">Report a security problem</p>
            <h2 id="report-title">Found a weakness? Tell us directly.</h2>
            <p>Write to us before you share details publicly, so we can fix the problem first.</p>
            <a class="co-button co-security-report__mail" href="${contactHref}">${icon('mail', 16)} ${contactEmail}</a>
          </div>
          <div class="co-security-report__include">
            <h3>Please include</h3>
            <ul>
              <li>The product and version (shown in the footer and the app).</li>
              <li>Steps to reproduce and what you observed.</li>
              <li>No real customer or personal data. Use sample files.</li>
            </ul>
          </div>
        </section>

        <section class="co-security-docs" id="documents-legal" aria-labelledby="documents-legal-title">
          <h2 id="documents-legal-title">Privacy and contract documents</h2>
          <ul>
            ${securityDocuments.map((doc) => `
              <li><a href="${doc.href}"><strong>${doc.title} ${icon('arrow', 14)}</strong><span>${doc.text}${doc.pending ? ` ${pendingBadge}` : ''}</span></a></li>`).join('')}
          </ul>
        </section>
      </div>
    </div>
  `;
}
