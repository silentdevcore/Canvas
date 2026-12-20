import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from './joint-package-rehearsal.mjs';
import { preparePackageDocuments, validatePublicDocumentation, safeNoticePath } from './package-documents.mjs';
import { createNativePackageInspector } from './native-package-assets.mjs';
import { inspectSdkNativeArchitecture } from './sdk-native-architecture.mjs';
import { createSdkSbom } from './sdk-sbom.mjs';
import { rehearseSdkSigning } from './sdk-signing-rehearsal.mjs';
import { loadRuntimeAssets } from './runtime-assets.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const result = stdout => JSON.parse(stdout.trim().split(/\r?\n/).at(-1));
const xml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export const sdkPackages = Object.freeze({
  'PVAD.Licensing': { id: 'PVAD.Licensing', dependencies: [] },
  'PVAD.Core': { id: 'PVAD.Core', dependencies: [] },
  'PVAD.Pdf': { id: 'PVAD.Pdf.Engine', dependencies: ['PVAD.Licensing'] },
  'PVAD.Infrastructure.Pdf': { id: 'PVAD.Infrastructure.Pdf', dependencies: ['PVAD.Core', 'PVAD.Pdf.Engine'] },
  'PVAD.Infrastructure.Word': { id: 'PVAD.Infrastructure.Word', dependencies: ['PVAD.Core', 'PVAD.Licensing'] },
  'PVAD.Infrastructure.Spreadsheet': { id: 'PVAD.Spreadsheet.Engine', dependencies: ['PVAD.Core', 'PVAD.Licensing'] },
  'PVAD.Generator.Pdf': { id: 'PVAD.Pdf', dependencies: ['PVAD.Infrastructure.Pdf'] },
  'PVAD.Generator.Word': { id: 'PVAD.Word', dependencies: ['PVAD.Infrastructure.Word'] },
  'PVAD.Generator.Spreadsheet': { id: 'PVAD.Spreadsheet', dependencies: ['PVAD.Spreadsheet.Engine'] },
  'PVAD.Generator': { id: 'PVAD.Generator', dependencies: ['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet'] },
});
const packagesById = Object.fromEntries(Object.entries(sdkPackages).map(([assembly, value]) => [value.id, { assembly, ...value }]));
export const sdkCustomerPackages = ['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet', 'PVAD.Generator'];

export function sdkPackageClosure(ids) {
  const visited = new Set();
  function visit(id) {
    assert.ok(packagesById[id], 'Unknown SDK package: ' + id);
    if (visited.has(id)) return;
    visited.add(id);
    for (const dependency of packagesById[id].dependencies) visit(dependency);
  }
  ids.forEach(visit);
  return [...visited].sort();
}

export function validateSdkConsumerAssets(assets, ids, version) {
  assert.ok(Object.values(assets.libraries).every(library => library.type === 'package'), 'SDK consumers must restore packages only.');
  const firstParty = Object.keys(assets.libraries).filter(key => key.toLowerCase().startsWith('pvad.'));
  assert.deepEqual(firstParty.map(key => key.split('/')[0]).sort(), sdkPackageClosure(ids));
  for (const key of firstParty) assert.equal(key.split('/')[1], version, 'SDK package version drift: ' + key);
  assert.ok(!Object.keys(assets.libraries).some(key => /^NPOI[./]/i.test(key)), 'NPOI entered the creation SDK closure.');
  return firstParty.length;
}

function sdkExtraFileHashes(assembly, assets) {
  if (assembly === 'PVAD.Licensing')
    return { 'README.md': sha(join(root, 'src/Licensing/PVAD.Licensing/README.md')) };
  const repoNotices = join(root, 'assets/licenses');
  let notices = {};
  if (assembly === 'PVAD.Core') {
    notices = Object.fromEntries(['NodaTime-LICENSE.txt', 'NodaTime-NOTICE.txt']
      .map(file => [file, sha(safeNoticePath(repoNotices, file))]));
  } else if (assembly === 'PVAD.Pdf') {
    const unicode = Object.entries(assets.libraries).find(([key]) => key.startsWith('Unicode.Bidi/'))?.[1];
    assert.ok(unicode);
    const directory = Object.keys(assets.packageFolders).map(folder => join(folder, unicode.path))
      .find(existsSync);
    assert.ok(directory);
    notices = {
      'Unicode.Bidi-LICENSE.txt': sha(safeNoticePath(repoNotices, 'Unicode.Bidi-LICENSE.txt')),
      'THIRD-PARTY-NOTICES.md': sha(safeNoticePath(directory, 'THIRD-PARTY-NOTICES.md')),
      'UNICODE-LICENSE.txt': sha(safeNoticePath(directory, 'UNICODE-LICENSE.txt')),
    };
  }
  return Object.fromEntries(Object.entries(notices).flatMap(([file, hash]) =>
    [[`content/${file}`, hash], [`contentFiles/any/net10.0/${file}`, hash]]));
}

