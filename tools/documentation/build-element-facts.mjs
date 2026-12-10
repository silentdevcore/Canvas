import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=new URL('../../',import.meta.url);
const require=createRequire(new URL('pvad-designer/package.json',root));
const ts=require('typescript');
const input='pvad-designer/src/docs/elementCatalog.ts';
const output=new URL('docs/content/element-facts.json',root);
export function elementFacts() {
  const source=readFileSync(new URL(input,root),'utf8');
  const exports={};
  runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{throw new Error(`Unexpected catalog dependency ${name}`);}},{timeout:1000});
  return JSON.parse(JSON.stringify({schemaVersion:1,source:input,sourceSha256:createHash('sha256').update(source).digest('hex'),
    commonProperties:exports.COMMON_PROPERTIES,styleProperties:exports.STYLE_KEYS,
    elements:exports.ELEMENT_CATALOG.map(element=>({type:element.type,properties:element.properties,formatSupport:element.formatSupport}))}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const expected=JSON.stringify(elementFacts(),null,2)+'\n';
  if(process.argv.includes('--write'))writeFileSync(output,expected);
  else if(readFileSync(output,'utf8')!==expected)throw new Error('Shared element facts are stale; review catalog and regenerate explicitly.');
  console.log('Shared element facts match the Designer catalog.');
}
