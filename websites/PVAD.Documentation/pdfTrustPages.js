// PDF Trust download pages (decisions T1–T5, checklists/PDF-Trust-Downloads-Redesign.md).
// The four pages stay self-contained static HTML in public/downloads/pdf-trust: no script, no external URL, so they
// work without JavaScript and inside the DocFX API reference, which copies the folder (docs/docfx.json).
// Regenerate after a manifest change: `npm run pdf-trust:pages`; tests/pdf-trust-pages.test.js fails when stale.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticLogo } from '../shared/vitePvadVersion.js';

export const pdfTrustRoot = fileURLToPath(new URL('./public/downloads/pdf-trust/', import.meta.url));
const readJson = (relative) => JSON.parse(readFileSync(resolve(pdfTrustRoot, relative), 'utf8'));
const bytesOf = (relative) => statSync(resolve(pdfTrustRoot, relative)).size;

const escape = (value) => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function formatSize(bytes) {
  if (bytes < 1000) return `${bytes} bytes`;
  const kb = bytes / 1024;
  return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
}

const synthetic = {
  clean: { title: 'Clean generated document' },
  malformed: { title: 'Malformed structure' },
  encrypted: { title: 'AES-256 encryption', password: 'synthetic-reader-password' },
  signed: { title: 'PAdES B-B signature' },
  archived: { title: 'PDF/A-2b archival' },
  accessible: { title: 'PDF/UA-1 accessibility' },
  'redaction-risk': { title: 'Active-content and attachment risks' },
};

const negativeCases = {
  'pxa-pades-revoked': ['Revoked signer', 'The signing certificate is revoked, with no proof the signature came first.'],
  'pxa-pades-untrusted': ['Untrusted chain', 'Signed under a root that is not trusted.'],
  'pxa-pades-revocation-unavailable': ['Revocation unavailable', 'No revocation information can be reached.'],
  'pxa-pades-expired': ['Expired certificate without trusted time', 'No trusted time proves the signature predates the expiry.'],
  'pxa-pades-tampered-lt': ['Corrupted LT evidence', 'The embedded validation material was altered.'],
  'pxa-pades-tampered-lta': ['Corrupted LTA archive timestamp', 'The archive timestamp no longer matches.'],
};

const trustLabels = {
  'root-trust-anchor.cer': ['Trusted test root', 'Certificate'],
  'untrusted-root.cer': ['Untrusted root', 'Certificate'],
  'expired-root.cer': ['Expired root', 'Certificate'],
  'root-current.crl': ['Current root revocation list', 'CRL'],
  'root-signer-revoked.crl': ['Revoked signer list', 'CRL'],
  'expired-root-current.crl': ['Expired root revocation list', 'CRL'],
};

export const pdfTrustPages = [
  { key: 'synthetic', dir: '', tab: 'Synthetic corpus', manifest: 'corpus.json', heading: 'PVADE PDF Trust Synthetic Corpus' },
  { key: 'external', dir: 'external', tab: 'External producers', manifest: 'external-corpus.json', heading: 'PVADE PDF Trust External Producer Corpus' },
  { key: 'pades', dir: 'pades', tab: 'PAdES profiles', manifest: 'pades-corpus.json', heading: 'PVADE PAdES Interoperability Corpus' },
  { key: 'negative', dir: 'pades/negative', tab: 'PAdES negative', manifest: 'negative-corpus.json', heading: 'PVADE PAdES Negative Trust Corpus' },
];

const manifestOf = (page) => readJson(posix.join(page.dir, page.manifest));
const link = (from, to) => `${posix.relative(from || '.', to || '.') || '.'}/`.replace(/^\.\/$/, './');

