import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './joint-package-rehearsal.mjs';
import { validateSdkSbom } from './sdk-sbom.mjs';

// Published NuGet.org repository certificate history and Microsoft author certificate history.
// Sources: https://devblogs.microsoft.com/dotnet/the-nuget-org-repository-signing-certificate-will-be-updated-as-soon-as-april-8th-2024/
// https://devblogs.microsoft.com/dotnet/microsoft-author-signing-certificate-update-2026/
const repositoryPins = [
  '0E5F38F57DC1BCC806D8494F4F90FBCEDD988B46760709CBEEC6F4219AA6157D',
  '5A2901D6ADA3D18260B9C6DFE2133C95D74B9EEF6AE0E5DC334C8454D1477DF4',
  '1F4B311D9ACC115C8DC8018B5A49E00FCE6DA8E2855F9F014CA6F34570BC482D',
];
const microsoftPins = [
  '3F9001EA83C560D712C24CF213C3D312CB3BFF51EE89435D3430BD06B5D0EECE',
  'AA12DA22A49BCE7D5C1AE64CC1F3D892F150DA76140F210ABD2CBFFCA2C18A27',
  '566A31882BE208BE4422F7CFD66ED09F5D4524A5994F50CCC8B05EC0528C1353',
  '9A1B131BEE0605433056A4EA3815478A8E177961A968C6C0027C1093D1FEB630',
];
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const cert = fingerprint => `<certificate fingerprint="${fingerprint}" hashAlgorithm="SHA256" allowUntrustedRoot="false"/>`;
const json = path => JSON.parse(readFileSync(path, 'utf8'));

export function signedFeedConfig(fingerprint, source = '/signed') {
  assert.match(fingerprint, /^[A-F0-9]{64}$/);
  assert.ok(['/signed', '/unsigned'].includes(source));
  return `<configuration>
    <config><add key="signatureValidationMode" value="require"/></config>
    <packageSources><clear/><add key="sdk" value="${source}"/><add key="dependencies" value="/third-party"/></packageSources>
    <packageSourceMapping><clear/><packageSource key="sdk"><package pattern="PVAD.*"/></packageSource>
    <packageSource key="dependencies"><package pattern="*"/></packageSource></packageSourceMapping>
    <auditSources><clear/></auditSources>
    <trustedSigners><clear/><author name="PVAD synthetic only">${cert(fingerprint)}</author>
    <author name="Microsoft">${microsoftPins.map(cert).join('')}</author>
    <repository name="NuGet.org" serviceIndex="https://api.nuget.org/v3/index.json">${repositoryPins.map(cert).join('')}</repository>
    </trustedSigners>
  </configuration>`;
}

