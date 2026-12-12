import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = new URL('../../', import.meta.url);
const ts = createRequire(new URL('pvad-designer/package.json', root))('typescript');
const source = readFileSync(new URL('pvad-designer/src/features/docs/DocumentationReference.tsx', root), 'utf8');
const output = new URL('pvad-designer/src/features/docs/reference-search.json', root);
const ast = ts.createSourceFile('DocumentationReference.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const clean = text => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
function textIn(node, start = node.getStart(ast), end = node.end) {
  const parts = [];
  function visit(child) {
    if (child.getStart(ast) >= start && child.end <= end) {
      if (ts.isJsxText(child)) parts.push(child.text);
      else if ((ts.isStringLiteral(child) || ts.isNoSubstitutionTemplateLiteral(child) || ts.isTemplateHead(child) || ts.isTemplateMiddle(child) || ts.isTemplateTail(child)) && !ts.isJsxAttribute(child.parent)) parts.push(child.text);
    }
    ts.forEachChild(child, visit);
  }
  visit(node);
  return clean(parts.join(' '));
}
const entries = [];
const articleIds = [];
function visit(node) {
  if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'section') {
    const attr = node.openingElement.attributes.properties.find(item => ts.isJsxAttribute(item) && item.name.getText(ast) === 'id');
    if (attr?.initializer && ts.isStringLiteral(attr.initializer)) {
      const article = attr.initializer.text;
      articleIds.push(article);
      const headings = [];
      function find(child) {
        if (ts.isJsxElement(child) && child.openingElement.tagName.getText(ast) === 'H3') headings.push(child);
        ts.forEachChild(child, find);
      }
      find(node);
      if (!headings.length) entries.push({ article, target: article, title: '', text: textIn(node), revealReference: true });
      headings.forEach((heading, index) => {
        // Runtime catalog groups are indexed separately; the first three reference sections are static.
        if (article === 'elements' && index >= 3) return;
        entries.push({ article, target: `${article}--heading-${index + 1}`, title: textIn(heading), text: textIn(node, heading.getStart(ast), headings[index + 1]?.getStart(ast) ?? node.end), revealReference: false });
      });
      return;
    }
  }
  ts.forEachChild(node, visit);
}
visit(ast);
if (new Set(articleIds).size !== 16 || articleIds.length !== 16) throw new Error('Expected all sixteen documentation reference articles.');
if (entries.some(entry => !entry.text)) throw new Error('Empty technical reference entry.');
const content = JSON.stringify({ sourceSha256: createHash('sha256').update(source).digest('hex'), articleIds, entries }, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== content) throw new Error('Documentation reference index is stale. Run node tools/documentation/build-designer-search.mjs.');
  console.log(`Documentation reference index matches source (${entries.length} sections).`);
} else {
  writeFileSync(output, content);
  console.log(`Wrote ${entries.length} sections to ${fileURLToPath(output)}.`);
}
