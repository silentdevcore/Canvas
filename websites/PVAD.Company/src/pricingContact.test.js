import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// Pricing and contact (checklists/Company-Website-Redesign.md, step 3, decisions G and H).
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const between = (start, end) => main.slice(main.indexOf(start), main.indexOf(end, main.indexOf(start)));
const pricing = between('const pricingTiers = [', '\n];') + between('function renderPricingPage() {', 'function renderAboutPage() {');
const contact = between('const companyContactEmail', 'const legalPages') + between('function renderContactPage() {', 'function renderLegalPage(kind) {');

test('prices stay placeholders until licensing is decided: no amounts, a visible placeholder and note', () => {
  assert.doesNotMatch(pricing, /[$€£]\s?\d|\d\s?(?:€|EUR|USD|CHF)\b|per (?:month|year|seat|user)/i);
  assert.match(pricing, /Price to be announced/);
  assert.match(pricing, /Prices are being finalized/);
  // Only the trial carries a price, and it is the one the Account offers: free for 30 days.
  assert.equal((pricing.match(/price: \{/g) ?? []).length, 1);
  assert.match(pricing, /price: \{ amount: 'Free', note: '30 days' \}/);
});

test('every plan leads somewhere: the trial to Account registration, the others to the contact page', () => {
  assert.match(pricing, /cta: 'Start free trial', href: appendCampaignParams\(`\$\{siteLinks\.account\}register`\)/);
  assert.equal((pricing.match(/href: companyPage\('contact'\)/g) ?? []).length, 2);
  assert.doesNotMatch(pricing, /Start with demos/);
});

test('every contact path opens an e-mail to the confirmed address with its own subject', () => {
  assert.match(contact, /const companyContactEmail = 'support@pvade\.com';/);
  const subjects = [...contact.matchAll(/subject: '([^']+)'/g)].map((match) => match[1]);
  assert.equal(subjects.length, 3);
  assert.equal(new Set(subjects).size, 3);
  assert.match(contact, /href="\$\{contactMail\(item\.subject\)\}"/);
  assert.doesNotMatch(contact, /CRM integration is selected|final form/);
});