const icons = {
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="M7 10l5 5 5-5"></path><path d="M12 15V3"></path>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>',
};
const svg = (name, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;

function badge(text, tone) {
  return `<span class="badge badge--${tone}">${escape(text)}</span>`;
}

function statusTone(status) {
  if (/^(valid|passed|total_passed|pass)$/i.test(status)) return 'pass';
  if (/^(invalid|failed?|failure)$/i.test(status)) return 'fail';
  return 'open';
}

function fileLink(relative, label, detail) {
  return `<a class="file" href="${escape(relative)}">${svg('download')}<span>${escape(label)}</span></a><span class="meta">${escape(detail)}</span>`;
}

function reportChips(reports) {
  return `<span class="chips">${['simple', 'detailed', 'diagnostic'].map((kind) =>
    `<a class="chip" href="${escape(reports[kind].file)}">${kind[0].toUpperCase()}${kind.slice(1)}</a>`).join('')}</span>`;
}

function rowsFor(page, manifest) {
  if (page.key === 'synthetic') {
    return manifest.entries.map((entry) => {
      const expected = readJson(entry.expectedReport);
      const meta = synthetic[entry.id] ?? { title: entry.title };
      const password = meta.password
        ? `<span class="password">Password <code>${escape(meta.password)}</code></span>` : '';
      return [
        `<strong>${escape(meta.title)}</strong><span class="sub">${escape(entry.title)}</span>${password}`,
        `${badge(expected.status, statusTone(expected.status))}<span class="meta">Structure: ${escape(expected.structureStatus.toLowerCase())}</span>`,
        fileLink(entry.pdf, entry.pdf, `PDF, ${formatSize(entry.fileSizeBytes)}`),
        `<a class="file" href="${escape(entry.expectedReport)}">Expected report</a><span class="meta">JSON, ${formatSize(bytesOf(entry.expectedReport))}</span>`,
      ];
    });
  }
  if (page.key === 'external') {
    return manifest.entries.map((entry) => {
      const expected = readJson(posix.join(page.dir, entry.expectedReport));
      const check = entry.validation
        ? `${badge(`${entry.validation.outcome === 'PASS' ? 'Passed' : entry.validation.outcome} · ${entry.validation.tool}`, statusTone(entry.validation.outcome))}<a class="file" href="${escape(entry.validation.evidence)}">Validation evidence</a>`
        : '<span class="meta">No independent check in this baseline</span>';
      return [
        `<strong>${escape(entry.title)}</strong><span class="sub">${escape(entry.producer)} ${escape(entry.producerVersion)}</span>`,
        `${badge(expected.status, statusTone(expected.status))}<span class="meta">Structure: ${escape(expected.structureStatus.toLowerCase())}</span>`,
        fileLink(entry.pdf, 'Download PDF', `PDF, ${formatSize(bytesOf(posix.join(page.dir, entry.pdf)))}`),
        `<a class="file" href="${escape(entry.expectedReport)}">Expected report</a>${check}`,
      ];
    });
  }
  if (page.key === 'pades') {
    return manifest.entries.map((entry) => [
      `<strong>${escape(entry.expectedProfile.replace('PAdES-BASELINE-', 'PAdES B-'))}</strong><span class="sub">Profile ${escape(entry.expectedProfile)}</span>`,
      `<code class="code code--pass">${escape(entry.expectedIndication)}</code>`,
      fileLink(entry.pdf, 'Download PDF', `PDF, ${formatSize(entry.fileSizeBytes)}`),
      reportChips(entry.reports),
    ]);
  }
  return manifest.entries.map((entry) => {
    const [title, text] = negativeCases[entry.id] ?? [entry.id, ''];
    return [
      `<strong>${escape(title)}</strong><span class="sub">${escape(text)}</span>`,
      `<code class="code code--fail">${escape(entry.expectedSubIndication)}</code>`,
      fileLink(entry.pdf.file, 'Download PDF', `PDF, ${formatSize(entry.pdf.fileSizeBytes)}`),
      reportChips(entry.reports),
    ];
  });
}

const columns = {
  synthetic: ['Scenario', 'Expected result', 'PDF', 'Expected report'],
  external: ['Document and producer', 'Expected result', 'PDF', 'Reports'],
  pades: ['Profile', 'Expected indication', 'PDF', 'DSS reports'],
  negative: ['Case', 'Expected sub-indication', 'PDF', 'DSS reports'],
};

const intro = {
  synthetic: 'Synthetic PDFs with the trust report PVADE is expected to produce for each. Use them to test your integration and compare results.',
  external: 'Synthetic PDFs made with independent browser and desktop PDF producers, with the report PVADE is expected to produce and the independent check where one exists.',
  pades: 'Signatures that must pass. EU DSS 6.4 classified and validated each synthetic document independently.',
  negative: 'Signatures that must fail. EU DSS 6.4 classified each synthetic document independently; your result should match the expected sub-indication.',
};

const reproducible = 'Downloads retain their original filenames and recorded producer identities so the existing validation evidence stays reproducible.';

function trustMaterial(page, manifest) {
  const files = Array.isArray(manifest.trustEvidence)
    ? manifest.trustEvidence.map((item) => item.file)
    : [manifest.trustEvidence.rootCertificate, manifest.trustEvidence.crl];
  return `
        <section class="box box--warn" aria-labelledby="trust-material">
          <h2 id="trust-material">${svg('alert', 18)}Test certificates only</h2>
          <p>Use them in a test trust store to reproduce the results. Never add them to a production trust store.</p>
          <ul class="files">${files.map((file) => {
            const [label, kind] = trustLabels[file] ?? [file, ''];
            return `<li><a href="${escape(file)}"><span>${escape(label)}</span><span class="meta">${kind}, ${formatSize(bytesOf(posix.join(page.dir, file)))}</span></a></li>`;
          }).join('')}</ul>
        </section>`;
}

function aside(page, manifest, home) {
  const guide = `<a class="more" href="${home}#pdf-trust-details">PDF Trust in the documentation</a>`;
  if (page.key === 'pades' || page.key === 'negative') {
    const execution = manifest.execution
      ? ` The validator ran with network access ${escape(manifest.execution.network)} and a ${escape(manifest.execution.filesystem)} file system.` : '';
    return `${trustMaterial(page, manifest)}
        <section class="box" aria-labelledby="reports-help">
          <h2 id="reports-help">Three reports per case</h2>
          <p>Simple gives the verdict, Detailed the reasoning per check, Diagnostic the input the validator saw.</p>
          <p class="meta">${escape(manifest.validator.name)} ${escape(manifest.validator.version)}, policy ${escape(manifest.validator.policy)}.${execution}</p>
          ${guide}
        </section>`;
  }
  return `
        <section class="box" aria-labelledby="how-to">
          <h2 id="how-to">How to use them</h2>
          <ol>
            <li>Download a PDF and its expected report.</li>
            <li>Check the PDF with your PVADE integration.</li>
            <li>Compare the result with the expected report.</li>
            <li>Verify downloads with the SHA-256 values in the manifest.</li>
          </ol>
        </section>
        <section class="box box--soft" aria-labelledby="meaning">
          <h2 id="meaning">What the results mean</h2>
          <dl>
            <div><dt>Invalid</dt><dd>A check failed, for example a broken structure or signature.</dd></div>
            <div><dt>Indeterminate</dt><dd>Not enough evidence for a final answer, for example without a trusted certificate.</dd></div>
          </dl>
          ${guide}
        </section>`;
}

const styles = `
:root{--navy:#062d55;--ink:#0f172a;--text:#334155;--muted:#475569;--line:#e2e8f0;--soft:#f8fafc;color:var(--ink);background:#fff;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0}a{color:var(--navy)}a:hover{color:#04213f}
.skip{position:absolute;left:12px;top:-48px;padding:10px 14px;border-radius:8px;color:#fff;background:var(--navy);font-weight:700}.skip:focus{top:12px}
.wrap{width:min(100% - 48px,1200px);margin-inline:auto}
.hd{border-bottom:1px solid var(--line);background:#fff}.hd__in{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px;min-height:68px}
.brand{display:flex;align-items:center;gap:12px;color:var(--ink);text-decoration:none}.brand .logo{width:auto;height:30px}
.brand span{padding-left:12px;border-left:1px solid #cbd5e1;color:var(--muted);font-weight:600}
.hd nav{display:flex;flex-wrap:wrap;gap:4px 20px;margin-left:auto}.hd nav a{display:inline-flex;align-items:center;min-height:44px;color:var(--text);font-weight:600;text-decoration:none}.hd nav a:hover{color:var(--navy);text-decoration:underline}
.head{background:var(--soft);border-bottom:1px solid var(--line)}.head .wrap{padding-top:24px}
.crumbs ol{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px;padding:0;list-style:none;color:#64748b;font-size:14px}.crumbs li+li::before{content:"\\203A";margin-right:8px;color:#94a3b8}.crumbs a{color:var(--muted)}
.kicker{margin:0 0 10px;color:#b45309;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
h1{margin:0 0 12px;color:var(--navy);font-size:clamp(28px,3.4vw,40px);line-height:1.1;letter-spacing:-.02em}
.lede{max-width:720px;margin:0 0 24px;color:var(--muted);font-size:17px;line-height:1.6}
.tabs{display:flex;gap:4px;overflow-x:auto}.tabs a{display:flex;flex:none;align-items:center;gap:8px;min-height:46px;padding:0 16px;border:1px solid transparent;border-radius:10px 10px 0 0;color:var(--text);font-weight:600;text-decoration:none;white-space:nowrap}
.tabs a:hover{color:var(--navy);background:#eef2f7}.tabs a[aria-current]{margin-bottom:-1px;border-color:var(--line);border-bottom-color:#fff;color:var(--navy);background:#fff;font-weight:700}
.count{padding:1px 8px;border-radius:999px;color:var(--text);background:var(--line);font-size:12px}.tabs a[aria-current] .count{color:#fff;background:var(--navy)}
.layout{display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start;padding:28px 0 64px}.main{flex:999 1 600px;min-width:0;display:grid;gap:16px}
.bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px}.bar p{display:flex;gap:8px;align-items:flex-start;max-width:620px;margin:0;color:var(--text);font-size:14px;line-height:1.5}.bar p svg{flex:none;margin-top:1px;color:#15803d}
.button{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:8px;color:#fff;background:var(--navy);font-size:15px;font-weight:700;text-decoration:none}.button:hover{color:#fff;background:#04213f}
.table{border:1px solid var(--line);border-radius:14px;overflow:hidden}table{width:100%;border-collapse:collapse}
th{padding:12px 16px;border-bottom:1px solid var(--line);color:var(--muted);background:var(--soft);font-size:12px;letter-spacing:.06em;text-align:left;text-transform:uppercase}
td{padding:16px;border-bottom:1px solid var(--line);vertical-align:top}tbody tr:last-child td{border-bottom:0}
td strong{display:block;font-size:15px}.sub{display:block;margin-top:4px;color:var(--muted);font-size:14px;line-height:1.5}.meta{display:block;margin-top:4px;color:var(--muted);font-size:13px;line-height:1.45}
.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:700}.badge--fail{color:#991b1b;background:#fee2e2}.badge--open{color:#92400e;background:#fef3c7}.badge--pass{color:#166534;background:#dcfce7}
.code{display:inline-block;padding:4px 8px;border-radius:6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;overflow-wrap:anywhere}.code--fail{color:#991b1b;background:#fee2e2}.code--pass{color:#166534;background:#dcfce7}
.file{display:inline-flex;align-items:center;gap:8px;min-height:40px;font-size:15px;font-weight:700}td .badge+.file{display:flex}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none}.chip:hover{border-color:var(--navy)}
.password{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px;color:var(--text);font-size:13px}.password code{padding:3px 8px;border-radius:6px;background:#f1f5f9;font-size:13px;user-select:all}
.label{display:none}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.side{flex:1 1 280px;display:grid;gap:16px}.box{padding:22px;border:1px solid var(--line);border-radius:14px}.box--soft{background:var(--soft)}.box--warn{border-color:#fcd34d;background:#fffbeb}
.box h2{display:flex;gap:8px;align-items:center;margin:0 0 10px;color:var(--navy);font-size:17px}.box--warn h2{color:#92400e}.box--warn p{color:#78350f}
.box p,.box li,.box dd{color:var(--text);font-size:15px;line-height:1.55}.box p{margin:0 0 10px}.box ol{display:grid;gap:8px;margin:0;padding-left:20px}
.box dl{display:grid;gap:10px;margin:0}.box dt{font-weight:700}.box dd{margin:0;font-size:14px}
.files{display:grid;gap:2px;margin:0;padding:0;list-style:none}.files a{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;align-items:center;min-height:44px;font-weight:600}.files .meta{margin:0;color:#78350f}
.more{display:inline-flex;align-items:center;min-height:44px;font-weight:700}
.ft{background:var(--navy);color:#cbd5e1}.ft .wrap{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between;padding:28px 0;font-size:14px}.ft a{display:inline-flex;align-items:center;min-height:44px;color:#fff;font-weight:600}
@media (max-width:760px){.tabs{flex-wrap:wrap;gap:8px;padding-bottom:16px}.tabs a{min-height:44px;border-color:var(--line);border-radius:10px;background:#fff}.tabs a[aria-current]{margin-bottom:0;border-color:var(--navy);border-bottom-color:var(--navy)}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}tbody tr{display:grid;gap:10px;padding:16px;border-bottom:1px solid var(--line)}tbody tr:last-child{border-bottom:0}td{display:block;padding:0;border:0}.label{display:block;margin-bottom:4px;color:var(--muted);font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}.wrap{width:min(100% - 32px,1200px)}}
`;

export function renderPdfTrustPage(page) {
  const manifest = manifestOf(page);
  const depth = 2 + (page.dir ? page.dir.split('/').length : 0);
  const home = '../'.repeat(depth);
  const rows = rowsFor(page, manifest);
  const head = columns[page.key];
  const counts = Object.fromEntries(pdfTrustPages.map((item) => [item.key, manifestOf(item).entries.length]));
  const crumbs = [
    `<li><a href="${home}">Documentation</a></li>`,
    page.key === 'synthetic' ? '<li aria-current="page">PDF Trust files</li>' : `<li><a href="${link(page.dir, '')}">PDF Trust files</a></li><li aria-current="page">${escape(page.tab)}</li>`,
  ].join('');
  const tabs = pdfTrustPages.map((item) => `<a href="${link(page.dir, item.dir)}"${item.key === page.key ? ' aria-current="page"' : ''}>${escape(item.tab)} <span class="count">${counts[item.key]}</span></a>`).join('');
  const notice = page.key === 'pades' || page.key === 'negative'
    ? `${page.key === 'negative' ? 'These files are intentionally invalid or indeterminate. ' : 'The included root certificate is test-only. '}${reproducible}`
    : page.key === 'external'
      ? 'Synthetic files only: no third-party document content is included.'
      : 'Synthetic files only: no customer documents, production certificates, private keys or operational credentials.';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(page.heading)}</title>
<style>${styles.trim()}</style>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<header class="hd">
  <div class="wrap hd__in">
    <a class="brand" href="${home}" aria-label="PVADE Documentation home">${staticLogo()}<span>Documentation</span></a>
    <nav aria-label="Documentation"><a href="${home}">All documentation</a><a href="${home}#pdf-trust-details">PDF Trust guide</a></nav>
  </div>
</header>
<main id="content">
  <section class="head">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs}</ol></nav>
      <p class="kicker">PDF Trust files</p>
      <h1>${escape(page.heading)}</h1>
      <p class="lede">${escape(intro[page.key])}</p>
      <nav class="tabs" aria-label="Test file sets">${tabs}</nav>
    </div>
  </section>
  <div class="wrap layout">
    <div class="main">
      <div class="bar">
        <p>${svg('shield', 18)}<span>${escape(notice)}</span></p>
        <a class="button" href="${escape(page.manifest)}">${svg('download')}Manifest with checksums · JSON, ${formatSize(bytesOf(posix.join(page.dir, page.manifest)))}</a>
      </div>
      <div class="table">
        <table>
          <caption class="sr">${escape(page.tab)}</caption>
          <thead><tr>${head.map((title) => `<th scope="col">${title}</th>`).join('')}</tr></thead>
          <tbody>
