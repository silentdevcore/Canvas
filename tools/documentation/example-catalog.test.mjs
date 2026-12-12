import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
test('every allocated snippet, compact element example, unique public example and demo has a classification and honest scope', () => {
  const allocation = read('checklists/documentation-inventory/allocation.json');
  const catalog = read('product-metadata/documentation-examples.json').examples;
  const expected = new Set([
    ...allocation.articles.flatMap(article => article.referenceSnippets.map(item => item.sourceId)),
    ...allocation.compactElementExamples.map(item => item.id),
    ...allocation.publicRecords.flatMap(item => item.retainedExampleIds),
    ...allocation.publicExamples.map(item => item.id),
    ...allocation.demos.map(item => 'demo:' + item.route.split('/').at(-1)),
    'complete:first-pdf',
  ]);
  assert.deepEqual(new Set(catalog.map(item => item.id)), expected);
  assert.equal(catalog.length, expected.size);
  for (const example of catalog) {
    assert.ok(example.kind && example.execution && example.check && example.requirements.length && example.notProven.length,example.id);
    for (const path of example.sourceAssets ?? []) assert.ok(existsSync(new URL(path,root)),path);
  }
});
