import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSdkSbom, validateSdkSbom } from './sdk-sbom.mjs';

const hash = 'a'.repeat(64);
const version = '2.0.0-sdk-rehearsal.1.rtest';
function fixture() {
  const root = 'PVAD.Pdf/' + version;
  const dependency = 'Vendor.Native/1.2.3';
  return {
    customer: 'PVAD.Pdf', version, created: '2026-12-19T12:00:00Z',
    assets: { libraries: { [root]: { type: 'package' }, [dependency]: { type: 'package' } },
      targets: { 'net10.0': { [root]: { dependencies: { 'Vendor.Native': '1.2.3' } }, [dependency]: {} } } },
    firstParty: { 'PVAD.Pdf': { archiveSha256: hash } },
    thirdParty: { [dependency]: { license: { type: 'expression', value: 'MIT' }, notices: [{ role: 'license' }],
      textStatus: 'included-unreviewed', nativeAssets: { assets: [{ file: 'runtimes/linux-x64/native/lib.so', sha256: hash,
        assetKind: 'shared-library', binaryFormat: 'ELF', architectures: ['x64'], runtimeIdentifier: 'linux-x64' }] } } },
    feedHashes: { 'vendor.native.1.2.3.nupkg': hash },
  };
}

test('SDK SPDX documents bind the actual package graph, binary evidence and archive hashes', () => {
  const doc = createSdkSbom(fixture());
  assert.equal(doc.spdxVersion, 'SPDX-2.3');
  assert.equal(doc.packages.length, 2);
  assert.equal(doc.files.length, 1);
  assert.equal(doc.relationships.length, 3);
  assert.deepEqual(doc.packages.map(pkg => pkg.licenseDeclared), ['NOASSERTION', 'MIT']);
  assert.ok(doc.packages.every(pkg => pkg.licenseConcluded === 'NOASSERTION' && pkg.filesAnalyzed === false));
  assert.ok(doc.relationships.some(edge => edge.relationshipType === 'CONTAINS'));
  assert.ok(doc.relationships.some(edge => edge.relationshipType === 'DEPENDS_ON'));
});

test('SDK SBOM rejects incomplete notice and dependency evidence and disconnected packages', () => {
  const missing = fixture(); missing.thirdParty['Vendor.Native/1.2.3'].notices = [];
  assert.throws(() => createSdkSbom(missing), /Missing original license/);
  const missingHash = fixture(); missingHash.feedHashes = {};
  assert.throws(() => createSdkSbom(missingHash));
  const graph = fixture(); graph.assets.targets['net10.0']['PVAD.Pdf/' + version].dependencies = { Unknown: '1' };
  assert.throws(() => createSdkSbom(graph), /Unresolved SDK dependency/);
  const doc = createSdkSbom(fixture());
  doc.relationships = doc.relationships.filter(edge => edge.relationshipType !== 'DEPENDS_ON');
  assert.throws(() => validateSdkSbom(doc, 2), /Orphaned SDK dependency/);
});