export function validateSdkPackageContents(inspected, manifest, assemblyHash, manifestHash, extraFiles) {
  const dll = `lib/net10.0/${manifest.xml.assembly}.dll`;
  const expected = { ...manifest.files, ...extraFiles, [dll]: assemblyHash, 'docs/documentation-manifest.json': manifestHash };
  const metadata = Object.keys(inspected.files).filter(file => /^package\/services\/metadata\/core-properties\/[^/]+\.psmdcp$/.test(file));
  assert.equal(metadata.length, 1, 'SDK package core metadata missing or duplicated.');
  const standardFiles = ['_rels/.rels', '[Content_Types].xml', inspected.id + '.nuspec', ...metadata];
  assert.deepEqual(Object.keys(inspected.files).sort(), [...Object.keys(expected), ...standardFiles].sort(),
    'Unexpected SDK package content: ' + inspected.id);
  for (const [file, checksum] of Object.entries(expected))
    assert.equal(inspected.files[file], checksum, 'SDK package file hash mismatch: ' + file);
}

function copyThirdPartyFeed(assets, destination) {
  mkdirSync(destination);
  for (const [key, library] of Object.entries(assets.libraries).filter(([, value]) => value.type === 'package')) {
    const [id, version] = key.toLowerCase().split('/');
    assert.ok(!id.startsWith('pvad.') && !/^npoi(?:[.]|$)/.test(id));
    const file = `${id}.${version}.nupkg`;
    const source = Object.keys(assets.packageFolders).map(path => join(path, library.path, file)).find(existsSync);
    assert.ok(source, 'Offline third-party dependency unavailable: ' + key);
    copyFileSync(source, join(destination, file));
  }
}

