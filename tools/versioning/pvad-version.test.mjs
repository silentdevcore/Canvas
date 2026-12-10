import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import {
  aggregateReleaseFragments,
  bumpVersion,
  changedReleaseFragmentImpactFromGit,
  checkRepository,
  compareVersions,
  curateReleaseNotes,
  validateConciseRelease,
  prepareRelease,
  prepareReleaseFromFragments,
  previewReleaseFromFragments,
  readReleaseFragments,
  releaseFragmentImpact,
  releaseImpact,
  renderReleaseDryRun,
  renderReleaseNotes,
  synchronizeVersions,
  validateChangedReleaseFragment,
  validateNextVersion,
  validateReleaseFragment,
  validateReleasePullRequest,
} from './pvad-version.mjs';

const execFileAsync = promisify(execFile);

const packagePaths = [
  'pvad-designer/package.json',
  'websites/PVAD.Account/package.json',
  'websites/PVAD.Admin/package.json',
  'websites/PVAD.Company/package.json',
  'websites/PVAD.Demo/package.json',
  'websites/PVAD.Documentation/package.json',
  'tools/PVAD.Mcp/package.json',
];
const lockPaths = [
  'pvad-designer/package-lock.json',
  'websites/PVAD.Admin/package-lock.json',
  'tools/PVAD.Mcp/package-lock.json',
];
const dockerPaths = [
  'PVAD.WebApi/Dockerfile',
  'src/Observability/PVAD.Observability.WebhookRelay/Dockerfile',
];
const composePaths = ['deploy/api/docker-compose.api.yml'];

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'pvad-version-'));
  await writeFile(join(root, 'VERSION'), '1.0.0\n');
  for (const path of packagePaths) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), '{"name":"test","version":"0.1.0"}\n');
  }
  for (const path of lockPaths) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), '{"version":"0.1.0","packages":{"":{"version":"0.1.0"}}}\n');
  }
  for (const path of dockerPaths) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), 'ARG PVAD_VERSION=0.1.0\n');
  }
  for (const path of composePaths) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), 'PVAD_VERSION: ${PVAD_VERSION:-0.1.0}\n');
  }
  await mkdir(join(root, 'product-metadata'), { recursive: true });
  await writeFile(join(root, 'product-metadata/pvad-releases.json'), JSON.stringify({
    schemaVersion: 1,
    product: 'PVAD',
    releases: [{
      version: '1.0.0',
      publishedAt: '2026-07-28',
      channel: 'stable',
      title: 'PXA 1.0.0',
      summary: 'Baseline release.',
      documentationPath: '/#release-notes-1-0-0',
      components: ['api'],
      featureIds: [],
      changes: {
        added: ['Baseline.'],
        improved: [],
        fixed: [],
        security: [],
        deprecated: [],
        breaking: [],
      },
    }],
  }));
  return root;
}

function fragment(overrides = {}) {
  return {
    id: 'designer-page-navigation',
    impact: 'minor',
    components: ['designer'],
    category: 'improved',
    summary: 'Large Designer pages can be navigated horizontally and vertically.',
    featureIds: ['designer.page-navigation'],
    documentation: ['/#designer-page-settings'],
    breaking: false,
    ...overrides,
  };
}

async function writeFragment(root, name, value) {
  const directory = join(root, 'product-metadata/release-fragments');
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
}

test('calculates strict stable Semantic Version bumps', () => {
  assert.equal(bumpVersion('1.2.3', 'patch'), '1.2.4');
  assert.equal(bumpVersion('1.2.3', 'minor'), '1.3.0');
  assert.equal(bumpVersion('1.2.3', 'major'), '2.0.0');
  assert.equal(compareVersions('2.0.0', '1.99.99') > 0, true);
  assert.equal(releaseImpact('1.2.3', '1.2.4'), 'patch');
  assert.equal(releaseImpact('1.2.3', '1.3.0'), 'minor');
  assert.equal(releaseImpact('1.2.3', '2.0.0'), 'major');
  assert.throws(() => releaseImpact('1.2.3', '1.4.0'), /not a single release increase/);
  assert.throws(() => bumpVersion('1.2.3-beta.1', 'patch'), /Invalid stable/);
});

