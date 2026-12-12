import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
const ts = require('typescript');
const source = readFileSync(new URL('../../websites/PVAD.Documentation/src/main.js', import.meta.url),'utf8');
const tree = ts.createSourceFile('main.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const examples = tree.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(item => item.name.getText(tree) === 'codeSdkExamples'));
const parser = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name.text === 'parseCodeExample');
const context = {};
runInNewContext(`${examples.getText(tree)}\n${parser.getText(tree)}\nglobalThis.examples = codeSdkExamples; globalThis.parse = parseCodeExample;`,context,{timeout:1000});
test('all 22 playground excerpts produce parser results without executing C# or requiring an engine', () => {
  assert.equal(context.examples.length,22);
  for (const example of context.examples) {
    const before = JSON.stringify(example);
    const result = context.parse(example,example.csharp);
    assert.ok(result.json && result.preview && typeof result.model === 'string',example.title);
    assert.equal(JSON.stringify(example),before,example.title);
    assert.ok(typeof result.warning === 'string');
  }
});
test('public copy identifies the execution boundary and a planned language cannot update the preview', () => {
  assert.match(source,/This does not compile or execute the SDK/);
  assert.match(source,/Update preview<\/button>/);
  assert.match(source,/if \(editor.disabled\) return;/);
  assert.match(source,/Illustrative output \(JSON\)/);
  assert.match(source,/Executed source result \(JSON\)/);
});
