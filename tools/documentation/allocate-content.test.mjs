import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildAllocation } from './allocate-content.mjs';
const read = name => JSON.parse(readFileSync(new URL(`../../checklists/documentation-inventory/${name}.json`, import.meta.url), 'utf8'));
const inventory = read('current');
const allocation = buildAllocation();
test('recorded allocation matches reviewed decisions and current inventory', () => {
  assert.deepEqual(allocation, read('allocation'));
  assert.equal(allocation.inventorySourceDigest, inventory.sourceDigest);
  assert.ok(Object.values(allocation.constraints).every(value => value === false));
});
test('every guide section retains all translations and every instruction has a handbook owner', () => {
  assert.deepEqual(allocation.articles.map(article => article.id), inventory.designer.articles.map(article => article.id));
  for (const language of inventory.designer.languages) {
    let instructions = 0;
    for (const article of allocation.articles) for (const section of article.sections) {
      assert.deepEqual(Object.keys(section.localeSources), inventory.designer.languages);
      const source = section.localeSources[language];
      instructions += source.instructions;
      if (source.instructions) assert.equal(section.primaryOwner, 'public-handbook', section.id);
      const original = inventory.designer.articles.find(item => item.id === article.id).locales[language].parts.find(part => part.target === section.id);
      assert.equal(source.instructions, original.instructionCount);
    }
    assert.equal(instructions, inventory.designer.instructionsPerLocale[language]);
  }
});
test('all public records and destinations remain accounted for', () => {
  const anchors = new Set(inventory.publicDocumentation.renderedIds.map(item => `#${item.id}`));
  for (const [collection, records] of Object.entries(inventory.publicDocumentation.collections)) {
    const allocated = allocation.publicRecords.filter(item => item.sourceCollection === collection);
    assert.deepEqual(allocated.map(item => item.sourceKey), records.map(item => item.key));
    assert.ok(allocated.every(item => item.preserveAllSourceFields && anchors.has(item.publicAnchor)));
  }
  for (const article of allocation.articles) {
    for (const section of article.sections) assert.ok(anchors.has(section.publicDestination.anchor));
    for (const snippet of article.referenceSnippets) assert.ok(anchors.has(snippet.handbookDestination.anchor));
  }
  assert.deepEqual(allocation.publicCompatibility.map(item => item.id), inventory.publicDocumentation.renderedIds.map(item => item.id));
});
test('supported Designer targets remain and internal title IDs are not promoted to routes', () => {
  const expected = new Set(inventory.designer.additionalTargets);
  for (const article of inventory.designer.articles) {
    expected.add(article.id);
    article.locales.en.parts.forEach(part => expected.add(part.target));
    article.referenceTargets.filter(target => target.routeSupported).forEach(target => expected.add(target.id));
  }
  for (const element of inventory.designer.elements) [...element.targets, ...element.propertyTargets].forEach(id => expected.add(id));
  assert.deepEqual(new Set(allocation.designerCompatibility.map(item => item.id)), expected);
  assert.equal(allocation.designerCompatibility.length, expected.size);
  for (const target of allocation.nonRoutableDomIds) assert.ok(!expected.has(target.id));
});
test('snippets retain their source identity and SDK references share canonical examples', () => {
  for (const article of allocation.articles) {
    const original = inventory.designer.articles.find(item => item.id === article.id);
    assert.deepEqual(article.referenceSnippets.map(item => [item.sourceId, item.sourceHash]), original.referenceCodeBlocks.map(item => [item.id, item.sha256]));
  }
  const signing = allocation.articles.find(item => item.id === 'document-ops').referenceSnippets.filter(item => item.language === 'http');
  assert.ok(signing.length > 0);
  assert.ok(signing.every(item => item.handbookDestination.anchor === '#word-export'));
  const canonical = new Set(allocation.publicExamples.map(item => item.id));
  const groups = allocation.publicRecords.filter(item => ['pdfSdkSubgroups','spreadsheetSdkSubgroups','templateSdkSubgroups','codeSdkGroups'].includes(item.sourceCollection));
  assert.ok(groups.flatMap(item => item.retainedExampleIds).every(id => canonical.has(id)));
  assert.deepEqual(new Set(groups.flatMap(item => item.retainedExampleIds)), canonical);
  assert.deepEqual(allocation.compactElementExamples.map(item => item.type), inventory.designer.elements.map(item => item.type));
  assert.ok(allocation.publicExamples.every(item => item.currentKind === 'browser-parser-preview' && item.plannedLanguagesRemainPlanned));
});
test('demo routes and published assets are preserved without execution claims', () => {
  assert.deepEqual(allocation.demos.map(item => [item.route, item.sourceAssets]), inventory.publicDocumentation.demos.map(item => [item.route, item.assets.map(asset => asset.path)]));
  assert.ok(allocation.demos.every(item => item.executionStatus === 'linked-demo-not-executed'));
  assert.deepEqual(allocation.publishedAssets.map(item => item.path), inventory.publicDocumentation.publishedFiles.map(item => item.path));
  assert.deepEqual(allocation.publicStaticAssets.map(item => item.path), inventory.publicDocumentation.publicStaticFiles.map(item => item.path));
});