test('synchronizes package manifests and lockfiles', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  assert.equal(await checkRepository(root), '1.0.0');
  const lock = JSON.parse(await readFile(join(root, lockPaths[0]), 'utf8'));
  assert.equal(lock.version, '1.0.0');
  assert.equal(lock.packages[''].version, '1.0.0');
  assert.match(await readFile(join(root, dockerPaths[0]), 'utf8'), /PVAD_VERSION=1\.0\.0/);
  assert.match(await readFile(join(root, composePaths[0]), 'utf8'), /PVAD_VERSION:-1\.0\.0/);
});

test('prepares the exact next version and requires curated release content', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  assert.equal(await prepareRelease(root, 'minor', '2026-08-01'), '1.1.0');
  await assert.rejects(checkRepository(root), /public safety rule for placeholder or markup/);
});

test('validates one matching release label and allowed source branch', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  await validateReleasePullRequest({
    repoRoot: root,
    baseVersion: '0.9.0',
    labels: ['release:major'],
    headRef: 'develop',
  });
  await assert.rejects(validateReleasePullRequest({
    repoRoot: root,
    baseVersion: '0.9.0',
    labels: ['release:major', 'release:patch'],
    headRef: 'develop',
  }), /exactly one/);
  await assert.rejects(validateReleasePullRequest({
    repoRoot: root,
    baseVersion: '0.9.0',
    labels: ['release:major'],
    headRef: 'feature/example',
  }), /develop or hotfix/);
});

test('renders curated GitHub release notes from the shared manifest', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  const notes = await renderReleaseNotes(root, '1.0.0');
  assert.match(notes, /^# PXA 1\.0\.0/m);
  assert.match(notes, /## Added/);
  assert.match(notes, /Baseline\./);
});

test('accepts only one forward stable release step', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  assert.equal(await validateNextVersion(root, '0.9.0'), '1.0.0');
  await assert.rejects(validateNextVersion(root, '1.0.0'), /not a single/);
  await assert.rejects(validateNextVersion(root, '2.0.0'), /not a single/);
});

test('validates release fragment structure and safety boundaries', () => {
  assert.equal(validateReleaseFragment(fragment()).impact, 'minor');
  assert.equal(validateReleaseFragment(fragment({
    category: 'security',
    securityReviewed: true,
  })).securityReviewed, true);
  assert.throws(
    () => validateReleaseFragment(fragment({ impact: 'none' })),
    /meaningful reason/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({
      impact: 'patch',
      category: 'breaking',
      breaking: true,
    })),
    /breaking changes require impact 'major'/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ documentation: ['https://example.com'] })),
    /safe root-relative paths/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ components: ['unknown'] })),
    /unknown component/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ summary: 'TODO: document this later.' })),
    /public safety rule for placeholder or markup/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ summary: 'Use [this link](javascript:alert(1)) now.' })),
    /public safety rule for placeholder or markup/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ category: 'security' })),
    /securityReviewed true/,
  );
  assert.throws(
    () => validateReleaseFragment(fragment({ securityReviewed: true })),
    /only allowed for security changes/,
  );
  for (const [name, summary] of [
    ['internal ticket reference', 'Resolved internal ticket PXA-431 before publication.'],
    ['customer email address', 'Improved delivery for jane.doe@example.com workflows.'],
    ['customer IP address', 'Improved connectivity for host 203.0.113.42 in production.'],
    ['customer identifier', 'Corrected tenant 550e8400-e29b-41d4-a716-446655440000 processing.'],
    ['assigned credential', 'Rotated client_secret=not-a-real-secret before deployment.'],
    ['GitHub token', 'Removed token ghp_abcdefghijklmnopqrstuvwxyz123456 from output.'],
    ['JSON Web Token', 'Removed eyJabcdefghijk.abcdefghijklmnop.abcdefghijklmnop from output.'],
  ]) {
    assert.throws(
      () => validateReleaseFragment(fragment({ summary })),
      new RegExp(`public safety rule for ${name}`),
    );
  }
  assert.equal(
    validateReleaseFragment(fragment({
      summary: 'API key rotation now supports tenant-safe administrative workflows.',
    })).impact,
    'minor',
  );
});

