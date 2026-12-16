import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { demoRoute, demoRoutes } from '../../shared/demoRoutes.js';
import { publicDemos } from '../src/demoData.js';
import { viewExamples } from '../src/try/startPage.js';
import { viewerFiles } from '../src/try/viewerWorkspace.js';
import { taskDemos } from '../src/try/taskDemos.js';
import { wave3Demos } from '../src/try/wave3Demos.js';
import report from '../../../tools/demo-samples/input/report.json' with { type: 'json' };

// Company and Documentation link to the Demo site (checklists/Try-PVADE-Redesign.md, after step 7). Every address they
// use must open a real demo, never the not-found page or a redirect.
function isDemoAddress(hash) {
  if (hash === '#try/invoice' || hash === '#try/viewer') return true;
  if ([...taskDemos, ...wave3Demos].some((demo) => hash === `#${demo.route}`)) return true;
  const viewer = hash.match(/^#try\/viewer\?f=(\w+)$/);
  if (viewer) return Object.hasOwn(viewerFiles, viewer[1]);
  const reportRoute = hash.match(/^#try\/report\?d=(\w+)&s=(\w+)$/);
  if (reportRoute) return Object.hasOwn(report.datasets, reportRoute[1]) && Object.hasOwn(report.scopes, reportRoute[2]);
  const example = hash.match(/^#demo\/([\w-]+)$/);
  return Boolean(example && viewExamples.some((demo) => demo.id === example[1]));
}

test('every public demo id has exactly one address, and each address opens a demo', () => {
  assert.deepEqual(Object.keys(demoRoutes).sort(), publicDemos.map((demo) => demo.id).sort());
  for (const [id, hash] of Object.entries(demoRoutes)) assert.ok(isDemoAddress(hash), `${id}: ${hash}`);
  assert.throws(() => demoRoute('file-importer-flow'), /No public demo/);
});

test('Company and Documentation link only to current demo addresses', () => {
  for (const site of ['PVAD.Company', 'PVAD.Documentation']) {
    const source = readFileSync(new URL(`../../${site}/src/main.js`, import.meta.url), 'utf8');
    const literals = [...source.matchAll(/\$\{siteLinks\.demo\}(#[^`"'\s$]+)/g)].map((match) => match[1]);
    assert.ok(literals.length > 0 || source.includes('demoRoute('), site);
    for (const hash of literals) assert.ok(isDemoAddress(hash), `${site}: ${hash}`);
    assert.doesNotMatch(source, /#demo\/\$\{/, `${site} builds #demo/<id> itself instead of using demoRoute`);
  }
});
