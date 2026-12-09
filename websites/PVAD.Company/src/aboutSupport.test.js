import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// About and Support (checklists/Company-Website-Redesign.md, step 4, decision I).
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const docs = fs.readFileSync(new URL('../../PVAD.Documentation/src/main.js', import.meta.url), 'utf8');
const between = (start, end) => main.slice(main.indexOf(start), main.indexOf(end, main.indexOf(start)));
const about = between('function renderAboutPage() {', 'function renderSupportPage() {');
const support = between('function renderSupportPage() {', 'function renderContactPage() {');
const topics = between('const supportTopics = [', '\n];');

test('About names no invented company facts and points to the Imprint instead', () => {
  assert.match(about, /href="\$\{companyPage\('imprint'\)\}">Imprint<\/a>/);
  assert.doesNotMatch(about, /COMPANY FACTS|to be provided|founded in \d{4}|\bsince \d{4}\b/i);
  // The main way forward is a conversation or the trial, not "Read docs".
  assert.match(about, /href="\$\{companyPage\('contact'\)\}">Contact sales/);
  assert.doesNotMatch(about, />Read docs</);
});

test('Support writes to the confirmed address and makes no promises about response times', () => {
  assert.match(support, /href: contactMail\('PVADE support request'\)/);
  assert.match(main, /const companyContactEmail = 'support@pvade\.com';/);
  assert.match(support, /href="\$\{signInUrl\(\)\}">Sign in/);
  assert.doesNotMatch(support, /within \d+|hours?\b|business days?|SLA|24\/7/i);
});

test('every support topic opens an existing Documentation section or the contact page', () => {
  const targets = [...topics.matchAll(/href: (`\$\{siteLinks\.documentation\}#([a-z-]+)`|companyPage\('contact'\))/g)];
  assert.equal(targets.length, 6);
  for (const [, , anchor] of targets) {
    if (!anchor) continue;
    assert.ok(new RegExp(`id="${anchor}"|href: '#${anchor}'`).test(docs), `#${anchor} is not a Documentation section`);
  }
});