test('rejects unsafe text and unreviewed security details in published releases', async () => {
  const unsafeTextRoot = await fixture();
  await synchronizeVersions(unsafeTextRoot, '1.0.0');
  const unsafeManifestPath = join(unsafeTextRoot, 'product-metadata/pvad-releases.json');
  const unsafeManifest = JSON.parse(await readFile(unsafeManifestPath, 'utf8'));
  unsafeManifest.releases[0].summary = 'Prepared for customer@example.com without public review.';
  await writeFile(unsafeManifestPath, JSON.stringify(unsafeManifest));
  await assert.rejects(checkRepository(unsafeTextRoot), /customer email address/);

  const securityRoot = await fixture();
  await synchronizeVersions(securityRoot, '1.0.0');
  const securityManifestPath = join(securityRoot, 'product-metadata/pvad-releases.json');
  const securityManifest = JSON.parse(await readFile(securityManifestPath, 'utf8'));
  securityManifest.releases[0].changes.security = ['Authentication validation now rejects unsafe credentials.'];
  await writeFile(securityManifestPath, JSON.stringify(securityManifest));
  await assert.rejects(checkRepository(securityRoot), /securityReviewed true/);
});

test('aggregates fragments deterministically using the highest impact', () => {
  const fragments = [
    fragment(),
    fragment({
      id: 'api-validation-fix',
      impact: 'patch',
      components: ['api'],
      category: 'fixed',
      summary: 'API validation now reports consistent document errors.',
      featureIds: [],
      documentation: [],
    }),
    fragment({
      id: 'internal-test-update',
      impact: 'none',
      category: 'improved',
      summary: 'Internal release tooling tests cover another fixture.',
      featureIds: [],
      documentation: [],
      reason: 'This change only updates internal test coverage.',
    }),
  ];
  const aggregate = aggregateReleaseFragments(fragments);
  assert.equal(aggregate.impact, 'minor');
  assert.deepEqual(aggregate.components, ['api', 'designer']);
  assert.equal(aggregate.changes.improved.length, 1);
  assert.equal(aggregate.changes.fixed.length, 1);
  assert.deepEqual(aggregate.fragmentIds, ['api-validation-fix', 'designer-page-navigation']);
  assert.deepEqual(aggregateReleaseFragments(fragments.toReversed()), aggregate);
});

test('prepares a complete release from pending fragments and consumes them', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  await writeFragment(root, 'designer-page-navigation', fragment());
  await writeFragment(root, 'api-validation-fix', fragment({
    id: 'api-validation-fix',
    impact: 'patch',
    components: ['api'],
    category: 'fixed',
    summary: 'API validation now reports consistent document errors.',
    featureIds: [],
    documentation: [],
  }));

  const result = await prepareReleaseFromFragments(root, {
    notes: {schemaVersion: 1, version: '1.1.0', title: 'Document workspace improvements', summary: 'This release improves Designer navigation and API validation.', highlights: [
      {category: 'improved', text: 'Navigate large Designer pages more easily.', fragmentIds: ['designer-page-navigation']},
      {category: 'fixed', text: 'Document errors include consistent validation details.', fragmentIds: ['api-validation-fix']},
    ]},
    summary: 'This release improves Designer navigation and API validation.',
    publishedAt: '2026-08-02',
  });

  assert.equal(result.version, '1.1.0');
  assert.equal(result.impact, 'minor');
  assert.equal(result.fragmentCount, 2);
  assert.equal(await checkRepository(root), '1.1.0');
  assert.deepEqual(await readReleaseFragments(root), []);
  const manifest = JSON.parse(await readFile(join(root, 'product-metadata/pvad-releases.json'), 'utf8'));
  assert.deepEqual(manifest.releases[0].components, ['api', 'designer']);
  assert.equal(manifest.releases[0].changes.improved.length, 1);
  assert.equal(manifest.releases[0].changes.fixed.length, 1);
});

