import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { auditImpact, classifyChanges, reportMaintenance } from './maintenance-impact.mjs';
import { assertPublicAsset, checkPublication } from './check-publication.mjs';
const topic={id:'model',sourcePaths:['src/Core/old file.cs'],contentFiles:[]};
const routing={rules:[{pattern:'^src/Core/',topics:['model'],review:'contract-review'}]};
function fixture(run) {
  const repository=mkdtempSync(join(tmpdir(),'pvad-doc-audit-'));
  const git=(...args)=>execFileSync('git',args,{cwd:repository,encoding:'utf8'});
  const write=(path,text)=>{mkdirSync(join(repository,path,'..'),{recursive:true});writeFileSync(join(repository,path),text);};
  try {git('init','-q','--initial-branch=develop');git('config','user.name','Synthetic fixture');git('config','user.email','fixture@example.test');git('config','commit.gpgsign','false');git('config','core.hooksPath','/dev/null');
    write('src/Core/old file.cs','baseline');write('src/Core/deleted.cs','delete');git('add','.');git('commit','-qm','fixture baseline');git('checkout','-qb','feature');
    run({repository,git,write});
  } finally {rmSync(repository,{recursive:true,force:true});}
}
test('audit sees committed, staged, unstaged, untracked, renamed and deleted files without modifying the repository',()=>fixture(({repository,git,write})=>{
  write('src/Core/committed.cs','committed');git('add','.');git('commit','-qm','fixture branch');
  git('mv','src/Core/old file.cs','src/Core/new name.cs');
  write('src/Core/staged.cs','staged');git('add','.');
  write('src/Core/committed.cs','unstaged');
  write('src/Unknown/未来.cs','untracked');git('rm','src/Core/deleted.cs');write('.env','SYNTHETIC_DO_NOT_READ');
  const before=git('status','--porcelain=v1');
  const result=auditImpact({repository,base:'develop',topics:[topic],routing});
  assert.ok(result.changes.some(change=>change.path==='src/Core/committed.cs'));
  assert.ok(result.changes.some(change=>change.path==='src/Core/staged.cs'));
  assert.ok(result.changes.some(change=>change.previousPath==='src/Core/old file.cs'&&change.path==='src/Core/new name.cs'));
  assert.ok(result.changes.some(change=>change.status==='D'&&change.path==='src/Core/deleted.cs'));
  assert.deepEqual(result.unmapped.map(change=>change.path),['src/Unknown/未来.cs']);
  assert.equal(result.changes.find(change=>change.path==='.env').classification,'protected-owner-review');
  assert.equal(git('status','--porcelain=v1'),before);
}));
test('renaming into another area retains the old source mapping; unknown sources stay visible',()=>{
  const result=classifyChanges([{status:'R100',path:'src/New/Model.cs',previousPath:'src/Core/old file.cs'},{status:'M',path:'src/Future/NewFeature.cs',previousPath:null}], [topic],routing);
  assert.deepEqual(result[0].topics,['model']);assert.equal(result[1].classification,'unmapped-product-source');
});
test('presentation, private material and verification changes do not invent public chapter changes',()=>{
  const result=classifyChanges(['pvad-designer/src/styles/layout.css','docs/operator/runbook.md','secrets/private.pem','tests/UnitTests.cs'].map(path=>({path,status:'M',previousPath:null})),[topic],routing);
  assert.deepEqual(result.map(change=>change.classification),['presentation-review','protected-owner-review','protected-owner-review','verification-only']);
  assert.ok(result.every(change=>change.surfaces.length===0));
});
test('report marks stale proof and missing artifacts without changing recorded tasks',()=>fixture(({repository,write})=>{
  write('src/Core/proof.cs','current');
  const source={path:'src/Core/proof.cs',sha256:createHash('sha256').update('current').digest('hex')};
  const task={id:'example',topicId:'model',status:'verified',finding:'proof',reason:null,returnCondition:null,sourceFingerprints:[source],evidence:[{kind:'content',recordedAt:'2026-12-05',command:'synthetic check',exitCode:0,summary:'local proof',sourceFingerprints:[source],artifact:'missing.json'}]};
  const maintenance={tasks:[task]};const before=JSON.stringify(maintenance);
  let report=reportMaintenance({repository,maintenance});
  assert.equal(report.tasks[0].effectiveStatus,'review-required');assert.equal(report.tasks[0].evidence[0].artifactAvailable,false);
  write('missing.json','{}');report=reportMaintenance({repository,maintenance});assert.equal(report.tasks[0].effectiveStatus,'verified');
  write('src/Core/proof.cs','changed');report=reportMaintenance({repository,maintenance});assert.equal(report.tasks[0].evidence[0].fresh,false);assert.equal(report.tasks[0].effectiveStatus,'review-required');
  assert.equal(JSON.stringify(maintenance),before);
}));
test('report preserves explicit deferrals and missing sources cause review rather than fabricated success',()=>fixture(({repository})=>{
  const maintenance={tasks:[{id:'later',topicId:'model',status:'deferred',finding:'cloud not chosen',reason:'Owner deferred production',returnCondition:'Owner chooses a provider',sourceFingerprints:[{path:'missing.cs',sha256:'0'.repeat(64)}],evidence:[]}]};
  const report=reportMaintenance({repository,maintenance});assert.equal(report.tasks[0].recordedStatus,'deferred');assert.equal(report.tasks[0].effectiveStatus,'review-required');assert.equal(report.tasks[0].reason,'Owner deferred production');
}));
test('routing and publication reject invalid topics, private artifacts and key material',()=>{
  assert.throws(()=>classifyChanges([], [topic],{rules:[{pattern:'^src/',topics:['invented'],review:'review'}]}),/unknown topic/);
  for(const path of ['docs/operator/runbook.md','docs/../private.md','docs/keys/test.pem','docs/.env','product-metadata/documentation-maintenance.json']) assert.throws(()=>assertPublicAsset(path,''),/Protected/);
  assert.throws(()=>assertPublicAsset('docs/examples/example.cs','-----BEGIN PRIVATE KEY-----\nSYNTHETIC'),/Private key/);
  assert.ok(checkPublication().publishedAssets>0);
});
test('successful current evidence supersedes history while partial-scope proof cannot verify a task',()=>fixture(({repository,write})=>{
  write('src/Core/proof.cs','current');
  const source={path:'src/Core/proof.cs',sha256:createHash('sha256').update('current').digest('hex')};
  const old={kind:'schema',recordedAt:'2026-12-04',command:'historical',exitCode:1,summary:'old failure',sourceFingerprints:[],artifact:null};
  const task={id:'proof',topicId:'model',status:'verified',finding:'proof',reason:null,returnCondition:null,sourceFingerprints:[source],evidence:[old,{...old,exitCode:0,sourceFingerprints:[source]}]};
  assert.equal(reportMaintenance({repository,maintenance:{tasks:[task]}}).tasks[0].effectiveStatus,'verified');
  task.sourceFingerprints.push({...source,path:'src/Core/other.cs'});write('src/Core/other.cs','current');
  assert.equal(reportMaintenance({repository,maintenance:{tasks:[task]}}).tasks[0].effectiveStatus,'review-required');
}));


test('versioned API and relay containers require release documentation review without exempting other containers', () => {
  const topics = JSON.parse(readFileSync(new URL('../../product-metadata/documentation-topics.json', import.meta.url), 'utf8')).topics;
  const routing = JSON.parse(readFileSync(new URL('../../product-metadata/documentation-routing.json', import.meta.url), 'utf8'));
  const paths = ['PVAD.WebApi/Dockerfile', 'src/Observability/PVAD.Observability.WebhookRelay/Dockerfile', 'src/UnreviewedService/Dockerfile'];
  const result = classifyChanges(paths.map(path => ({status: 'M', path, previousPath: null})), topics, routing);
  assert.ok(result[0].topics.includes('documentation-map'));
  assert.ok(result[1].topics.includes('documentation-map'));
  assert.equal(result[2].classification, 'unmapped-product-source');
});