export function rehearseSdkSigning({ image, work, secret, feed, thirdParty, packageVersion, inventory, consumers, root, sboms, sbomDirectory }) {
  assert.match(image, /^mcr\.microsoft\.com\/dotnet\/sdk@sha256:[a-f0-9]{64}$/);
  assert.match(packageVersion, /-sdk-rehearsal\./);
  const keys = join(secret, 'package-signing-keys');
  const input = join(work, 'signing-input');
  const signingKey = join(work, 'signing-key');
  const signed = join(work, 'signed-feed');
  const client = join(work, 'signed-client');
  for (const directory of [keys, input, signingKey, signed, client]) mkdirSync(directory, { mode: 0o700 });
  const key = file => join(keys, file);
  run('openssl', ['req', '-x509', '-newkey', 'rsa:3072', '-nodes', '-days', '2', '-sha256',
    '-subj', '/CN=PVAD synthetic package root', '-addext', 'keyUsage=critical,keyCertSign,cRLSign',
    '-addext', 'basicConstraints=critical,CA:TRUE,pathlen:0', '-keyout', key('root.key'), '-out', key('root.pem')]);
  run('openssl', ['req', '-new', '-newkey', 'rsa:3072', '-nodes', '-subj', '/CN=PVAD synthetic package signer',
    '-keyout', key('signer.key'), '-out', key('signer.csr')]);
  writeFileSync(key('ext.cnf'), 'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=codeSigning\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid,issuer\n');
  run('openssl', ['x509', '-req', '-in', key('signer.csr'), '-CA', key('root.pem'), '-CAkey', key('root.key'),
    '-CAcreateserial', '-days', '1', '-sha256', '-extfile', key('ext.cnf'), '-out', key('signer.pem')]);
  run('openssl', ['pkcs12', '-export', '-inkey', key('signer.key'), '-in', key('signer.pem'),
    '-certfile', key('root.pem'), '-out', key('signer.pfx'), '-passout', 'pass:']);
  run('openssl', ['x509', '-in', key('signer.pem'), '-outform', 'DER', '-out', key('signer.der')]);
  const fingerprint = sha(key('signer.der')).toUpperCase();
  copyFileSync(key('root.pem'), join(input, 'root.pem'));
  copyFileSync(key('signer.pfx'), join(signingKey, 'signer.pfx'));
  writeFileSync(join(client, 'NuGet.Config'), signedFeedConfig(fingerprint));
  writeFileSync(join(client, 'Unsigned.NuGet.Config'), signedFeedConfig(fingerprint, '/unsigned'));
  copyFileSync(join(root, 'docs/examples/creation-sdk/BundleExample.cs'), join(client, 'Program.cs'));
  copyFileSync(join(secret, 'sdk-create-edit.json'), join(input, 'sdk-create-edit.json'));
  writeFileSync(join(client, 'Client.csproj'), `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>
    <OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable></PropertyGroup><ItemGroup><PackageReference Include="PVAD.Generator" Version="[${packageVersion}]" /></ItemGroup></Project>`);

  const containerArgs = (signing) => ['run', '--rm', '--pull', 'never', '--network', 'none', '--platform', 'linux/arm64',
    '--env', 'DOTNET_NUGET_SIGNATURE_VERIFICATION=true', '--env', 'DOTNET_CLI_TELEMETRY_OPTOUT=1',
    '--env', 'DOTNET_CLI_HOME=/tmp/dotnet',
    '--mount', `type=bind,src=${feed},dst=/unsigned,readonly`,
    '--mount', `type=bind,src=${thirdParty},dst=/third-party,readonly`,
    '--mount', `type=bind,src=${input},dst=/input,readonly`,
    ...(signing ? ['--mount', `type=bind,src=${signingKey},dst=/signing-key,readonly`] : []),
    '--mount', `type=bind,src=${signed},dst=/signed${signing ? '' : ',readonly'}`,
    '--mount', `type=bind,src=${client},dst=/client`,
    '--workdir', '/client', '--entrypoint', '/bin/sh', image, '-ec'];
  const trustRoot = 'cat /input/root.pem >> "/usr/share/dotnet/sdk/$(dotnet --version)/trustedroots/codesignctl.pem"';
  const signOutput = run('docker', [...containerArgs(true), `${trustRoot}
    dotnet nuget sign /unsigned/*.nupkg --certificate-path /signing-key/signer.pfx --output /signed --hash-algorithm SHA256 --force-english-output
    dotnet nuget verify /signed/*.nupkg --all --certificate-fingerprint "$1" --configfile NuGet.Config --force-english-output
  `, 'sdk-sign', fingerprint]);
  const files = readdirSync(feed).sort();
  assert.deepEqual(readdirSync(signed).sort(), files);
  // Compare every non-signature ZIP entry byte-for-byte and create one tampered control.
  const signedContents = run('python3', ['-c', `
import hashlib,json,pathlib,sys,zipfile
unsigned,signed,control=map(pathlib.Path,sys.argv[1:])
records={}
for source in sorted(unsigned.glob('*.nupkg')):
    target=signed/source.name
    with zipfile.ZipFile(source) as old,zipfile.ZipFile(target) as new:
        def content(z):return {name:hashlib.sha256(z.read(name)).hexdigest() for name in z.namelist() if not name.endswith('/') and name!='.signature.p7s'}
        assert '.signature.p7s' in new.namelist() and '.signature.p7s' not in old.namelist()
        assert content(old)==content(new)
        records[source.name]={'entries':len(content(old)), 'signatureSha256':hashlib.sha256(new.read('.signature.p7s')).hexdigest()}
    if source.name.startswith('PVAD.Licensing.'):
        with zipfile.ZipFile(target) as original,zipfile.ZipFile(control,'w') as altered:
            for item in original.infolist():
                data=original.read(item.filename)
                if item.filename=='docs/README.md': data+=b'\\ntampered control'
                altered.writestr(item,data)
print(json.dumps(records))
`, feed, signed, join(client, 'tampered.nupkg')]);
  const contents = JSON.parse(signedContents.trim());
  const packages = {};
  for (const [id, entry] of Object.entries(inventory)) {
    const filename = id + '.' + packageVersion + '.nupkg';
    assert.equal(sha(join(feed, filename)), entry.archiveSha256, 'Unsigned candidate changed.');
    packages[id] = { unsignedSha256: entry.archiveSha256, signedSha256: sha(join(signed, filename)), ...contents[filename] };
    assert.notEqual(packages[id].signedSha256, packages[id].unsignedSha256);
  }

  const installOutput = run('docker', [...containerArgs(false), `${trustRoot}
    test ! -e /signing-key/signer.pfx
    if dotnet nuget verify /signed/PVAD.Licensing.*.nupkg --all --certificate-fingerprint "$1" --configfile NuGet.Config --force-english-output > wrong-signer.log 2>&1; then exit 1; fi
    grep -Eq 'NU3034|NU3035' wrong-signer.log
    if dotnet nuget verify tampered.nupkg --all --certificate-fingerprint "$2" --configfile NuGet.Config --force-english-output > tampered.log 2>&1; then exit 1; fi
    grep -Eq 'NU3008|NU3005|NU3012' tampered.log
    if dotnet restore Client.csproj --configfile Unsigned.NuGet.Config --packages /tmp/unsigned-cache -p:NuGetAudit=false --force --no-http-cache > unsigned.log 2>&1; then exit 1; fi
    grep -q NU3004 unsigned.log
    dotnet restore Client.csproj --configfile NuGet.Config --packages /client/cache --use-lock-file -p:NuGetAudit=false --force --no-http-cache
    dotnet restore Client.csproj --configfile NuGet.Config --packages /client/cache --locked-mode -p:NuGetAudit=false
    dotnet build Client.csproj --no-restore -c Release
    dotnet bin/Release/net10.0/Client.dll /input/sdk-create-edit.json /client/result
  `, 'sdk-install', '0'.repeat(64), fingerprint]);
  const restored = json(join(client, 'obj/project.assets.json'));
  const own = Object.keys(restored.libraries).filter(name => name.startsWith('PVAD.'));
  assert.deepEqual(own.map(name => name.split('/')[0]).sort(), Object.keys(inventory).sort());
  for (const name of own) {
    const [id, version] = name.split('/');
    assert.equal(version, packageVersion);
    const cacheName = id.toLowerCase();
    const archive = join(client, 'cache', cacheName, version, `${cacheName}.${version}.nupkg`);
    assert.equal(sha(archive), packages[id].signedSha256);
  }
  const dependencies = Object.keys(restored.libraries).filter(name => !name.toLowerCase().startsWith('pvad.')).sort();
  assert.deepEqual(dependencies, consumers.bundle.thirdPartyPackages);
  const thirdPartyArchiveHashes = {};
  for (const name of dependencies) {
    const [id, version] = name.toLowerCase().split('/');
    const archiveName = id + '.' + version + '.nupkg';
    const received = sha(join(client, 'cache', id, version, archiveName));
    assert.equal(received, sha(join(thirdParty, archiveName)), 'Dependency archive changed during signed restore.');
    thirdPartyArchiveHashes[name] = received;
  }
  const signedSbomDirectory = join(sbomDirectory, 'signed-rehearsal');
  mkdirSync(signedSbomDirectory);
  const signedSboms = {};
  for (const [customer, evidence] of Object.entries(sboms)) {
    const document = json(join(sbomDirectory, evidence.file));
    document.name += '-signed-rehearsal';
    document.documentNamespace += '/signed-rehearsal';
    document.comment += ' Author-signed with a temporary synthetic certificate; no timestamp or production approval.';
    for (const pkg of document.packages) {
      if (packages[pkg.name]) pkg.checksums = [{ algorithm: 'SHA256', checksumValue: packages[pkg.name].signedSha256 }];
    }
    validateSdkSbom(document, document.packages.length);
    const path = join(signedSbomDirectory, evidence.file);
    writeFileSync(path, JSON.stringify(document, null, 2) + '\n');
    signedSboms[customer] = { file: 'signed-rehearsal/' + evidence.file, sha256: sha(path) };
  }
  const output = join(client, 'bin/Release/net10.0');
  const assemblyHashes = Object.fromEntries(readdirSync(output).filter(file => /^PVAD\..+\.dll$/i.test(file))
    .map(file => [file, sha(join(output, file))]));
  assert.deepEqual(assemblyHashes, consumers.bundle.assemblyHashes);
  const outputs = {};
  for (const name of ['offer.pdf', 'offer.docx', 'offer.xlsx']) {
    const path = join(client, 'result', name);
    const bytes = readFileSync(path);
    assert.ok(name.endsWith('.pdf') ? bytes.subarray(0, 5).toString() === '%PDF-' : bytes.subarray(0, 2).toString() === 'PK');
    outputs[name] = { bytes: bytes.length, sha256: sha(path) };
  }
  return { syntheticOnly: true, image, authorFingerprint: fingerprint, timestamped: false,
    productionTrustProvisioned: false, publicationPerformed: false, packages, outputs, assemblyHashes, thirdPartyArchiveHashes, signedSboms,
    strictSignatureRestore: true, wrongSignerRejected: true, tamperedPackageRejected: true, unsignedPackageRejected: true,
    lockSha256: sha(join(client, 'packages.lock.json')),
    warnings: [...new Set((signOutput + installOutput).match(/NU\d{4}/g) ?? [])].sort() };
}
