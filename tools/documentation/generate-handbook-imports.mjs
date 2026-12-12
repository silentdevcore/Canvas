import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
const output = new URL('websites/PVAD.Documentation/src/handbook-content.js', root);
export function generateHandbookImports() {
  const manifest = JSON.parse(readFileSync(new URL('docs/content/handbook-manifest.json', root)));
  const imports = ["// Generated from the reviewed handbook manifest. Do not glob content or import maintenance registers.", "import manifest from '../../../docs/content/handbook-manifest.json';"];
  const entries = [];
  for (const article of manifest.articles) for (const locale of manifest.locales) {
    if (!/^[a-z0-9-]+$/.test(article.topicId) || !/^[a-z]{2}$/.test(locale)) throw new Error('Invalid public handbook source path');
    const path = `docs/content/topics/${article.topicId}/${locale}.json`;
    const content = JSON.parse(readFileSync(new URL(path, root)));
    if (content.topicId !== article.topicId || content.locale !== locale || content.stage !== 'handbook-source') throw new Error(`Unapproved handbook source ${path}`);
    const name = `handbook${entries.length}`;
    imports.push(`import { handbook as ${name} } from '../../../${path}';`);
    entries.push(`  '${article.topicId}/${locale}': { locale: '${locale}', handbook: ${name} }`);
  }
  return `${imports.join('\n')}\nconst sources = {\n${entries.join(',\n')}\n};\nexport { manifest, sources };\n`;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const expected = generateHandbookImports();
  if (process.argv.includes('--write')) writeFileSync(output, expected);
  else if (readFileSync(output, 'utf8') !== expected) throw new Error('Handbook imports are stale; review manifest before regenerating.');
  console.log('Explicit handbook imports match reviewed content.');
}
