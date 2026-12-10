export const DOC_GROUPS = [
  { id: 'start', articles: ['quick-start', 'documentation-map'] },
  { id: 'designer', articles: ['editor-overview', 'elements', 'document-ops', 'word-features'] },
  { id: 'data', articles: ['data-binding'] },
  { id: 'formats', articles: ['import-export', 'spreadsheets'] },
  { id: 'migration', articles: ['migrations'] },
  { id: 'code', articles: ['json-schema', 'csharp-models', 'csharp-examples', 'json-to-csharp', 'rest-api', 'ai-codegen'] },
] as const;

export type DocArticleId = typeof DOC_GROUPS[number]['articles'][number];
const articleIds = new Set<string>(DOC_GROUPS.flatMap(group => [...group.articles]));

/** A search-specific destination must not follow ordinary topic navigation. */
export function documentationBaseSearch(search: string) {
  const params = new URLSearchParams(search);
  params.delete('docsProperty'); params.delete('docsReference');
  return params.toString() ? `?${params}` : '';
}

/** Resolve existing public fragments before mounting only the selected article. */
export function resolveDocTarget(hash: string, elementTypes: readonly string[]) {
  let target: string;
  try { target = decodeURIComponent(hash.replace(/^#/, '')); }
  catch { return { article: null, target: '', invalid: true }; }
  if (!target || target === 'overview') return { article: null, target, invalid: false };
  let article: string | undefined;
  if (articleIds.has(target)) article = target;
  else if (target === 'data-binding-render') article = 'data-binding';
  else if (target === 'elements--catalog') article = 'elements';
  else if (target.startsWith('elements--example-') && elementTypes.includes(target.slice(18))) article = 'elements';
  else if (target.startsWith('element-') && elementTypes.includes(target.slice(8))) article = 'elements';
  else {
    const match = /^(.*)--(?:heading|guide)-\d+$/.exec(target);
    if (match && articleIds.has(match[1])) article = match[1];
  }
  return { article: (article ?? null) as DocArticleId | null, target, invalid: !article };
}
