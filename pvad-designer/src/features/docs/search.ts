import { COMMON_PROPERTIES, ELEMENT_CATALOG, STYLE_KEYS } from '@/docs/elementCatalog';
import { DOC_GROUPS } from './navigation';
import reference from './reference-search.json';
import { handbookSection } from './handbook-links';

export type SearchKind = 'article' | 'section' | 'element' | 'property' | 'reference';
export interface DocumentationSearchEntry {
  id: string;
  kind: SearchKind;
  title: string;
  context: string;
  text: string;
  target: string;
  property?: string;
  revealReference?: boolean;
  english?: boolean;
  snippet?: string;
}
type Translate = (key: string, values?: Record<string, string | number>) => string;
const normalize = (value: string) => value.normalize('NFKD').replace(/\p{M}|\u0640/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase().replace(/ß/g, 'ss').replace(/[-_/]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Static documentation only: no document store, customer content, network or browser storage. */
export function buildDocumentationIndex(t: Translate, te: Translate): DocumentationSearchEntry[] {
  const entries: DocumentationSearchEntry[] = [];
  for (const group of DOC_GROUPS) for (const article of group.articles) {
    const title = t(`sections.${article}`);
    // Match the optional-step fallback used by the article with returnEmptyString: false.
    const sectionText = (index: number) => handbookSection(article, index) ? t(`compactReference.${article}`) : t(`articles.${article}.parts.${index}.body`);
    entries.push({ id: `article:${article}`, kind: 'article', title, context: t(`workspace.groups.${group.id}.title`), text: [t(`articles.${article}.summary`), ...[0, 1, 2].map(sectionText)].join(' '), target: article });
    for (let index = 0; index < 3; index++) entries.push({ id: `section:${article}:${index}`, kind: 'section', title: t(`articles.${article}.parts.${index}.title`), context: title,
      text: sectionText(index), target: `${article}--guide-${index + 1}` });
  }
  for (const doc of ELEMENT_CATALOG) {
    const title = te(`tools.${doc.type}.label`, { defaultValue: doc.label });
    entries.push({ id: `element:${doc.type}`, kind: 'element', title, context: doc.type, text: te(`tools.${doc.type}.hint`, { defaultValue: doc.description }), target: `element-${doc.type}` });
    // Common fields and style keys have the same meaning for every element; index once with Text as their example.
    const properties = [...doc.properties, ...(doc.type === 'text' ? COMMON_PROPERTIES : []), ...(doc.type === 'text' ? STYLE_KEYS.map(item => ({ ...item, name: `style.${item.name}` })) : [])];
    for (const property of properties) entries.push({ id: `property:${doc.type}:${property.name}`, kind: 'property', title: property.name, context: title,
      text: `${t('search.propertySnippet', { property: property.name, element: title })} ${property.type} ${property.allowedValues?.join(' ') ?? ''} ${property.description}`,
      target: `element-${doc.type}`, property: property.name, snippet: t('search.propertySnippet', { property: property.name, element: title }) });
  }
  for (const item of reference.entries) entries.push({ id: `reference:${item.article}:${item.target}`, kind: 'reference', title: item.title || t(`sections.${item.article}`),
    context: t(`sections.${item.article}`), text: item.text, target: item.target, revealReference: item.revealReference, english: true });
  return entries;
}

export function searchDocumentation(entries: readonly DocumentationSearchEntry[], query: string, kind: SearchKind | 'all' = 'all') {
  const needle = normalize(query.slice(0, 160));
  const terms = needle.split(' ').filter(Boolean).slice(0, 16);
  if (!terms.length) return [];
  return entries.filter(entry => kind === 'all' || entry.kind === kind).map(entry => {
    const title = normalize(entry.title), context = normalize(entry.context), text = normalize(entry.text);
    if (!terms.every(term => `${title} ${context} ${text}`.includes(term))) return { entry, score: 0 };
    const score = (title === needle ? 200 : title.startsWith(needle) ? 100 : title.includes(needle) ? 60 : 0)
      + terms.reduce((sum, term) => sum + (title.includes(term) ? 20 : context.includes(term) ? 8 : 1), 0);
    return { entry, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id)).map(item => item.entry);
}

export function documentationSearchTarget(entry: DocumentationSearchEntry, currentSearch = '') {
  const params = new URLSearchParams(currentSearch);
  params.delete('docsProperty'); params.delete('docsReference');
  if (entry.property) params.set('docsProperty', entry.property);
  if (entry.revealReference) params.set('docsReference', '1');
  return { pathname: '/docs', search: params.toString() ? `?${params}` : '', hash: `#${entry.target}` };
}

export function documentationSnippet(entry: DocumentationSearchEntry, query: string) {
  if (entry.snippet) return entry.snippet;
  // Preserve original character boundaries when selecting a short matching excerpt.
  const words = entry.text.split(/\s+/);
  const terms = normalize(query).split(' ').filter(Boolean);
  const match = words.findIndex(word => terms.some(term => normalize(word).includes(term)));
  const start = Math.max(0, match - 8);
  return `${start ? '… ' : ''}${words.slice(start, start + 30).join(' ')}${words.length > start + 30 ? ' …' : ''}`;
}
