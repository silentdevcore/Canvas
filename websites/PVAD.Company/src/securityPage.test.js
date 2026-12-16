import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// Security and hosting page (checklists/Security-Page.md). Read as source: siteChrome needs a browser build.
const page = fs.readFileSync(new URL('./securityPage.js', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const chrome = fs.readFileSync(new URL('../../shared/siteChrome.js', import.meta.url), 'utf8');
const links = fs.readFileSync(new URL('../../shared/siteLinks.js', import.meta.url), 'utf8');
const vite = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');

test('the page is a real Company route and build entry', () => {
  assert.match(main, /'\/security\.html': \{\s*section: 'security'/);
  assert.match(main, /case 'security':\s*return renderSecurityPage\(\{ contactEmail: companyContactEmail, contactHref: contactMail\('PVADE security report'\) \}\);/);
  assert.match(vite, /security: resolve\(rootDir, 'security\.html'\)/);
  assert.match(links, /'security',/);
  assert.ok(fs.existsSync(new URL('../security.html', import.meta.url)));
});

test('no link points to the internal Markdown notes any more', () => {
  for (const source of [main, chrome, page]) assert.doesNotMatch(source, /SECURITY_AND_HOSTING/);
  assert.match(chrome, /\['Security and hosting', companyPage\('security'\)\]/);
  assert.match(main, /href="\$\{companyPage\('security'\)\}">\$\{icon\('shield', 16\)\} Security and hosting/);
});

test('reports go to the confirmed support address without promised response times', () => {
  assert.match(page, /href="\$\{contactHref\}">\$\{icon\('mail', 16\)\} \$\{contactEmail\}/);
  const report = page.slice(page.indexOf('co-security-report"'), page.indexOf('co-security-docs"'));
  assert.doesNotMatch(report, /within \d+|working days?|business days?|SLA|24\/7|\[/i);
});

test('claims stay within the published texts and open points are marked', () => {
  assert.doesNotMatch(page, /two-factor|2FA|MFA|encrypt|ISO 27001|SOC ?2|certified|penetration/i);
  assert.doesNotMatch(page, /\[[A-Z ]+\]/, 'no design placeholders left');
  for (const statement of ['24 hours', 'seven days', 'five minutes', 'eight hours']) assert.ok(page.includes(statement), statement);
  assert.match(main, /deleted after download or within 24 hours; explicit retained mode currently lasts seven days/);
  assert.equal((page.match(/pending: true/g) || []).length, 2);
  assert.match(page, /selected PVADE Server region\. \$\{pendingBadge\}/);
});

test('the hosted PVADE Cloud is marked as planned until a provider and region are chosen', () => {
  assert.doesNotMatch(page + main, /Use the hosted service/);
  assert.match(page, /<p class="co-kicker">PVADE Cloud \$\{plannedBadge\}<\/p>\s*<h3>We will run it for you<\/h3>/);
  assert.match(page, /A hosted PVADE Cloud is planned; its provider and region are not chosen yet\./);
  assert.match(main, /A hosted PVADE Cloud is planned\./);
});
