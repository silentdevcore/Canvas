import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { elementFacts } from './build-element-facts.mjs';
const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const facts=JSON.parse(read('docs/content/element-facts.json'));
const ts=createRequire(new URL('pvad-designer/package.json',root))('typescript');
function publicData() {
  const source=read('websites/PVAD.Documentation/src/main.js');const tree=ts.createSourceFile('main.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  const names=['commonElementAttributes','commonStyleAttributes','elementReferenceDocs'];
  const statements=tree.statements.filter(node=>ts.isVariableStatement(node)&&node.declarationList.declarations.some(item=>names.includes(item.name.getText(tree))) || ts.isFunctionDeclaration(node)&&['sharedAttributeRows','escapeHtml'].includes(node.name?.text));
  const context={sharedElementFacts:facts};
  runInNewContext(statements.map(node=>node.getText(tree)).join('\n')+`\nglobalThis.data = {${names.join(',')}};`,context,{timeout:1000});
  return JSON.parse(JSON.stringify(context.data));
}
test('shared technical facts are generated from the same catalog used by Designer',()=>{
  assert.deepEqual(facts,elementFacts());assert.equal(facts.elements.length,38);
  const data=publicData();
  assert.deepEqual(data.commonElementAttributes.map(row=>row[0]),facts.commonProperties.map(item=>item.name));
  assert.deepEqual(data.commonStyleAttributes.map(row=>row[0]),facts.styleProperties.map(item=>item.name));
  for(const item of data.elementReferenceDocs) {
    const shared=facts.elements.find(element=>element.type===item.type);assert.ok(shared,item.type);
    assert.deepEqual(item.attributes.map(row=>row[0]),shared.properties.map(property=>property.name));
    assert.ok(item.attributeNotes.every(note=>note.length===2),'Usage notes must not independently redefine type columns');
  }
});
test('published schema exposes existing layer and guide DTO fields without claiming structural metadata validates ownership',()=>{
  const schema=JSON.parse(read('docs/schema/design-export.schema.json'));
  const core=read('src/Core/PVAD.Core/Contracts/DesignExportDto.cs');
  assert.match(core,/List<LayerNodeDto>\? SharedLayerTree/);assert.match(core,/List<PageGuideDto>\? Guides/);
  assert.equal(schema.properties.sharedLayerTree.items.$ref,'#/$defs/layerNode');
  assert.equal(schema.$defs.page.properties.layerTree.items.$ref,'#/$defs/layerNode');
  assert.equal(schema.$defs.page.properties.guides.items.$ref,'#/$defs/pageGuide');
  assert.deepEqual(schema.$defs.pageGuide.properties.axis.enum,['x','y']);
  assert.equal(schema.$defs.layerNode.properties.children.items.$ref,'#/$defs/layerNode');
  assert.match(schema.$defs.layerNode.description,/ownership/);
  const guide=read('docs/native-designer-project-formats.md');
  assert.ok(!guide.includes('Code Workspace snapshots are not yet package components'));
  assert.match(guide,/PVADP may preserve the optional Code Workspace/);
});
