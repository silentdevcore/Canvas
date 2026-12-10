import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateHandbookImports } from './generate-handbook-imports.mjs';
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
test('all pre-migration public and Designer targets remain in the current inventory', () => {
  const before = JSON.parse(read('checklists/documentation-inventory/compatibility-before-handbook.json'));
  const current = JSON.parse(read('checklists/documentation-inventory/allocation.json'));
  const publicIds = new Set(current.publicCompatibility.map(item => item.id));
  const designerIds = new Set(current.designerCompatibility.map(item => item.id));
  assert.ok(before.publicIds.every(id => publicIds.has(id)));
  assert.ok(before.designerIds.every(id => designerIds.has(id)));
});
test('public imports include only explicit approved handbook content and exclude internal source provenance', () => {
  const source = read('websites/PVAD.Documentation/src/handbook-content.js');
  assert.equal(source, generateHandbookImports());
  assert.ok(!source.includes('glob('));
  assert.ok(!source.includes('documentation-maintenance'));
  assert.ok(!source.includes('documentation-topics'));
  assert.match(source, /import \{ handbook as handbook0 \}/);
});
test('all 32 technical code snippets remain unchanged after shortening the Designer guides', () => {
  const before = JSON.parse(read('checklists/documentation-inventory/reference-snippets-before-compact.json'));
  const allocation = JSON.parse(read('checklists/documentation-inventory/allocation.json'));
  const current = allocation.articles.flatMap(article => article.referenceSnippets.map(snippet => ({ id: snippet.sourceId, sha256: snippet.sourceHash })));
  assert.deepEqual(current, before);
});
