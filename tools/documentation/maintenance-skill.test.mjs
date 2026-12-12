import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const require=createRequire(new URL('../../pvad-designer/package.json',import.meta.url));
const yaml=require('js-yaml');
const root=new URL('../../',import.meta.url);
const skill=new URL('.agents/skills/pvad-documentation-maintainer/',root);
const read=path=>readFileSync(new URL(path,root),'utf8');
test('skill frontmatter, invocation metadata and reference links are valid',()=>{
  const source=readFileSync(new URL('SKILL.md',skill),'utf8');
  const metadata=yaml.load(source.match(/^---\n([\s\S]*?)\n---/)[1]);
  assert.equal(metadata.name,'pvad-documentation-maintainer');
  assert.ok(metadata.description.length>40 && !metadata.description.includes('[TODO:'));
  const ui=yaml.load(readFileSync(new URL('agents/openai.yaml',skill),'utf8'));
  assert.equal(ui.policy.allow_implicit_invocation,true);
  assert.ok(ui.interface.default_prompt.includes('$'+metadata.name));
  for(const match of source.matchAll(/\]\((references\/[^)]+)\)/g)) assert.ok(existsSync(new URL(match[1],skill)),match[1]);
});
test('CI uses the same read-only commands and preserves reports when a check fails',()=>{
  const workflow=yaml.load(read('.github/workflows/ci.yml'));
  const steps=workflow.jobs.frontend.steps;
  assert.equal(steps.find(step=>step.uses?.startsWith('actions/checkout@')).with['fetch-depth'],0);
  for(const mode of ['check','audit','report']) assert.ok(steps.some(step=>step.run?.includes(`pvad-docs.mjs ${mode}`)),mode);
  const report=steps.find(step=>step.run?.includes('pvad-docs.mjs report'));assert.equal(report.if,'always()');
  const upload=steps.find(step=>step.uses?.startsWith('actions/upload-artifact@')&&step.with.path==='artifacts/documentation/');assert.equal(upload.if,'always()');
});
test('report and rejected write options do not mutate source registries',()=>{
  const paths=['product-metadata/documentation-topics.json','product-metadata/documentation-maintenance.json','checklists/documentation-inventory/current.json'];
  const before=paths.map(read);
  const result=spawnSync(process.execPath,['tools/documentation/pvad-docs.mjs','report'],{cwd:root,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).readOnly,true);
  for(const mode of ['check','report','audit']) {
    const invalid=spawnSync(process.execPath,['tools/documentation/pvad-docs.mjs',mode,'--write'],{cwd:root,encoding:'utf8'});
    assert.equal(invalid.status,1);
  }
  assert.deepEqual(paths.map(read),before);
});
test('real routing covers technical, workflow, API, policy and localized maintenance scenarios without inventing availability',async()=>{
  const { classifyChanges } = await import('./maintenance-impact.mjs');
  const topics=JSON.parse(read('product-metadata/documentation-topics.json')).topics;
  const routing=JSON.parse(read('product-metadata/documentation-routing.json'));
  const cases=[
    ['src/Core/PVAD.Core/Contracts/DesignExportDto.cs','elements'],
    ['pvad-designer/src/components/Editor/WorkspaceActions.tsx','editor-overview'],
    ['PVAD.WebApi/Controllers/TemplatesController.cs','rest-api'],
    ['src/Licensing/PVAD.Licensing/PvadAccountLicensePolicy.cs','import-export'],
    ['src/Infrastructure/PVAD.Infrastructure.Spreadsheet/ExcelWorkbookImporter.cs','spreadsheets'],
    ['pvad-designer/src/locales/ar/docs.json','documentation-map'],
    ['product-metadata/designer-features.json','elements'],
  ];
  for(const [path,topic] of cases) {
    const [result]=classifyChanges([{status:'M',path,previousPath:null}],topics,routing);
    assert.equal(result.classification,'mapped-review',path);
    assert.ok(result.topics.includes(topic),path);
    assert.deepEqual(result.surfaces,['designer-reference','public-handbook']);
    assert.ok(!('available' in result)&&!('licensed' in result)&&!('verified' in result));
  }
  const [unmapped]=classifyChanges([{status:'?',path:'src/FutureProduct/NewFeature.cs',previousPath:null}],topics,routing);
  assert.equal(unmapped.classification,'unmapped-product-source');
});
