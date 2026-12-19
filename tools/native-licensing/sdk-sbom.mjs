import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const sha = value => createHash('sha256').update(value).digest('hex');
const spdxId = (kind, identity) => `SPDXRef-${kind}-${sha(identity).slice(0, 32)}`;
const checksum = value => {
  assert.match(value, /^[a-f0-9]{64}$/);
  return [{ algorithm: 'SHA256', checksumValue: value }];
};

export function createSdkSbom({ customer, version, assets, firstParty, thirdParty, feedHashes, created }) {
  assert.deepEqual(Object.keys(assets.targets), ['net10.0'], 'SBOM must describe the accepted SDK target.');
  const target = assets.targets['net10.0'];
  assert.deepEqual(Object.keys(target).sort(), Object.keys(assets.libraries).sort(), 'SDK target and package graph differ.');
  assert.ok(Object.values(assets.libraries).every(library => library.type === 'package'), 'SDK SBOM requires a package-only graph.');
  const packages = [], files = [], relationships = [];
  const identities = new Map();
  const root = `${customer}/${version}`;
  assert.ok(target[root], 'Missing root package in SDK graph.');
  for (const key of Object.keys(target).sort()) {
    const [name, resolvedVersion] = key.split('/');
    assert.ok(name && resolvedVersion && !identities.has(name.toLowerCase()));
    const own = firstParty[name];
    const evidence = thirdParty[key];
    assert.ok(!!own !== !!evidence, 'Missing or ambiguous SDK dependency inventory: ' + key);
    if (own) assert.equal(resolvedVersion, version);
    else {
      assert.ok(evidence.notices.some(notice => notice.role === 'license'), 'Missing original license notice: ' + key);
      assert.equal(evidence.textStatus, 'included-unreviewed');
    }
    const archive = own?.archiveSha256 ?? feedHashes[`${name.toLowerCase()}.${resolvedVersion.toLowerCase()}.nupkg`];
    const identity = spdxId('Package', key);
    identities.set(name.toLowerCase(), identity);
    const declaredLicense = evidence?.license?.type === 'expression' &&
      ['MIT', 'Apache-2.0'].includes(evidence.license.value) ? evidence.license.value : 'NOASSERTION';
    packages.push({
      SPDXID: identity, name, versionInfo: resolvedVersion,
      packageFileName: `${name}.${resolvedVersion}.nupkg`,
      downloadLocation: 'NOASSERTION', filesAnalyzed: false, checksums: checksum(archive),
      licenseConcluded: 'NOASSERTION', licenseDeclared: declaredLicense, copyrightText: evidence?.copyright || 'NOASSERTION',
      licenseComments: own ? 'Synthetic SDK candidate; contractual distribution approval is pending.'
        : 'NuGet package declaration and original notices inventoried; component-level legal review remains pending.',
      externalRefs: [{ referenceCategory: 'PACKAGE-MANAGER', referenceType: 'purl',
        referenceLocator: `pkg:nuget/${encodeURIComponent(name)}@${encodeURIComponent(resolvedVersion)}` }],
    });
    for (const payload of evidence?.nativeAssets?.assets ?? []) {
      const path = `${key}/${payload.file}`;
      const id = spdxId('File', path);
      files.push({ SPDXID: id, fileName: './' + path, checksums: checksum(payload.sha256),
        fileTypes: [payload.assetKind === 'legacy-winrt-metadata-or-resource' ? 'OTHER' : 'BINARY'],
        licenseConcluded: 'NOASSERTION', licenseInfoInFiles: ['NOASSERTION'], copyrightText: 'NOASSERTION',
        comment: `${payload.assetKind}; ${payload.binaryFormat}; architectures: ${payload.architectures.join(', ') || 'not asserted'}; declared RID: ${payload.runtimeIdentifier ?? 'none'}.` });
      relationships.push({ spdxElementId: identity, relationshipType: 'CONTAINS', relatedSpdxElement: id });
    }
  }
  for (const [key, entry] of Object.entries(target)) {
    const from = identities.get(key.split('/')[0].toLowerCase());
    for (const dependency of Object.keys(entry.dependencies ?? {}).sort()) {
      const to = identities.get(dependency.toLowerCase());
      assert.ok(to, 'Unresolved SDK dependency edge: ' + dependency);
      relationships.push({ spdxElementId: from, relationshipType: 'DEPENDS_ON', relatedSpdxElement: to });
    }
  }
  const rootId = identities.get(customer.toLowerCase());
  relationships.push({ spdxElementId: 'SPDXRef-DOCUMENT', relationshipType: 'DESCRIBES', relatedSpdxElement: rootId });
  const document = {
    spdxVersion: 'SPDX-2.3', dataLicense: 'CC0-1.0', SPDXID: 'SPDXRef-DOCUMENT',
    name: `${customer}-${version}`,
    documentNamespace: `https://pvade.com/sbom/sdk/${encodeURIComponent(version)}/${encodeURIComponent(customer)}`,
    creationInfo: { created, creators: ['Organization: PVADE', 'Tool: PVAD SDK package rehearsal'] },
    comment: 'Synthetic local SDK candidate. Exact net10.0 NuGet closure and declared native payload inventory; partial file analysis, no legal conclusion, vulnerability scan or deployment-RID approval.',
    documentDescribes: [rootId], packages, files, relationships,
  };
  validateSdkSbom(document, Object.keys(target).length);
  return document;
}

export function validateSdkSbom(document, count) {
  assert.equal(document.spdxVersion, 'SPDX-2.3');
  assert.equal(document.dataLicense, 'CC0-1.0');
  assert.equal(document.packages.length, count);
  const ids = new Set([document.SPDXID, ...document.packages.map(p => p.SPDXID), ...document.files.map(f => f.SPDXID)]);
  assert.equal(ids.size, 1 + document.packages.length + document.files.length, 'Duplicate SPDX identifier.');
  for (const record of [...document.packages, ...document.files]) {
    assert.equal(record.licenseConcluded, 'NOASSERTION');
    assert.equal(record.checksums[0].algorithm, 'SHA256');
    assert.match(record.checksums[0].checksumValue, /^[a-f0-9]{64}$/);
  }
  assert.ok(document.documentDescribes.length === 1 && ids.has(document.documentDescribes[0]));
  const uniqueRelationships = new Set();
  for (const relationship of document.relationships) {
    assert.ok(ids.has(relationship.spdxElementId) && ids.has(relationship.relatedSpdxElement), 'Unresolved SPDX relationship.');
    const identity = JSON.stringify(relationship);
    assert.ok(!uniqueRelationships.has(identity), 'Duplicate SPDX relationship.');
    uniqueRelationships.add(identity);
  }
  const reached = new Set();
  function visit(id) {
    if (reached.has(id)) return;
    reached.add(id);
    for (const edge of document.relationships.filter(edge => edge.spdxElementId === id && edge.relationshipType === 'DEPENDS_ON'))
      visit(edge.relatedSpdxElement);
  }
  visit(document.documentDescribes[0]);
  assert.deepEqual([...reached].sort(), document.packages.map(p => p.SPDXID).sort(), 'Orphaned SDK dependency package.');
}
