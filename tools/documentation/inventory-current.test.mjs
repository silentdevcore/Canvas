import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectInventory } from './inventory-current.mjs';
const inventory = collectInventory();
const recorded = JSON.parse(readFileSync(new URL('../../checklists/documentation-inventory/current.json', import.meta.url), 'utf8'));

test('captured inventory matches current sources including uncommitted documentation', () => {
  assert.equal(JSON.stringify(inventory), JSON.stringify(recorded), 'Inspect drift before regenerating the inventory.');
});
test('every Designer article has its six language versions and an explicit provisional destination', () => {
  const articleIds = inventory.designer.groups.flatMap(group => [...group.articles]);
  assert.equal(new Set(articleIds).size, articleIds.length);
  assert.deepEqual(inventory.designer.articles.map(article => article.id), articleIds);
  for (const article of inventory.designer.articles) {
    assert.deepEqual(Object.keys(article.locales), inventory.designer.languages);
    assert.ok(article.technicalTopic && article.handbookTopic);
    for (const locale of Object.values(article.locales)) {
      assert.equal(locale.parts.length, 3);
      assert.ok(locale.parts.every(part => part.title && part.bodyCharacters > 0));
    }
  }
});
test('all indexed legacy targets are represented and element/property targets are unambiguous', () => {
  const targets = new Set(inventory.designer.articles.flatMap(article => [article.id, ...article.referenceTargets.filter(target => target.routeSupported).map(target => target.id)]));
  for (const target of inventory.designer.indexedTechnicalTargets) assert.ok(targets.has(target), target);
  const elementTargets = inventory.designer.elements.flatMap(element => [...element.targets, ...element.propertyTargets]);
  assert.equal(new Set(elementTargets).size, elementTargets.length);
});
test('public source-rendered IDs and local links have no ambiguity in the captured baseline', () => {
  assert.ok(inventory.publicDocumentation.renderedIds.length > 50);
  assert.deepEqual(inventory.publicDocumentation.duplicateIds, []);
  assert.deepEqual(inventory.publicDocumentation.unresolvedLocalLinks, []);
  assert.ok(inventory.publicDocumentation.collections.editorDocs.every(item => item.proposedDisposition));
});
test('examples distinguish browser previews, planned languages and unexecuted linked demos', () => {
  assert.ok(inventory.publicDocumentation.sdkExamples.length > 0);
  for (const example of inventory.publicDocumentation.sdkExamples) {
    assert.ok(example.anchor);
    assert.equal(example.languages.csharp, 'browser-parser-preview');
    assert.equal(example.languages.java, 'coming-soon-placeholder');
    assert.equal(example.actualSdkExecution, 'not-proven-by-browser-preview');
  }
  assert.ok(inventory.publicDocumentation.demos.every(demo => demo.classification === 'linked-demo-not-executed' && demo.assets.every(asset => asset.exists)));
});
test('only existing published guide assets are reported as present', () => {
  assert.ok(inventory.publicDocumentation.explicitPublicGuides.length > 0);
  assert.ok(inventory.publicDocumentation.publishedFiles.every(file => file.exists));
  assert.ok(inventory.publicDocumentation.publicStaticFiles.length > 0);
});
