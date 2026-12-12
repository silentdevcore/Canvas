import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkFoundation, validateShape } from './check-foundation.mjs';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));
const setup = () => ({ topics: json('product-metadata/documentation-topics.json'), maintenance: json('product-metadata/documentation-maintenance.json') });
test('all allocated topics are tracked and handbook retains all six exact language versions per integrated topic', () => {
  const report = checkFoundation();
  assert.equal(report.topics, 16);
  assert.equal(report.pilotLocales, 78);
  assert.ok(report.tasks.every(task => !task.staleSources.length && task.effectiveStatus === task.recordedStatus));
});
test('missing translation or unallocated topic cannot pass', () => {
  const input = setup(); input.topics.topics[0].contentFiles.pop();
  assert.throws(() => checkFoundation(input), /Incomplete pilot locales/);
  const other = setup(); other.topics.topics[0].id = 'invented';
  assert.throws(() => checkFoundation(other), /Unallocated topic/);
});
test('silent removal of existing pilot text is rejected', () => {
  const input = setup(); const path = input.topics.topics[0].contentFiles[0];
  const content = json(path); content.handbook.parts.pop();
  assert.throws(() => checkFoundation({ ...input, readSource: file => file === path ? Buffer.from(JSON.stringify(content)) : read(file) }), /Pilot content loss/);
});
test('changed sources invalidate evidence without silently rewriting the register', () => {
  const input = setup(); input.maintenance.tasks.forEach(task => { task.status = 'review-required'; }); const before = JSON.stringify(input.maintenance);
  const path = input.topics.topics[1].sourcePaths.find(path => path.endsWith('DocumentationReference.tsx'));
  const report = checkFoundation({ ...input, readSource: file => file === path ? Buffer.concat([read(file), Buffer.from('\n// new contract')]) : read(file) });
  assert.ok(report.tasks.every(task => task.effectiveStatus === 'review-required' && task.staleSources.includes(path)));
  assert.equal(JSON.stringify(input.maintenance), before);
});
test('changed localized source requires deliberate pilot reconciliation', () => {
  const path = setup().topics.topics[0].sourcePaths[0];
  assert.throws(() => checkFoundation({ readSource: file => file === path ? Buffer.concat([read(file), Buffer.from('\n')]) : read(file) }), /Pilot source stale/);
});
test('verified state requires successful evidence for the entire current source scope', () => {
  const input = setup(); const task = input.maintenance.tasks[0]; task.status = 'verified'; task.evidence = [];
  assert.throws(() => checkFoundation(input), /Unproven verified/);
  task.evidence = [{ kind: 'schema', command: 'node tools/documentation/check-foundation.mjs', exitCode: 1, recordedAt: '2026-12-05', environment: 'synthetic-test', sourceFingerprints: task.sourceFingerprints, artifact: null, summary: 'Synthetic failing check' }];
  assert.throws(() => checkFoundation(input), /Failed or stale evidence/);
  task.evidence[0].exitCode = 0;
  assert.equal(checkFoundation(input).tasks[0].effectiveStatus, 'verified');
  task.evidence[0].sourceFingerprints = [];
  assert.throws(() => checkFoundation(input), /Failed or stale evidence/);
});
test('deferred work requires a reason and a return condition', () => {
  const input = setup(); const task = input.maintenance.tasks[0]; task.status = 'deferred';
  assert.throws(() => checkFoundation(input), /Missing reason/);
  task.reason = 'Waiting for content review'; task.returnCondition = 'Reviewer completes the semantic check';
  assert.equal(checkFoundation(input).tasks[0].effectiveStatus, 'deferred');
});
test('dependency cycles, missing tasks and incomplete source scope are rejected', () => {
  const input = setup(); const [first, second] = input.maintenance.tasks;
  first.dependencies = [second.id]; second.dependencies = [first.id];
  assert.throws(() => checkFoundation(input), /Dependency cycle/);
  first.dependencies = ['missing'];
  assert.throws(() => checkFoundation(input), /Invalid dependency/);
  const other = setup(); other.maintenance.tasks[0].sourceFingerprints.pop();
  assert.throws(() => checkFoundation(other), /Incomplete source scope/);
});
test('strict schemas reject unsupported fields and schema keywords', () => {
  const identified = { $id: 'https://pvade.com/schemas/test.schema.json', type: 'string', minLength: 2 };
  assert.doesNotThrow(() => validateShape('ok', identified));
  assert.throws(() => validateShape('', identified), /empty string/);
  const input = setup(); input.topics.topics[0].unexpected = true;
  assert.throws(() => checkFoundation(input), /unknown unexpected/);
  assert.throws(() => validateShape('x', { anyOf: [] }), /Unsupported schema keyword/);
});
test('current successful evidence can supersede failed history without rewriting the history', () => {
  const input = setup(); const task = input.maintenance.tasks[0]; task.status = 'verified';
  const historical = { kind:'content',command:'historical synthetic check',exitCode:1,recordedAt:'2026-12-04',environment:'synthetic test',sourceFingerprints:[],artifact:null,summary:'Failed old source' };
  task.evidence = [historical, {...historical,exitCode:0,recordedAt:'2026-12-05',sourceFingerprints:task.sourceFingerprints,summary:'Current synthetic proof'}];
  assert.equal(checkFoundation(input).tasks[0].effectiveStatus,'verified');
  assert.equal(task.evidence[0].exitCode,1);
  assert.deepEqual(task.evidence[0].sourceFingerprints,[]);
});
test('U-01: check and report reach the same verdict on missing, present, old and replaced artifacts', async () => {
  const { reportMaintenance } = await import('./maintenance-impact.mjs');
  const repository = new URL('../../', import.meta.url).pathname;
  const verdicts = patch => {
    const input = setup(); Object.assign(input.maintenance.tasks[0], patch);
    const id = input.maintenance.tasks[0].id;
    const check = checkFoundation(input).tasks.find(item => item.id === id);
    const report = reportMaintenance({ repository, maintenance: input.maintenance }).tasks.find(item => item.id === id);
    return [check.effectiveStatus, report.effectiveStatus];
  };
  const base = setup().maintenance.tasks[0];
  const proof = (artifact, exitCode = 0, fingerprints = base.sourceFingerprints) => ({ kind: 'content', command: 'synthetic', exitCode, recordedAt: '2026-12-06', environment: 'synthetic test', sourceFingerprints: fingerprints, artifact, summary: 'synthetic' });
  const present = 'product-metadata/documentation-maintenance.json';
  // Missing artifact of the only current proof: both must ask for review.
  assert.deepEqual(verdicts({ status: 'verified', evidence: [proof('artifacts/does-not-exist.json')] }), ['review-required', 'review-required']);
  // Present artifact and inline proof: both verified.
  assert.deepEqual(verdicts({ status: 'verified', evidence: [proof(present)] }), ['verified', 'verified']);
  assert.deepEqual(verdicts({ status: 'verified', evidence: [proof(null)] }), ['verified', 'verified']);
  // An old proof whose artifact is gone does not invalidate a current valid proof.
  assert.deepEqual(verdicts({ status: 'verified', evidence: [proof('artifacts/old-missing.json', 0, []), proof(null)] }), ['verified', 'verified']);
  // A current success replaces an old failure.
  assert.deepEqual(verdicts({ status: 'verified', evidence: [proof(null, 1, []), proof(present)] }), ['verified', 'verified']);
});