${rows.map((cells) => `            <tr>${cells.map((cell, index) => `<td>${index ? `<span class="label">${head[index]}</span>` : ''}${cell}</td>`).join('')}</tr>`).join('\n')}
          </tbody>
        </table>
      </div>
    </div>
    <aside class="side" aria-label="Using the PDF Trust files">${aside(page, manifest, home)}
    </aside>
  </div>
</main>
<footer class="ft">
  <div class="wrap"><span>PVADE Documentation · PDF Trust files</span><a href="${home}">Back to the documentation</a></div>
</footer>
</body>
</html>
`;
}

// Data for the "PDF Trust files" chapter of the Documentation app (src/pdfTrustCatalog.json): the same facts as the static
// pages, with root-relative links, so the chapter needs no file access at runtime.
export const pdfTrustCatalogPath = fileURLToPath(new URL('./src/pdfTrustCatalog.json', import.meta.url));

export function pdfTrustCatalog() {
  const url = (dir, file) => `/downloads/pdf-trust/${dir ? `${dir}/` : ''}${file}`;
  const reportLinks = (dir, reports) => ['simple', 'detailed', 'diagnostic'].map((kind) =>
    ({ label: `${kind[0].toUpperCase()}${kind.slice(1)}`, href: url(dir, reports[kind].file) }));
  return pdfTrustPages.map((page) => {
    const manifest = manifestOf(page);
    const { dir } = page;
    let rows;
    if (page.key === 'synthetic') {
      rows = manifest.entries.map((entry) => {
        const expected = readJson(entry.expectedReport);
        const meta = synthetic[entry.id] ?? { title: entry.title };
        return {
          title: meta.title, text: entry.title, password: meta.password ?? null,
          result: { label: expected.status, tone: statusTone(expected.status), kind: 'badge', detail: `Structure: ${expected.structureStatus.toLowerCase()}` },
          pdf: { label: entry.pdf, href: url(dir, entry.pdf), size: formatSize(entry.fileSizeBytes) },
          reports: [{ label: 'Expected report', href: url(dir, entry.expectedReport), size: `JSON, ${formatSize(bytesOf(entry.expectedReport))}` }],
        };
      });
    } else if (page.key === 'external') {
      rows = manifest.entries.map((entry) => {
        const expected = readJson(posix.join(dir, entry.expectedReport));
        return {
          title: entry.title, text: `${entry.producer} ${entry.producerVersion}`, password: null,
          result: { label: expected.status, tone: statusTone(expected.status), kind: 'badge', detail: `Structure: ${expected.structureStatus.toLowerCase()}` },
          check: entry.validation
            ? { label: `${entry.validation.outcome === 'PASS' ? 'Passed' : entry.validation.outcome} · ${entry.validation.tool}`, tone: statusTone(entry.validation.outcome), href: url(dir, entry.validation.evidence) }
            : null,
          pdf: { label: 'Download PDF', href: url(dir, entry.pdf), size: formatSize(bytesOf(posix.join(dir, entry.pdf))) },
          reports: [{ label: 'Expected report', href: url(dir, entry.expectedReport), size: null }],
        };
      });
    } else {
      rows = manifest.entries.map((entry) => {
        const negative = page.key === 'negative';
        const [title, text] = negative
          ? negativeCases[entry.id] ?? [entry.id, '']
          : [entry.expectedProfile.replace('PAdES-BASELINE-', 'PAdES B-'), `Profile ${entry.expectedProfile}`];
        const pdf = typeof entry.pdf === 'string' ? { file: entry.pdf, fileSizeBytes: entry.fileSizeBytes } : entry.pdf;
        return {
          title, text, password: null,
          result: { label: negative ? entry.expectedSubIndication : entry.expectedIndication, tone: negative ? 'fail' : 'pass', kind: 'code', detail: null },
          pdf: { label: 'Download PDF', href: url(dir, pdf.file), size: formatSize(pdf.fileSizeBytes) },
          reports: reportLinks(dir, entry.reports),
        };
      });
    }
    const trustFiles = !manifest.trustEvidence ? [] : Array.isArray(manifest.trustEvidence)
      ? manifest.trustEvidence.map((item) => item.file)
      : [manifest.trustEvidence.rootCertificate, manifest.trustEvidence.crl];
    return {
      id: `test-files-${page.key}`,
      tab: page.tab,
      heading: page.heading,
      intro: intro[page.key],
      notice: page.key === 'pades' || page.key === 'negative'
        ? `${page.key === 'negative' ? 'These files are intentionally invalid or indeterminate. ' : 'The included root certificate is test-only. '}${reproducible}`
        : page.key === 'external'
          ? 'Synthetic files only: no third-party document content is included.'
          : 'Synthetic files only: no customer documents, production certificates, private keys or operational credentials.',
      resultLabel: columns[page.key][1],
      manifest: { href: url(dir, page.manifest), size: formatSize(bytesOf(posix.join(dir, page.manifest))) },
      validator: manifest.validator
        ? `${manifest.validator.name} ${manifest.validator.version}, policy ${manifest.validator.policy}.${manifest.execution ? ` The validator ran with network access ${manifest.execution.network} and a ${manifest.execution.filesystem} file system.` : ''}`
        : null,
      trust: trustFiles.map((file) => {
        const [label, kind] = trustLabels[file] ?? [file, ''];
        return { label, kind, href: url(dir, file), size: formatSize(bytesOf(posix.join(dir, file))) };
      }),
      rows,
    };
  });
}

export function writePdfTrustPages() {
  writeFileSync(pdfTrustCatalogPath, `${JSON.stringify(pdfTrustCatalog(), null, 2)}\n`);
  for (const page of pdfTrustPages) writeFileSync(resolve(pdfTrustRoot, page.dir, 'index.html'), renderPdfTrustPage(page));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writePdfTrustPages();