test('dry-runs Patch, Minor, and Major releases without changing repository state', async () => {
  const scenarios = [
    {
      impact: 'patch',
      category: 'fixed',
      breaking: false,
      version: '1.0.1',
      summary: 'Document validation now returns the correct error details.',
    },
    {
      impact: 'minor',
      category: 'added',
      breaking: false,
      version: '1.1.0',
      summary: 'Designers can now preview structured release information.',
    },
    {
      impact: 'major',
      category: 'breaking',
      breaking: true,
      version: '2.0.0',
      summary: 'The legacy document API is replaced by the versioned contract.',
    },
  ];

  for (const scenario of scenarios) {
    const root = await fixture();
    await synchronizeVersions(root, '1.0.0');
    await writeFragment(root, `dry-run-${scenario.impact}`, fragment({
      id: `dry-run-${scenario.impact}`,
      impact: scenario.impact,
      category: scenario.category,
      summary: scenario.summary,
      featureIds: [],
      documentation: [],
      breaking: scenario.breaking,
    }));
    const versionBefore = await readFile(join(root, 'VERSION'), 'utf8');
    const manifestPath = join(root, 'product-metadata/pvad-releases.json');
    const manifestBefore = await readFile(manifestPath, 'utf8');

    const preview = await previewReleaseFromFragments(root, {
      summary: `This is the customer-facing ${scenario.impact} release preview.`,
      publishedAt: '2026-08-03',
    });

    assert.equal(preview.impact, scenario.impact);
    assert.equal(preview.version, scenario.version);
    assert.equal(preview.requiresMajorConfirmation, scenario.impact === 'major');
    assert.match(renderReleaseDryRun(preview), /# PVAD Release Dry Run/);
    assert.equal(await readFile(join(root, 'VERSION'), 'utf8'), versionBefore);
    assert.equal(await readFile(manifestPath, 'utf8'), manifestBefore);
    assert.equal((await readReleaseFragments(root)).length, 1);
  }
});

test('requires explicit confirmation before preparing a Major release', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  await writeFragment(root, 'breaking-api-contract', fragment({
    id: 'breaking-api-contract',
    impact: 'major',
    components: ['api'],
    category: 'breaking',
    summary: 'The legacy document conversion contract is replaced by the versioned API.',
    featureIds: [],
    documentation: ['/#api-migration'],
    breaking: true,
  }));

  await assert.rejects(
    prepareReleaseFromFragments(root, {
      summary: 'This release introduces the next version of the public document API.',
    }),
    /explicit '--confirm-major'/,
  );
  await assert.rejects(
    previewReleaseFromFragments(root, {
      summary: 'This release introduces the next version of the public document API.',
      publishedAt: '03.08.2026',
    }),
    /publication date must use 'YYYY-MM-DD'/,
  );
});

test('requires a changed release fragment for develop pull requests', () => {
  assert.deepEqual(
    validateChangedReleaseFragment([
      'pvad-designer/src/App.tsx',
      'product-metadata/release-fragments/designer-app.json',
    ]),
    ['product-metadata/release-fragments/designer-app.json'],
  );
  assert.throws(
    () => validateChangedReleaseFragment(['pvad-designer/src/App.tsx']),
    /must change a JSON file/,
  );
});

