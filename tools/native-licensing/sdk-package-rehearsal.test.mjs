import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { sdkPackages, sdkCustomerPackages, sdkPackageClosure, validateSdkConsumerAssets, validateSdkPackageContents } from './sdk-package-rehearsal.mjs';
import { main } from './sdk-security-rehearsal.mjs';

const version = '2.0.0-sdk-rehearsal.1.rtest';
const assetsFor = ids => ({
  libraries: Object.fromEntries(sdkPackageClosure(ids).map(id => [`${id}/${version}`, { type: 'package' }])),
});

test('the four customer packages resolve separate minimal creation graphs', () => {
  assert.equal(Object.keys(sdkPackages).length, 10);
  assert.deepEqual(sdkCustomerPackages, ['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet', 'PVAD.Generator']);
  assert.deepEqual(sdkPackageClosure(['PVAD.Pdf']), [
    'PVAD.Core', 'PVAD.Infrastructure.Pdf', 'PVAD.Licensing', 'PVAD.Pdf', 'PVAD.Pdf.Engine',
  ]);
  assert.deepEqual(sdkPackageClosure(['PVAD.Word']), [
    'PVAD.Core', 'PVAD.Infrastructure.Word', 'PVAD.Licensing', 'PVAD.Word',
  ]);
  assert.deepEqual(sdkPackageClosure(['PVAD.Spreadsheet']), [
    'PVAD.Core', 'PVAD.Licensing', 'PVAD.Spreadsheet', 'PVAD.Spreadsheet.Engine',
  ]);
  assert.equal(sdkPackageClosure(['PVAD.Generator']).length, 10);
  assert.equal(sdkPackageClosure(['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet']).length, 9);
  assert.deepEqual(sdkPackageClosure(['PVAD.Generator', 'PVAD.Pdf']), sdkPackageClosure(['PVAD.Generator']));
  assert.throws(() => sdkPackageClosure(['PVAD.Importer']));
});

test('offline consumer validation rejects projects, version drift and forbidden graphs', () => {
  const ids = ['PVAD.Pdf'];
  assert.equal(validateSdkConsumerAssets(assetsFor(ids), ids, version), 5);
  for (const key of ['PVAD.Importer/2.0.0', 'PVAD.Word/2.0.0', 'NPOI/2.8.0', 'PVAD.Core/2.0.0']) {
    const assets = assetsFor(ids);
    assets.libraries[key] = { type: 'package' };
    assert.throws(() => validateSdkConsumerAssets(assets, ids, version));
  }
  const project = assetsFor(ids); project.libraries[`PVAD.Core/${version}`].type = 'project';
  assert.throws(() => validateSdkConsumerAssets(project, ids, version));
  const missing = assetsFor(ids); delete missing.libraries[`PVAD.Pdf.Engine/${version}`];
  assert.throws(() => validateSdkConsumerAssets(missing, ids, version));
  assert.throws(() => validateSdkConsumerAssets(assetsFor(ids), ids, '2.0.0'));
});

test('SDK rehearsal disallows externally supplied trust, package versions or publication options', () => {
  for (const args of [['--publish'], ['--packages', '--trust', '/tmp/foreign.json'], ['--packages', '--version', '2.0.0']])
    assert.throws(() => main(args), /only --packages/);
});

test('the SDK package content contract rejects unreviewed payloads and altered protected binaries', () => {
  const manifest = { xml: { assembly: 'PVAD.Licensing' }, files: { 'lib/net10.0/PVAD.Licensing.xml': 'xml-hash' } };
  const inspected = { id: 'PVAD.Licensing', files: {
    '_rels/.rels': 'rels', '[Content_Types].xml': 'types', 'PVAD.Licensing.nuspec': 'spec',
    'package/services/metadata/core-properties/nuget.psmdcp': 'core',
    'lib/net10.0/PVAD.Licensing.xml': 'xml-hash', 'lib/net10.0/PVAD.Licensing.dll': 'protected-dll',
    'docs/documentation-manifest.json': 'manifest-hash', 'README.md': 'readme-hash',
  } };
  const validate = value => validateSdkPackageContents(value, manifest, 'protected-dll', 'manifest-hash', { 'README.md': 'readme-hash' });
  validate(inspected);
  const added = structuredClone(inspected); added.files['docs/unapproved-key.json'] = 'unreviewed';
  assert.throws(() => validate(added), /Unexpected SDK package content/);
  const changed = structuredClone(inspected); changed.files['lib/net10.0/PVAD.Licensing.dll'] = 'different';
  assert.throws(() => validate(changed), /file hash mismatch/);
});

test('SDK packing stays restricted to the synthetic rehearsal until release provisioning exists', () => {
  const targets = readFileSync(new URL('../../Directory.Build.targets', import.meta.url), 'utf8');
  assert.match(targets, /Name="PvadRequireProtectedSdkPackage" BeforeTargets="GenerateNuspec"/);
  assert.match(targets, /<Error Condition="'\$\(PvadSdkPackageRehearsal\)' != 'true'"/);
});
