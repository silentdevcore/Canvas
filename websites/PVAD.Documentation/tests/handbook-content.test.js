import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { mountHandbookGuides, selectHandbookLocale } from '../src/handbook.js';
const require = createRequire(new URL('../../../pvad-designer/package.json', import.meta.url));
const { JSDOM } = require('jsdom');
const root = new URL('../../../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const manifest = json('docs/content/handbook-manifest.json');
const sources = Object.fromEntries(manifest.articles.flatMap(article => manifest.locales.map(locale => [`${article.topicId}/${locale}`, json(`docs/content/topics/${article.topicId}/${locale}.json`)])));
const allocation = json('checklists/documentation-inventory/allocation.json');
function page() {
  const targets = new Set(manifest.articles.flatMap(article => article.sections.map(section => section.target.slice(1))));
  return new JSDOM([...targets].map(id => `<section id="${id}"><p>Existing content</p></section>`).join('')).window.document;
}
test('all 29 allocated guides are published exactly once in all six languages with every instruction', () => {
  for (const locale of manifest.locales) {
    const document = page();
    mountHandbookGuides(document, manifest, sources, `?lang=${locale}`);
    let steps = 0;
    for (const article of manifest.articles) {
      const origin = json(`pvad-designer/src/locales/${locale}/docs.json`).articles[article.articleId];
      const allocated = allocation.articles.find(item => item.id === article.articleId);
      assert.deepEqual(article.sections.map(item => item.partIndex), allocated.sections.flatMap((item,index) => item.primaryOwner === 'public-handbook' ? [index] : []));
      for (const section of article.sections) {
        const block = document.getElementById(section.id);
        const part = origin.parts[section.partIndex];
        assert.equal(block.parentElement.id, section.target.slice(1));
        assert.equal(block.lang, locale);
        assert.equal(block.dir, locale === 'ar' ? 'rtl' : 'ltr');
        assert.equal(block.querySelector('h4').textContent, part.title);
        assert.equal(block.querySelector('p').textContent, part.body);
        const expected = (part.instructions ?? '').split('\n').filter(step => step.trim());
        assert.deepEqual([...block.querySelectorAll('li')].map(node => node.textContent), expected);
        steps += expected.length;
      }
    }
    assert.equal(document.querySelectorAll('[data-handbook-topic]').length, 29);
    assert.equal(steps, 61); // Includes image-analysis retirement, unsaved changes and layer context actions.
    mountHandbookGuides(document, manifest, sources, `?lang=${locale}`);
    assert.equal(document.querySelectorAll('[data-handbook-topic]').length, 29);
    assert.ok([...document.querySelectorAll('section > p')].every(node => node.textContent === 'Existing content'));
  }
});
test('locale links accept regional language tags and reject unsupported values', () => {
  assert.equal(selectHandbookLocale('?lang=DE-de', manifest.locales), 'de');
  assert.equal(selectHandbookLocale('?lang=ar', manifest.locales), 'ar');
  assert.equal(selectHandbookLocale('?lang=unknown', manifest.locales), 'en');
  assert.equal(selectHandbookLocale('', manifest.locales), 'en');
});
test('missing translation is marked as an English fallback', () => {
  const reduced = { ...sources }; const article = manifest.articles[0]; delete reduced[`${article.topicId}/de`];
  const document = page(); mountHandbookGuides(document, manifest, reduced, '?lang=de');
  const block = document.getElementById(article.sections[0].id);
  assert.equal(block.lang, 'en');
  assert.match(block.textContent, /English fallback/);
});
test('guide text cannot inject markup and C# remains isolated in RTL text', () => {
  const modified = structuredClone(sources); const article = manifest.articles[0];
  modified[`${article.topicId}/ar`].handbook.parts[0].body = '<img src=x onerror=alert(1)> C# Model';
  const document = page(); mountHandbookGuides(document, manifest, modified, '?lang=ar');
  const block = document.getElementById(article.sections[0].id);
  assert.equal(block.querySelector('img'), null);
  assert.equal(block.querySelector('bdi').dir, 'ltr');
  assert.equal(block.querySelector('bdi').textContent, 'C# Model');
});
test('missing allocated containers fail visibly instead of silently dropping content', () => {
  const document = page(); document.getElementById(manifest.articles[0].sections[0].target.slice(1)).remove();
  assert.throws(() => mountHandbookGuides(document, manifest, sources), /Missing handbook destination/);
});