test('calculates pull request impact from trusted Git objects', async () => {
  assert.equal(releaseFragmentImpact([
    fragment({ impact: 'none', reason: 'This change only updates internal release automation.' }),
    fragment({ id: 'api-fix', impact: 'patch', category: 'fixed', featureIds: [], documentation: [] }),
  ]), 'patch');

  const root = await mkdtemp(join(tmpdir(), 'pvad-impact-label-'));
  await execFileAsync('git', ['init'], { cwd: root });
  await execFileAsync('git', ['config', 'user.email', 'release-test@example.test'], { cwd: root });
  await execFileAsync('git', ['config', 'user.name', 'PVAD Release Test'], { cwd: root });
  await writeFile(join(root, 'README.md'), 'base\n');
  await execFileAsync('git', ['add', '.'], { cwd: root });
  await execFileAsync('git', ['commit', '-m', 'Base'], { cwd: root });
  const { stdout: baseOutput } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root });
  await writeFragment(root, 'designer-page-navigation', fragment());
  await execFileAsync('git', ['add', '.'], { cwd: root });
  await execFileAsync('git', ['commit', '-m', 'Add fragment'], { cwd: root });
  const { stdout: headOutput } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root });

  assert.equal(await changedReleaseFragmentImpactFromGit(
    root,
    baseOutput.trim(),
    headOutput.trim(),
  ), 'minor');
  await assert.rejects(
    changedReleaseFragmentImpactFromGit(root, 'HEAD', headOutput.trim()),
    /exact base-ref commit SHA/,
  );
});

test('impact label workflow executes only trusted base tooling', async () => {
  const workflow = await readFile(join(process.cwd(), '.github/workflows/sync-impact-label.yml'), 'utf8');
  assert.match(workflow, /pull_request_target:/);
  assert.match(workflow, /node control-source\/tools\/versioning\/pvad-version\.mjs change-impact/);
  assert.match(workflow, /ref: refs\/pull\/\$\{\{ github\.event\.pull_request\.number \}\}\/head/);
  assert.match(workflow, /pull-requests: write/);
  assert.doesNotMatch(workflow, /node change-source|npm --prefix change-source|run:.*change-source\//);
});

test('rejects duplicate fragment IDs and unknown feature references', async () => {
  const duplicateRoot = await fixture();
  await writeFragment(duplicateRoot, 'first', fragment());
  await writeFragment(duplicateRoot, 'second', fragment({ summary: 'Another valid customer-facing release summary.' }));
  await assert.rejects(readReleaseFragments(duplicateRoot), /Duplicate release fragment id/);

  const unknownFeatureRoot = await fixture();
  await writeFile(
    join(unknownFeatureRoot, 'product-metadata/designer-features.json'),
    '{"features":[{"id":"designer.known"}]}\n',
  );
  await writeFragment(unknownFeatureRoot, 'unknown-feature', fragment({
    featureIds: ['designer.unknown'],
  }));
  await assert.rejects(readReleaseFragments(unknownFeatureRoot), /Unknown release fragment feature ID/);
});

test('blocks stable release validation while fragments remain pending', async () => {
  const root = await fixture();
  await synchronizeVersions(root, '1.0.0');
  await writeFragment(root, 'pending-fix', fragment({
    id: 'pending-fix',
    impact: 'patch',
    featureIds: [],
  }));
  await assert.rejects(validateNextVersion(root, '0.9.0'), /unaggregated release fragment/);
});

async function addNativeMetadata(root) {
  const path = join(root, 'src/Licensing/PVAD.Licensing/LibraryRelease.json');
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify({ version: '1.0.0', publishedAt: '2026-07-28' }));
  return path;
}

test('release preparation synchronizes immutable native release metadata', async () => {
  const root = await fixture();
  const path = await addNativeMetadata(root);
  await prepareRelease(root, 'minor', '2026-11-15');
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), { version: '1.1.0', publishedAt: '2026-11-15' });
});

test('fragment preparation synchronizes native metadata without mutating published entries', async () => {
  const root = await fixture();
  const path = await addNativeMetadata(root);
  await writeFragment(root, 'native-foundation', fragment({ id: 'native-foundation', featureIds: [] }));
  await prepareReleaseFromFragments(root, {
    notes: {schemaVersion: 1, version: '1.1.0', title: 'Offline license verification', summary: 'Introduced offline native library license verification.', highlights: [
      {category: 'improved', text: 'Verify native licenses offline.', fragmentIds: ['native-foundation']},
    ]},
    summary: 'Introduced offline native library license verification.', publishedAt: '2026-11-15',
  });
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), { version: '1.1.0', publishedAt: '2026-11-15' });
  const manifest = JSON.parse(await readFile(join(root, 'product-metadata/pvad-releases.json'), 'utf8'));
  assert.equal(manifest.releases[1].publishedAt, '2026-07-28');
});