export function rehearseSdkPackages({ sdkProjects, baseVersion, packageVersion, build, original, protectedDirectory,
  runtime, work, secret, common, protectionOptions, licenses, securityBaseline }) {
  assert.deepEqual(Object.keys(sdkProjects).sort(), Object.keys(sdkPackages).sort());
  const feed = join(work, 'sdk-feed'); mkdirSync(feed);
  const documents = join(work, 'sdk-documents'); mkdirSync(documents);
  const documentationBuild = join(work, 'sdk-documentation-build');
  run('dotnet', ['build', join(here, 'PackageDocumentationProbe/PackageDocumentationProbe.csproj'), '-c', 'Release',
    '--artifacts-path', documentationBuild, ...common]);
  const probe = join(documentationBuild, 'bin/PackageDocumentationProbe/release/PackageDocumentationProbe.dll');
  const nativeSelfTest = result(run('dotnet', [probe, '--native-package-self-test']));
  assert.equal(nativeSelfTest.checks.length, 22);
  const nativeAssetInspector = createNativePackageInspector(({ archive, packageDirectory, files }) =>
    result(run('dotnet', [probe, '--native-package', archive, packageDirectory, JSON.stringify(files)])), inspectSdkNativeArchitecture);
  const inventory = {};
  const sourceDependencies = {};
  const noticeEvidence = {};
  for (const [assembly, project] of Object.entries(sdkProjects)) {
    const { id, dependencies } = sdkPackages[assembly];
    const assets = json(join(build, `obj/${assembly}/project.assets.json`));
    assert.equal(assets.project.restore.projectName, id, 'SDK project/PackageId mismatch: ' + assembly);
    sourceDependencies[id] = Object.entries(assets.libraries).filter(([, library]) => library.type === 'package')
      .map(([key]) => key).sort();
    const resolved = Object.keys(assets.libraries).filter(key => key.toLowerCase().startsWith('pvad.')).map(key => key.split('/')[0]).sort();
    assert.deepEqual(resolved, sdkPackageClosure([id]).filter(name => name !== id));
    const originalXml = join(build, `bin/${assembly}/release/${assembly}.xml`);
    const publicXml = join(work, assembly + '.public.xml');
    const protectedXml = join(work, assembly + '.protected.xml');
    const before = result(run('dotnet', [probe, join(original, assembly + '.dll'), originalXml, publicXml]));
    const after = result(run('dotnet', [probe, join(runtime, assembly + '.dll'), publicXml, protectedXml]));
    validatePublicDocumentation(assembly, before);
    validatePublicDocumentation(assembly, after);
    assert.equal(before.xmlSha256, after.xmlSha256, 'Protected XML API documentation changed.');
    assert.equal(after.removedMembers, 0);
    const manifest = preparePackageDocuments({ name: assembly, version: baseVersion, assets, nativeAssetInspector,
      destination: join(documents, assembly), documentation: { ...before, file: protectedXml, assemblySha256: after.assemblySha256 },
      sdkCandidate: { id, version: packageVersion } });
    const notices = json(join(documents, assembly, 'third-party/inventory.json')).packages;
    assert.equal(manifest.missingLicenseTexts.length, 0, 'Original SDK dependency license text is missing: ' + id);
    for (const notice of notices) {
      const key = notice.id + '/' + notice.version;
      if (noticeEvidence[key]) assert.deepEqual(noticeEvidence[key], notice, 'Package notice evidence differs across SDK closures.');
      else noticeEvidence[key] = notice;
    }
    run('dotnet', ['pack', project, '-c', 'Release', '--no-build', '--no-restore', '--artifacts-path', build, '-o', feed,
      ...common, ...protectionOptions, '-p:PvadSdkDistribution=true', '-p:PvadSdkPackageRehearsal=true',
      `-p:PackageVersion=${packageVersion}`, `-p:PvadLicenseTrustStorePath=${licenses.trustPath}`,
      `-p:PvadProtectedAssemblyPath=${join(protectedDirectory, assembly + '.dll')}`, `-p:PvadPackageDocumentationDirectory=${documents}`]);
    const archive = join(feed, `${id}.${packageVersion}.nupkg`);
    const inspected = result(run('dotnet', [probe, '--sdk-package', archive]));
    assert.equal(inspected.id, id);
    assert.equal(inspected.version, packageVersion);
    assert.match(inspected.description, /synthetic-trust rehearsal/);
    const declared = inspected.dependencies.filter(dependency => dependency.id.toLowerCase().startsWith('pvad.'));
    assert.deepEqual(declared.map(dependency => dependency.id).sort(), [...dependencies].sort(), 'SDK direct dependency mismatch: ' + id);
    for (const dependency of declared)
      assert.equal(dependency.version, '[' + packageVersion + ']', 'SDK dependency must be pinned exactly.');
    assert.ok(inspected.dependencies.every(dependency => !/^NPOI(?:[.]|$)/i.test(dependency.id)));
    const dll = `lib/net10.0/${assembly}.dll`;
    const manifestHash = sha(join(documents, assembly, 'documentation-manifest.json'));
    const extraFiles = sdkExtraFileHashes(assembly, assets);
    validateSdkPackageContents(inspected, manifest, sha(join(protectedDirectory, assembly + '.dll')), manifestHash, extraFiles);
    inventory[id] = { assembly, version: packageVersion, archiveSha256: sha(archive), assemblySha256: inspected.files[dll],
      dependencies: inspected.dependencies, apiXmlSha256: manifest.xml.xmlSha256, documentManifestSha256: manifestHash,
      fileCount: Object.keys(inspected.files).length, extraFileHashes: extraFiles, thirdPartyPackages: manifest.thirdPartyPackages,
      missingLicenseTexts: manifest.missingLicenseTexts, nativePackages: manifest.nativePackages,
      legalApprovalGranted: false, publicationReady: false };
  }
  assert.deepEqual(readdirSync(feed).sort(), Object.keys(packagesById).map(id => id + '.' + packageVersion + '.nupkg').sort());

  const thirdParty = join(work, 'sdk-third-party-feed');
  const securityAssets = json(join(build, 'obj/SdkSecurityProbe/project.assets.json'));
  copyThirdPartyFeed(securityAssets, thirdParty);
  const thirdPartyFeedHashes = Object.fromEntries(readdirSync(thirdParty).sort().map(file => [file, sha(join(thirdParty, file))]));
  const config = join(work, 'SDK.NuGet.Config');
  writeFileSync(config, `<?xml version="1.0"?><configuration>
    <packageSources><clear/><add key="sdk" value="${xml(feed)}"/><add key="third-party" value="${xml(thirdParty)}"/></packageSources>
    <auditSources><clear/></auditSources>
    <packageSourceMapping><clear/><packageSource key="sdk"><package pattern="PVAD.*"/></packageSource><packageSource key="third-party"><package pattern="*"/></packageSource></packageSourceMapping>
    </configuration>`);
  const consumers = {};
  const sbomDirectory = join(work, 'sbom'); mkdirSync(sbomDirectory);
  const sboms = {};
  const fontEvidence = loadRuntimeAssets();
  const fontGroups = fontEvidence.registry.groups.filter(group => group.profile === 'fonts');
  const callerFonts = join(secret, 'caller-fonts'); mkdirSync(callerFonts);
  for (const group of fontGroups) for (const asset of group.assets) {
    const source = join(root, asset.file);
    assert.equal(sha(source), asset.sha256);
    copyFileSync(source, join(callerFonts, asset.file.split('/').at(-1)));
  }
  const nativeSourceEvidence = json(join(root, 'product-metadata/sdk-native-source-evidence.v1.json'));
  assert.equal(nativeSourceEvidence.legalApprovalGranted, false);
  for (const family of nativeSourceEvidence.families) {
    const packages = Object.values(noticeEvidence).filter(record =>
      record.id === family.packageFamily || record.id.startsWith(family.packageFamily + '.'));
    assert.ok(packages.length);
    for (const record of packages) {
      assert.equal(record.version, family.version);
      assert.equal(record.repository.commit, family.sourceCommit);
      assert.equal(record.repository.url, family.declaredRepositoryUrl);
    }
  }
  const iccProfiles = new Set();
  const created = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const scenarios = [
    ['pdf', ['PVAD.Pdf'], ['pdf']], ['word', ['PVAD.Word'], ['word']], ['spreadsheet', ['PVAD.Spreadsheet'], ['spreadsheet']],
    ['bundle', ['PVAD.Generator'], ['pdf', 'word', 'spreadsheet']],
    ['bundle-hosted', ['PVAD.Generator'], ['pdf', 'word', 'spreadsheet']],
    ['individuals-together', ['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet'], ['pdf', 'word', 'spreadsheet']],
    ['bundle-and-pdf', ['PVAD.Generator', 'PVAD.Pdf'], ['pdf', 'word', 'spreadsheet']],
    ['bundle-security', ['PVAD.Generator'], []],
  ];
  for (const [name, ids, productNames] of scenarios) {
    const consumer = join(secret, 'consumer-' + name); mkdirSync(consumer);
    const project = join(consumer, 'Consumer.csproj');
    const packages = join(secret, 'cache-' + name);
    const security = name === 'bundle-security';
    const hostedConsumer = name === 'bundle-hosted';
    const references = ids.map(id => `<PackageReference Include="${id}" Version="[${packageVersion}]" />`).join('\n');
    writeFileSync(project, `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>
      <OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable>
      <DefineConstants>${[...productNames.map(product => 'SDK_' + product.toUpperCase()), ...(hostedConsumer ? ['SDK_HOSTED'] : [])].join(';')}</DefineConstants>
      </PropertyGroup><ItemGroup>${references}
      ${hostedConsumer ? '<FrameworkReference Include="Microsoft.AspNetCore.App" />' : ''}
      ${security ? '<PackageReference Include="Microsoft.CodeAnalysis.CSharp" Version="5.9.0" />' : ''}
      </ItemGroup></Project>`);
    copyFileSync(join(here, security ? 'SdkSecurityProbe/Program.cs' : 'sdk-package-consumer/Program.cs'), join(consumer, 'Program.cs'));
    if (!security) copyFileSync(join(here, 'sdk-package-consumer/SdkLoadProbe.cs'), join(consumer, 'SdkLoadProbe.cs'));
    if (hostedConsumer) copyFileSync(join(here, 'sdk-package-consumer/SdkHostedProbe.cs'), join(consumer, 'SdkHostedProbe.cs'));
    const restore = ['restore', project, '--configfile', config, '--packages', packages, '--disable-parallel', '--use-lock-file', '-p:NuGetAudit=false'];
    run('dotnet', restore);
    const lock = join(consumer, 'packages.lock.json');
    const lockSha256 = sha(lock);
    run('dotnet', [...restore, '--locked-mode']);
    assert.equal(sha(lock), lockSha256);
    const assets = json(join(consumer, 'obj/project.assets.json'));
    const firstPartyCount = validateSdkConsumerAssets(assets, ids, packageVersion);
    const thirdPartyPackages = Object.keys(assets.libraries).filter(key => !key.toLowerCase().startsWith('pvad.')).sort();
    const expectedThirdParty = security
      ? Object.entries(securityAssets.libraries).filter(([, library]) => library.type === 'package').map(([key]) => key).sort()
      : [...new Set(ids.flatMap(id => sourceDependencies[id]))].sort();
    // ASP.NET Core supplies this assembly through its shared framework.
    const expectedConsumerThirdParty = hostedConsumer
      ? expectedThirdParty.filter(key => key !== 'System.Security.Cryptography.Xml/10.0.16') : expectedThirdParty;
    assert.deepEqual(thirdPartyPackages, expectedConsumerThirdParty, 'SDK consumer third-party dependency version drift: ' + name);
    if (!security) assert.ok(!thirdPartyPackages.some(key => key.startsWith('Microsoft.CodeAnalysis.')), 'Test-only Roslyn entered a customer package.');
    if (productNames.includes('pdf') || security)
      assert.ok(thirdPartyPackages.includes('SkiaSharp.NativeAssets.Linux.NoDependencies/3.119.2'), 'PDF package omitted the Linux Skia runtime.');
    run('dotnet', ['build', project, '-c', 'Release', '--no-restore', ...common, `-p:RestorePackagesPath=${packages}`]);
    const directory = join(consumer, 'bin/Release/net10.0');
    const validationDirectory = join(work, 'validation-fixtures');
    const validatePdf = name === 'bundle' && process.env.PVAD_SDK_VALIDATE_PDF === '1';
    if (validatePdf) mkdirSync(validationDirectory);
    const output = result(run('dotnet', [join(directory, 'Consumer.dll'), secret], {
      env: { ...process.env, PVAD_SDK_VALIDATION_OUTPUT: validatePdf ? validationDirectory : '' },
    }));
    const hashes = Object.fromEntries(readdirSync(directory).filter(file => /^PVAD\..+\.dll$/i.test(file)).map(file => [file, sha(join(directory, file))]));
    const expectedHashes = Object.fromEntries(sdkPackageClosure(ids).map(id => [packagesById[id].assembly + '.dll', inventory[id].assemblySha256]));
    assert.deepEqual(hashes, expectedHashes, 'Independent consumer did not execute exact protected assemblies: ' + name);
    if (security) assert.deepEqual(output, securityBaseline, 'Packaged SDK security behavior changed.');
    else {
      assert.deepEqual(output.products, productNames);
      assert.deepEqual(output.hashes, expectedHashes);
    }
    if (productNames.includes('pdf')) {
      assert.match(output.iccProfileSha256, /^[a-f0-9]{64}$/);
      iccProfiles.add(output.iccProfileSha256);
    }
    let publishedConsumer;
    if (name === 'bundle') {
      const publishDirectory = join(work, 'published-bundle');
      run('dotnet', ['publish', project, '-c', 'Release', '--no-restore', '--self-contained', 'false',
        '-o', publishDirectory, ...common, `-p:RestorePackagesPath=${packages}`]);
      const publishedOutput = result(run('dotnet', [join(publishDirectory, 'Consumer.dll'), secret], { cwd: publishDirectory,
        env: { ...process.env, PVAD_SDK_VALIDATION_OUTPUT: '' } }));
      assert.deepEqual(publishedOutput, output, 'Published consumer changed SDK behavior or assembly identity.');
      publishedConsumer = { frameworkDependent: true, checks: publishedOutput.checks.length,
        assemblyHashes: publishedOutput.hashes };
      const loadEvidence = result(run('dotnet', [join(publishDirectory, 'Consumer.dll'), secret, '--load'], { cwd: publishDirectory }));
      assert.equal(loadEvidence.workloads.length, 9);
      assert.equal(loadEvidence.parallelDocuments, 36);
      assert.ok(loadEvidence.sampledWorkingSetBytes > 0 && loadEvidence.managedHeapBytes > 0);
      publishedConsumer.load = loadEvidence;

      const containerImage = process.env.PVAD_SDK_TEST_CONTAINER_IMAGE;
      if (containerImage) {
        assert.match(containerImage, /^sha256:[a-f0-9]{64}$/, 'Use an immutable local test image ID.');
        const fixtures = join(work, 'container-fixtures');
        mkdirSync(fixtures);
        for (const product of ['pdf', 'word', 'spreadsheet', 'importer', 'sdk-create-edit'])
          copyFileSync(join(secret, product + '.json'), join(fixtures, product + '.json'));
        cpSync(callerFonts, join(fixtures, 'caller-fonts'), { recursive: true });
        const imagePlatform = run('docker', ['image', 'inspect', '--format', '{{.Os}}/{{.Architecture}}', containerImage]).trim();
        assert.match(imagePlatform, /^linux\/(amd64|arm64)$/);
        const dockerArgs = ['run', '--rm', '--pull', 'never', '--network', 'none',
          '--read-only', '--tmpfs', '/tmp:rw,nosuid,nodev', '--mount', `type=bind,src=${publishDirectory},dst=/app,readonly`,
          '--mount', `type=bind,src=${fixtures},dst=/fixtures,readonly`, '--workdir', '/app',
          '--entrypoint', 'dotnet', containerImage, 'Consumer.dll', '/fixtures'];
        const containerOutput = result(run('docker', dockerArgs));
        assert.deepEqual(containerOutput, output, 'Linux container changed SDK behavior or assembly identity.');
        publishedConsumer.container = { imageId: containerImage, platform: imagePlatform,
          checks: containerOutput.checks.length, networkDisabled: true };
        const containerLoad = result(run('docker', [...dockerArgs, '--load']));
        assert.equal(containerLoad.workloads.length, 9);
        assert.equal(containerLoad.parallelDocuments, 36);
        assert.ok(containerLoad.sampledWorkingSetBytes > 0 && containerLoad.managedHeapBytes > 0);
        publishedConsumer.container.load = containerLoad;
        const net11Image = process.env.PVAD_SDK_TEST_NET11_IMAGE;
        if (net11Image) {
          assert.match(net11Image, /^mcr\.microsoft\.com\/dotnet\/aspnet@sha256:[a-f0-9]{64}$/);
          const net11Args = [...dockerArgs.slice(0, -3), '--platform', 'linux/arm64',
            '--env', 'DOTNET_ROLL_FORWARD=Major', net11Image, 'Consumer.dll', '/fixtures'];
          const net11Output = result(run('docker', net11Args));
          assert.deepEqual(net11Output, output);
          const net11Load = result(run('docker', [...net11Args, '--load']));
          assert.match(net11Load.runtime, /^11\./);
          assert.equal(net11Load.parallelDocuments, 36);
          publishedConsumer.net11 = { image: net11Image, platform: 'linux/arm64',
            targetFramework: 'net10.0', rollForward: 'Major', checks: net11Output.checks.length, load: net11Load };
        }

      }
    }
    let hostedEvidence;
    if (hostedConsumer) {
      const publishDirectory = join(work, 'published-hosted');
      run('dotnet', ['publish', project, '-c', 'Release', '--no-restore', '--self-contained', 'false',
        '-o', publishDirectory, ...common, `-p:RestorePackagesPath=${packages}`]);
      const hosted = result(run('dotnet', [join(publishDirectory, 'Consumer.dll'), secret, '--hosted'], { cwd: publishDirectory, timeout: 90_000 }));
      assert.ok(hosted.httpPdfBytes > 0 && hosted.workerSpreadsheetBytes > 0);
      hostedEvidence = { ...hosted, sharedFramework: 'Microsoft.AspNetCore.App',
        frameworkProvidedPackage: 'System.Security.Cryptography.Xml/10.0.16' };
      const containerImage = process.env.PVAD_SDK_TEST_CONTAINER_IMAGE;
      if (containerImage) {
        const containerHosted = result(run('docker', ['run', '--rm', '--pull', 'never', '--network', 'none',
          '--read-only', '--tmpfs', '/tmp:rw,nosuid,nodev', '--mount', `type=bind,src=${publishDirectory},dst=/app,readonly`,
          '--mount', `type=bind,src=${join(work, 'container-fixtures')},dst=/fixtures,readonly`,
          '--workdir', '/app', '--entrypoint', 'dotnet', containerImage, 'Consumer.dll', '/fixtures', '--hosted']));
        assert.ok(containerHosted.httpPdfBytes > 0 && containerHosted.workerSpreadsheetBytes > 0);
        hostedEvidence.container = containerHosted;
        const net11Image = process.env.PVAD_SDK_TEST_NET11_IMAGE;
        if (net11Image) {
          assert.match(net11Image, /^mcr\.microsoft\.com\/dotnet\/aspnet@sha256:[a-f0-9]{64}$/);
          const net11Hosted = result(run('docker', ['run', '--rm', '--pull', 'never', '--network', 'none',
            '--platform', 'linux/arm64', '--env', 'DOTNET_ROLL_FORWARD=Major',
            '--read-only', '--tmpfs', '/tmp:rw,nosuid,nodev', '--mount', `type=bind,src=${publishDirectory},dst=/app,readonly`,
            '--mount', `type=bind,src=${join(work, 'container-fixtures')},dst=/fixtures,readonly`,
            '--workdir', '/app', '--entrypoint', 'dotnet', net11Image, 'Consumer.dll', '/fixtures', '--hosted']));
          assert.ok(net11Hosted.httpPdfBytes > 0 && net11Hosted.workerSpreadsheetBytes > 0);
          hostedEvidence.net11 = net11Hosted;
        }
      }
    }
    let pdfValidation;
    if (validatePdf) {
      const validatorImage = 'pvad-verapdf:1.31.166';
      const imageId = run('docker', ['image', 'inspect', '--format', '{{.Id}}', validatorImage]).trim();
      const verdicts = {};
      for (const [file, profile] of [['sdk-pdfa2b.pdf', '2b'], ['sdk-pdfua1.pdf', 'ua1'],
        ...['FacturX', 'Zugferd', 'XRechnung'].map(standard => ['sdk-invoice-' + standard + '.pdf', '3b'])]) {
        const xmlReport = run('docker', ['run', '--rm', '--pull', 'never', '--platform', 'linux/amd64',
          '--network', 'none', '--mount', `type=bind,src=${validationDirectory},dst=/input,readonly`,
          imageId, '--format', 'xml', '--flavour', profile, '/input/' + file]);
        writeFileSync(join(work, 'sbom', file.replace(/\.pdf$/, '') + '-' + profile + '-validation.xml'), xmlReport);
        const compliant = xmlReport.includes('isCompliant="true"') && !xmlReport.includes('isCompliant="false"');
        verdicts[file] = { profile, compliant, pdfSha256: sha(join(validationDirectory, file)),
          reportSha256: createHash('sha256').update(xmlReport).digest('hex') };
        console.log(`SDK external PDF validation ${profile}: ${compliant ? 'PASS' : 'FAIL'}`);
      }
      pdfValidation = { imageId, validator: 'veraPDF 1.31.166', verdicts };
    }
    let exampleEvidence;
    if (ids.length === 1 && !security && !hostedConsumer) {
      const example = { pdf: 'Pdf', word: 'Word', spreadsheet: 'Spreadsheet', bundle: 'Bundle' }[name];
      const exampleDirectory = join(secret, 'example-' + name);
      mkdirSync(exampleDirectory);
      const exampleProject = join(exampleDirectory, 'Example.csproj');
      const exampleSource = join(root, 'docs/examples/creation-sdk', example + 'Example.cs');
      copyFileSync(exampleSource, join(exampleDirectory, 'Program.cs'));
      writeFileSync(exampleProject, `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>
        <OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings>
        <Nullable>enable</Nullable></PropertyGroup><ItemGroup>${references}</ItemGroup></Project>`);
      run('dotnet', ['restore', exampleProject, '--configfile', config, '--packages', packages,
        '--disable-parallel', '-p:NuGetAudit=false']);
      validateSdkConsumerAssets(json(join(exampleDirectory, 'obj/project.assets.json')), ids, packageVersion);
      run('dotnet', ['build', exampleProject, '-c', 'Release', '--no-restore', ...common, `-p:RestorePackagesPath=${packages}`]);
      const exampleOutputs = name === 'bundle' ? ['offer.pdf', 'offer.docx', 'offer.xlsx']
        : [name === 'pdf' ? 'offer.pdf' : name === 'word' ? 'offer.docx' : 'offer.xlsx'];
      const outputFolder = join(exampleDirectory, 'result');
      mkdirSync(outputFolder);
      const licenseName = name === 'bundle' ? 'sdk-create-edit' : name;
      run('dotnet', [join(exampleDirectory, 'bin/Release/net10.0/Example.dll'), join(secret, licenseName + '.json'),
        name === 'bundle' ? outputFolder : join(outputFolder, exampleOutputs[0])]);
      const files = {};
      for (const filename of exampleOutputs) {
        const path = join(outputFolder, filename);
        const bytes = readFileSync(path);
        assert.ok(bytes.length > 0 && (filename.endsWith('.pdf') ? bytes.subarray(0, 5).toString() === '%PDF-'
          : bytes.subarray(0, 2).toString() === 'PK'), 'Example did not write the expected format: ' + filename);
        files[filename] = { bytes: bytes.length, sha256: sha(path) };
      }
      exampleEvidence = { source: 'docs/examples/creation-sdk/' + example + 'Example.cs', sourceSha256: sha(exampleSource),
        package: ids[0], files };
    }
    if (ids.length === 1 && !security && !hostedConsumer) {
      const customer = ids[0];
      const sbom = createSdkSbom({ customer, version: packageVersion, assets, firstParty: inventory,
        thirdParty: noticeEvidence, feedHashes: thirdPartyFeedHashes, created });
      const file = customer + '.spdx.json';
      writeFileSync(join(sbomDirectory, file), JSON.stringify(sbom, null, 2) + '\n');
      sboms[customer] = { file, sha256: sha(join(sbomDirectory, file)), packages: sbom.packages.length,
        nativeFiles: sbom.files.length, relationships: sbom.relationships.length };
    }
    consumers[name] = { directPackages: ids, firstPartyCount, lockSha256, checks: output.checks,
      assemblyHashes: hashes, thirdPartyPackages, projectReferences: false, offlineRestore: true, testOnlyRoslynDependency: security,
      ...(output.iccProfileSha256 ? { iccProfileSha256: output.iccProfileSha256 } : {}),
      ...(publishedConsumer ? { publishedConsumer } : {}),
      ...(hostedEvidence ? { hostedEvidence } : {}),
      ...(exampleEvidence ? { exampleEvidence } : {}),
      ...(pdfValidation ? { pdfValidation } : {}) };
    console.log(`SDK consumer ${name}: ${firstPartyCount} packages, ${output.checks.length} checks passed.`);
  }
  const net11SdkImage = process.env.PVAD_SDK_TEST_NET11_SDK_IMAGE;
  let net11Compilation;
  if (net11SdkImage) {
    assert.match(net11SdkImage, /^mcr\.microsoft\.com\/dotnet\/sdk@sha256:[a-f0-9]{64}$/);
    const examples = { pdf: 'Pdf', word: 'Word', spreadsheet: 'Spreadsheet', bundle: 'Bundle' };
    const sdkVersion = run('docker', ['run', '--rm', '--pull', 'never', '--network', 'none',
      '--platform', 'linux/arm64', '--entrypoint', 'dotnet', net11SdkImage, '--version']).trim();
    assert.match(sdkVersion, /^11\./);
    net11Compilation = { sdkVersion, targetFramework: 'net11.0', image: net11SdkImage, examples: {} };
    const fixtures = join(work, 'net11-sdk-fixtures');
    mkdirSync(fixtures);
    for (const product of ['pdf', 'word', 'spreadsheet', 'sdk-create-edit'])
      copyFileSync(join(secret, product + '.json'), join(fixtures, product + '.json'));
    for (const [scenario, example] of Object.entries(examples)) {
      const customer = consumers[scenario].directPackages[0];
      const folder = join(work, 'net11-sdk-' + scenario);
      mkdirSync(folder);
      copyFileSync(join(root, 'docs/examples/creation-sdk', example + 'Example.cs'), join(folder, 'Program.cs'));
      writeFileSync(join(folder, 'Example.csproj'), `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>
        <OutputType>Exe</OutputType><TargetFramework>net11.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings>
        <Nullable>enable</Nullable></PropertyGroup><ItemGroup>
        <PackageReference Include="${customer}" Version="[${packageVersion}]" /></ItemGroup></Project>`);
      writeFileSync(join(folder, 'NuGet.Config'), `<configuration><packageSources><clear/>
        <add key="sdk" value="/sdk-feed"/><add key="third-party" value="/third-party-feed"/>
        </packageSources><auditSources><clear/></auditSources><packageSourceMapping><clear/>
        <packageSource key="sdk"><package pattern="PVAD.*"/></packageSource>
        <packageSource key="third-party"><package pattern="*"/></packageSource>
        </packageSourceMapping></configuration>`);
      const outputNames = Object.keys(consumers[scenario].exampleEvidence.files);
      const destination = scenario === 'bundle' ? '/project/result' : '/project/result/' + outputNames[0];
      const licenseName = scenario === 'bundle' ? 'sdk-create-edit' : scenario;
      run('docker', ['run', '--rm', '--pull', 'never', '--network', 'none', '--platform', 'linux/arm64',
        '--read-only', '--tmpfs', '/tmp:rw,nosuid,nodev', '--env', 'DOTNET_CLI_HOME=/tmp/dotnet',
        '--env', 'DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1', '--env', 'DOTNET_CLI_TELEMETRY_OPTOUT=1',
        '--mount', `type=bind,src=${folder},dst=/project`,
        '--mount', `type=bind,src=${feed},dst=/sdk-feed,readonly`,
        '--mount', `type=bind,src=${thirdParty},dst=/third-party-feed,readonly`,
        '--mount', `type=bind,src=${fixtures},dst=/fixtures,readonly`,
        '--workdir', '/project', '--entrypoint', '/bin/sh', net11SdkImage, '-ec',
        'dotnet restore --configfile NuGet.Config --packages /tmp/packages -p:NuGetAudit=false && dotnet build -c Release --no-restore && mkdir -p result && dotnet bin/Release/net11.0/Example.dll "$1" "$2"',
        'sdk-example', '/fixtures/' + licenseName + '.json', destination]);
      const assets = json(join(folder, 'obj/project.assets.json'));
      validateSdkConsumerAssets(assets, [customer], packageVersion);
      const resolved = Object.keys(assets.libraries).filter(key => !key.toLowerCase().startsWith('pvad.')).sort();
      assert.ok(resolved.every(key => consumers[scenario].thirdPartyPackages.includes(key)), 'net11.0 dependency version drift.');
      const output = join(folder, 'bin/Release/net11.0');
      const hashes = Object.fromEntries(readdirSync(output).filter(file => /^PVAD\..+\.dll$/i.test(file))
        .map(file => [file, sha(join(output, file))]));
      assert.deepEqual(hashes, consumers[scenario].assemblyHashes);
      const files = {};
      for (const name of outputNames) {
        const path = join(folder, 'result', name);
        const bytes = readFileSync(path);
        assert.ok(name.endsWith('.pdf') ? bytes.subarray(0, 5).toString() === '%PDF-' : bytes.subarray(0, 2).toString() === 'PK');
        files[name] = { bytes: bytes.length, sha256: sha(path) };
      }
      net11Compilation.examples[scenario] = { customer, files, thirdPartyPackages: resolved, assemblyHashes: hashes };
      console.log(`SDK net11.0 example ${scenario}: ${outputNames.length} outputs passed.`);
    }
  }
  assert.equal(iccProfiles.size, 1, 'Generated ICC profile changed between independent consumers.');
  assert.deepEqual(Object.keys(sboms).sort(), [...sdkCustomerPackages].sort());
  const licenseEvidence = { schemaVersion: 1, scope: 'actual-sdk-nuget-closure', packageVersion,
    legalApprovalGranted: false, publicationReady: false, packages: noticeEvidence };
  const runtimeEvidence = { schemaVersion: 1, scope: 'sdk-runtime-asset-technical-evidence', packageVersion,
    legalApprovalGranted: false, publicationReady: false, fontDistribution: 'caller-supplied',
    fontRegistrySha256: fontEvidence.registrySha256, localTestFontGroups: fontGroups,
    icc: { origin: 'generated-by-pvad', sha256: [...iccProfiles][0],
      sourceSha256: sha(join(root, 'src/Generation/PVAD.Pdf/Serialization/PdfSrgbIccProfile.cs')) },
    nativeSourceEvidence, nativePackages: Object.values(noticeEvidence).filter(record => record.nativeAssets.assets.length)
      .map(record => ({ id: record.id, version: record.version, declaredLicense: record.license, inspection: record.nativeAssets })),
    limitations: ['Native binary headers verify declared machine types, not loadability or component-level licensing.',
      'Source dependency manifests identify candidates, not proven linked binary components.',
      'Test fonts are supplied separately to the local consumer; none are distributed in the SDK packages.',
      'Generated ICC smoke output is not external PDF/A conformance approval.'] };
  for (const [file, evidence] of [['sdk-license-evidence.json', licenseEvidence], ['sdk-runtime-evidence.json', runtimeEvidence]])
    writeFileSync(join(sbomDirectory, file), JSON.stringify(evidence, null, 2) + '\n');
  const signingImage = process.env.PVAD_SDK_TEST_SIGNING_IMAGE;
  const signing = signingImage ? rehearseSdkSigning({ image: signingImage, work, secret, feed, thirdParty,
    packageVersion, inventory, consumers, root, sboms, sbomDirectory }) : null;
  return { packageVersion, packages: inventory, consumers, thirdPartyFeedHashes, sboms,
    ...(signing ? { signing } : {}),
    ...(net11Compilation ? { net11Compilation } : {}),
    licenseEvidenceSha256: sha(join(sbomDirectory, 'sdk-license-evidence.json')),
    runtimeEvidenceSha256: sha(join(sbomDirectory, 'sdk-runtime-evidence.json')),
    syntheticOnly: true, publicationPerformed: false };
}
