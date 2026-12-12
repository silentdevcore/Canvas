import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createInstance } from 'i18next';
import { buildDocumentationIndex, documentationSearchTarget, documentationSnippet, searchDocumentation } from '@/features/docs/search';
import { resolveDocTarget } from '@/features/docs/navigation';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';
import docsDe from '@/locales/de/docs.json';
import docsEn from '@/locales/en/docs.json';
import docsFr from '@/locales/fr/docs.json';
import docsEs from '@/locales/es/docs.json';
import docsIt from '@/locales/it/docs.json';
import docsAr from '@/locales/ar/docs.json';
import editorDe from '@/locales/de/editor.json';
import editorEn from '@/locales/en/editor.json';
import editorFr from '@/locales/fr/editor.json';
import editorEs from '@/locales/es/editor.json';
import editorIt from '@/locales/it/editor.json';
import editorAr from '@/locales/ar/editor.json';

const i18n = createInstance();
beforeAll(async () => { await i18n.init({ lng: 'de', fallbackLng: 'en', returnEmptyString: false, resources: {
  de: { docs: docsDe, editor: editorDe }, en: { docs: docsEn, editor: editorEn }, fr: { docs: docsFr, editor: editorFr },
  es: { docs: docsEs, editor: editorEs }, it: { docs: docsIt, editor: editorIt }, ar: { docs: docsAr, editor: editorAr },
}, interpolation: { escapeValue: false } }); });
const index = (language = 'de') => buildDocumentationIndex((key, values) => String(i18n.getFixedT(language, 'docs')(key, values)), (key, values) => String(i18n.getFixedT(language, 'editor')(key, values)));

test('the generated technical index matches the actual reference source', () => {
  expect(execFileSync(process.execPath, [path.resolve('../tools/documentation/build-designer-search.mjs'), '--check'], { encoding: 'utf8' })).toMatch(/matches source/);
});

test.each(['de', 'en', 'fr', 'es', 'it', 'ar'])('%s indexes every current article and only valid documentation targets', language => {
  const entries = index(language);
  expect(entries.filter(entry => entry.kind === 'article')).toHaveLength(16);
  for (const article of entries.filter(entry => entry.kind === 'article')) {
    const parts = i18n.getResource(language, 'docs', `articles.${article.target}.parts`) as Array<{ title: string; body: string; instructions?: string }>;
    expect(parts).toHaveLength(3);
    for (const part of parts) {
      expect(typeof part.title).toBe('string'); expect(part.title.trim()).not.toBe('');
      expect(typeof part.body).toBe('string'); expect(part.body.trim()).not.toBe('');
      if (part.instructions !== undefined) expect(part.instructions.split('\n').every(step => step.trim())).toBe(true);
    }
  }

  for (const doc of ELEMENT_CATALOG) {
    const title = i18n.getFixedT(language, 'editor')(`tools.${doc.type}.label`);
    expect(title).not.toMatch(/^tools\./);
    expect(entries.find(entry => entry.id === `element:${doc.type}`)?.title).toBe(title);
    expect(searchDocumentation(entries, title, 'element').some(entry => entry.target === `element-${doc.type}`)).toBe(true);
  }

  expect(new Set(entries.map(entry => entry.id)).size).toBe(entries.length);
  for (const entry of entries) {
    expect(entry.title).not.toMatch(/^(articles|sections|search)\./);
    expect(entry.text).not.toMatch(/articles\.[\w-]+\.parts\.\d+\.instructions/);
    expect(resolveDocTarget('#' + entry.target, ELEMENT_CATALOG.map(doc => doc.type)).invalid).toBe(false);
  }
});

test('empty input has no results; words, accents and technical identifiers remain searchable', () => {
  const entries = index();
  expect(searchDocumentation(entries, '   ')).toEqual([]);
  expect(searchDocumentation(entries, 'grösse').some(entry => entry.kind === 'section')).toBe(true);
  expect(searchDocumentation(entries, 'GRÖSSE')).toEqual(searchDocumentation(entries, 'grosse'));
  const property = searchDocumentation(entries, 'style.fontSize')[0];
  expect(property.property).toBe('style.fontSize');
  expect(documentationSnippet(property, 'style.fontSize')).toContain('Eigenschaft');
  expect(searchDocumentation(entries, 'render-design').some(entry => entry.english && entry.kind === 'reference')).toBe(true);
});

test('Arabic diacritics do not prevent finding localized titles', () => {
  const result = searchDocumentation(index('ar'), 'البَدْء السَّريع');
  expect(result[0].target).toBe('quick-start');
});

test('kind filters and multi-word queries do not promote partial matches', () => {
  const entries = index();
  expect(searchDocumentation(entries, 'text', 'element').every(entry => entry.kind === 'element')).toBe(true);
  expect(searchDocumentation(entries, 'style.fontSize absolutelyMissingTerm')).toEqual([]);
});

test('targets retain unrelated query state and replace stale documentation targeting', () => {
  const property = searchDocumentation(index(), 'style.fontSize')[0];
  const target = documentationSearchTarget(property, '?keep=1&docsReference=1&docsProperty=old');
  expect(target.hash).toBe('#element-text');
  expect(new URLSearchParams(target.search).get('docsProperty')).toBe('style.fontSize');
  expect(new URLSearchParams(target.search).get('docsReference')).toBeNull();
  expect(new URLSearchParams(target.search).get('keep')).toBe('1');
  const article = index().find(entry => entry.kind === 'article')!;
  expect(documentationSearchTarget(article, '?docsProperty=old').search).toBe('');
});


test.each(['de', 'en', 'fr', 'es', 'it', 'ar'])('%s indexes compact context instead of hidden handbook instructions', language => {
  const entries = index(language);
  const translate = i18n.getFixedT(language, 'docs');
  for (const article of ['editor-overview', 'document-ops', 'json-to-csharp', 'import-export', 'migrations']) {
    const context = translate(`compactReference.${article}`);
    const sections = entries.filter(entry => entry.kind === 'section' && entry.target.startsWith(article + '--guide-'));
    expect(sections).toHaveLength(3);
    expect(sections.every(section => section.text === context)).toBe(true);
    expect(searchDocumentation(entries, sections[0].title, 'section').some(entry => entry.target === sections[0].target)).toBe(true);
  }
  // Technical sections retain their full technical content.
  const body = translate('articles.json-schema.parts.0.body');
  expect(entries.find(entry => entry.target === 'json-schema--guide-1' && entry.kind === 'section')?.text).toBe(body);
});