test('native metadata drift and invented release dates are rejected before synchronization writes', async () => {
  const root = await fixture();
  const path = await addNativeMetadata(root);
  await synchronizeVersions(root, '1.0.0');
  await writeFile(path, JSON.stringify({ version: '1.0.0', publishedAt: '2026-11-15' }));
  await assert.rejects(checkRepository(root), /Native library release metadata/);
  await assert.rejects(synchronizeVersions(root, '1.0.1'), /exact curated release date/);
  assert.equal((await readFile(join(root, 'VERSION'), 'utf8')).trim(), '1.0.0');
});


test('raw aggregation cannot prepare or consume fragments without editorial notes', async () => {
  const root = await fixture();
  await writeFragment(root, 'designer-page-navigation', fragment());
  await assert.rejects(prepareReleaseFromFragments(root, {
    summary: 'A valid customer-facing summary without a reviewed highlight file.',
  }), /requires reviewed --notes-file/);
  assert.equal((await readFile(join(root, 'VERSION'), 'utf8')).trim(), '1.0.0');
  assert.equal((await readReleaseFragments(root)).length, 1);
});

test('curated notes reject invented, internal, oversized and missing breaking coverage', () => {
  const source = fragment();
  const notes = {schemaVersion: 1, version: '1.1.0', title: 'Document workspace',
    summary: 'Navigate document workspaces with clearer controls.',
    highlights: [{category: 'improved', text: 'Navigate large document pages.', fragmentIds: [source.id]}]};
  assert.equal(curateReleaseNotes(notes, [source], '1.1.0').changes.improved.length, 1);
  assert.throws(() => curateReleaseNotes(notes, [], '1.1.0'), /unknown or internal/);
  assert.throws(() => curateReleaseNotes(notes, [{...source, impact: 'none'}], '1.1.0'), /unknown or internal/);
  assert.throws(() => curateReleaseNotes({...notes, highlights: Array(7).fill(notes.highlights[0])}, [source], '1.1.0'), /1 to 6/);
  assert.throws(() => curateReleaseNotes({...notes, highlights: [{...notes.highlights[0], text: 'x'.repeat(181)}]}, [source], '1.1.0'), /highlight/);
  const breaking = {...source, id: 'new-api', impact: 'major', category: 'breaking', breaking: true};
  assert.throws(() => curateReleaseNotes(notes, [source, breaking], '1.1.0'), /Every breaking fragment/);
  const majorNotes = {...notes, version: '2.0.0', migrationPath: '/#upgrade', highlights: [
    notes.highlights[0], {...notes.highlights[0], text: 'Review updated navigation controls.'},
    {category: 'breaking', text: 'Update integrations before upgrading.', fragmentIds: ['new-api']},
  ]};
  assert.equal(curateReleaseNotes(majorNotes, [source, breaking], '2.0.0').migrationPath, '/#upgrade');
  assert.throws(() => curateReleaseNotes({...majorNotes, migrationPath: '//outside.example'}, [source, breaking], '2.0.0'), /safe root-relative/);
  assert.throws(() => curateReleaseNotes({...majorNotes, migrationPath: undefined}, [source, breaking], '2.0.0'), /requires a migrationPath/);
  assert.throws(() => curateReleaseNotes(majorNotes, [source, breaking], '3.0.0'), /next version/);
});

test('published historical notes retain their original format while new releases require concise notes', () => {
  validateConciseRelease({version: '1.1.0'});
  assert.throws(() => validateConciseRelease({version: '2.0.0'}), /requires reviewed concise-v1/);
});
