import { handbookHref, handbookSection } from '@/features/docs/handbook-links';
import manifest from '../../../docs/content/handbook-manifest.json';
import { resolveDocTarget } from '@/features/docs/navigation';
import { ELEMENT_CATALOG } from '@/docs/elementCatalog';

test('all 29 guide handoffs preserve Designer targets and open exact existing handbook sections', () => {
  expect(manifest.articles.flatMap(article => article.sections)).toHaveLength(29);
  for (const article of manifest.articles) for (const section of article.sections) {
    const target = `${article.articleId}--guide-${section.partIndex + 1}`;
    expect(resolveDocTarget('#' + target, ELEMENT_CATALOG.map(item => item.type)).invalid).toBe(false);
    for (const locale of manifest.locales) {
      const href = new URL(handbookHref(article.articleId, section.partIndex, locale, 'https://docs.example.test/handbook/?channel=stable')!);
      expect(href.origin).toBe('https://docs.example.test');
      expect(href.pathname).toBe('/handbook/');
      expect(href.searchParams.get('channel')).toBe('stable');
      expect(href.searchParams.get('lang')).toBe(locale);
      expect(href.hash).toBe('#' + section.id);
    }
  }
});
test('regional locales normalize, unknown locales fall back and technical parts stay local', () => {
  expect(new URL(handbookHref('quick-start', 0, 'de-DE')!).searchParams.get('lang')).toBe('de');
  expect(new URL(handbookHref('quick-start', 0, 'unknown')!).searchParams.get('lang')).toBe('en');
  expect(handbookSection('json-schema', 0)).toBeUndefined();
  expect(handbookHref('json-schema', 0, 'de')).toBeNull();
  expect(handbookHref('quick-start', 0, 'en', 'javascript:alert(1)')).toBeNull();
});
