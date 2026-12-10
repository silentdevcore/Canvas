import manifest from '../../../../docs/content/handbook-manifest.json';
import { designerDocumentationUrl } from '@/product/productMetadata';
export function handbookSection(articleId: string, partIndex: number) {
  return manifest.articles.find(article => article.articleId === articleId)?.sections.find(section => section.partIndex === partIndex);
}
export function handbookHref(articleId: string, partIndex: number, language: string, base = designerDocumentationUrl) {
  const section = handbookSection(articleId, partIndex);
  if (!section) return null;
  const url = new URL(base);
  if (!['https:', 'http:'].includes(url.protocol)) return null;
  const locale = language.toLowerCase().split('-')[0];
  url.searchParams.set('lang', manifest.locales.includes(locale) ? locale : manifest.defaultLocale);
  url.hash = section.id;
  return url.href;
}
