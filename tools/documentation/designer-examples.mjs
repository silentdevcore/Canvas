import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const root = new URL('../../', import.meta.url);
const ts = createRequire(new URL('pvad-designer/package.json', root))('typescript');
export function documentationCode(article) {
  const source = ts.createSourceFile('reference.tsx', readFileSync(new URL('pvad-designer/src/features/docs/DocumentationReference.tsx', root), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const blocks = [];
  function visit(node, selected = false) {
    if (ts.isJsxElement(node)) {
      const attributes = node.openingElement.attributes.properties;
      const attr = name => attributes.find(item => ts.isJsxAttribute(item) && item.name.getText(source) === name)?.initializer;
      if (node.openingElement.tagName.getText(source) === 'section') selected = attr('id')?.text === article;
      if (selected && node.openingElement.tagName.getText(source) === 'Code') {
        const expression = node.children.find(ts.isJsxExpression)?.expression;
        if (expression && ts.isNoSubstitutionTemplateLiteral(expression)) blocks.push({ lang: attr('lang')?.text, code: expression.text });
      }
    }
    ts.forEachChild(node, child => visit(child, selected));
  }
  visit(source);
  return blocks;
}
