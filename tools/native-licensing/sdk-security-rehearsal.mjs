import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { protect, checkRepository } from './pvad-native-licensing.mjs';
import { projects, regularOutputs, run } from './joint-package-rehearsal.mjs';
import { createTestLicenses } from './with-test-license.mjs';
import { rehearseSdkPackages } from './sdk-package-rehearsal.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const here = join(root, 'tools/native-licensing');
const sdkProjects = Object.fromEntries(Object.entries(projects).filter(([name]) =>
  !['PVAD.Application', 'PVAD.Domain'].includes(name)));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const result = output => JSON.parse(output.trim().split(/\r?\n/).at(-1));

export function main(args) {
  const includePackages = args.length === 1 && args[0] === '--packages';
  assert.ok(args.length === 0 || includePackages, 'SDK rehearsal accepts only --packages; no trust or publication overrides.');
  const { version } = checkRepository();
  const trust = join(root, 'src/Licensing/PVAD.Licensing/TrustedKeys.json');
  const beforeTrust = sha(trust);
  const beforeBuild = regularOutputs(sdkProjects);
  const runId = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const packageVersion = `${version}-sdk-rehearsal.${runId.replace('-', '.r')}`;
  const output = join(root, includePackages ? 'artifacts/sdk-packages' : 'artifacts/sdk-security', runId);
  const work = join(output, 'private-work');
  mkdirSync(work, { recursive: true, mode: 0o700 });
  const secret = mkdtempSync(join(tmpdir(), 'pvad-sdk-security-'));
  let succeeded = false;
  try {
    const licenses = createTestLicenses(secret, Date.now(), false, false, false, true, false, true);
    const build = join(work, 'build');
    const protectedDirectory = join(work, 'protected');
    const protectionOptions = [`-p:CustomAfterMicrosoftCommonTargets=${join(here, 'protected-package.targets')}`,
      `-p:PvadProtectedPackageDirectory=${protectedDirectory}`];
    const common = ['--disable-build-servers', '-m:1', '-nr:false', '-p:UseSharedCompilation=false',
      '-p:BuildInParallel=false', '-p:DebugType=None', '-p:DebugSymbols=false', '-p:EmbedAllSources=false'];
    run('dotnet', ['build', join(here, 'SdkSecurityProbe/SdkSecurityProbe.csproj'), '-c', 'Release',
       '--artifacts-path', build, ...common, '-p:PvadSdkDistribution=true',
      ...(includePackages ? [...protectionOptions, '-p:PvadSdkPackageRehearsal=true', `-p:PackageVersion=${packageVersion}`] :
        ['-p:PvadNativeLicenseTestBootstrap=true']),
      `-p:PvadLicenseTrustStorePath=${licenses.trustPath}`]);
    const original = join(build, 'bin/SdkSecurityProbe/release');
    const invoke = directory => result(run('dotnet', [join(directory, 'SdkSecurityProbe.dll'), secret]));
    const before = invoke(original);
    assert.ok(before.checks.length > 50 && new Set(before.checks).size === before.checks.length);
    run('dotnet', ['tool', 'restore', '--tool-manifest', join(here, '.config/dotnet-tools.json')]);
    const modules = protect(original, protectedDirectory, Object.keys(sdkProjects).map(name => name + '.dll'));
    for (const [file, type] of [['PVAD.Licensing.dll', 'PvadLicenseAuthority'], ['PVAD.Pdf.dll', 'PdfWriter']]) {
      const types = directory => run('dotnet', ['tool', 'run', 'ilspycmd', '--', '--disable-updatecheck', '-l', 'c', join(directory, file)], { cwd: here });
      assert.ok(types(original).includes(type), 'Original private implementation is missing: ' + type);
      assert.ok(!types(protectedDirectory).includes(type), 'Protected private implementation name was retained: ' + type);
      assert.notEqual(sha(join(original, file)), sha(join(protectedDirectory, file)));
    }
    const runtime = join(work, 'runtime');
    cpSync(original, runtime, { recursive: true, filter: path => !/\.(pdb|map|cs)$/i.test(path) });
    for (const file of modules) copyFileSync(join(protectedDirectory, file), join(runtime, file));
    assert.deepEqual(invoke(runtime), before, 'Protected SDK license behavior changed.');

    const surfaceBuild = join(work, 'surface-build');
    run('dotnet', ['build', join(here, 'ApiSurfaceProbe/ApiSurfaceProbe.csproj'), '-c', 'Release',
      '--artifacts-path', surfaceBuild, ...common]);
    const probe = join(surfaceBuild, 'bin/ApiSurfaceProbe/release/ApiSurfaceProbe.dll');
    const publicApi = {};
    for (const file of modules) {
      const originalSurface = result(run('dotnet', [probe, join(original, file)]));
      assert.deepEqual(result(run('dotnet', [probe, join(runtime, file)])), originalSurface,
        'SDK public API changed after protection: ' + file);
      publicApi[file] = { types: originalSurface.length, protectedSha256: sha(join(runtime, file)) };
    }
    const packageRehearsal = includePackages ? rehearseSdkPackages({
      sdkProjects, baseVersion: version, packageVersion, build, original, protectedDirectory, runtime, work,
      secret, common, protectionOptions, licenses, securityBaseline: before,
    }) : null;
    if (packageRehearsal) cpSync(join(work, 'sbom'), join(output, 'sbom'), { recursive: true });
    writeFileSync(join(output, 'report.json'), JSON.stringify({
      schemaVersion: 1, version, scope: 'creation-sdk-license-and-protection', syntheticOnly: true,
      platform: process.platform, architecture: process.arch,
      modules, publicApi, checks: before.checks, creationProducts: before.creationProducts,
      protectedBehaviorMatches: true, privateImplementationNamesRenamed: true, publicationPerformed: false, productionTrustProvisioned: false,
      ...(packageRehearsal ? { packageRehearsal } : {}),
    }, null, 2) + '\n');
    const pdfValidation = packageRehearsal?.consumers.bundle.pdfValidation;
    if (pdfValidation)
      assert.ok(Object.values(pdfValidation.verdicts).every(verdict => verdict.compliant),
        'Independent SDK PDF conformance validation failed; see retained evidence.');
    succeeded = true;
    console.log(`SDK security rehearsal passed: ${before.checks.length} checks before and after protection (${modules.length} modules).`);
  } finally {
    rmSync(secret, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
    assert.ok(!existsSync(secret) && !existsSync(work));
    assert.equal(sha(trust), beforeTrust, 'Source trust changed.');
    assert.deepEqual(regularOutputs(sdkProjects), beforeBuild, 'Regular SDK outputs changed.');
    writeFileSync(join(output, 'cleanup.json'), JSON.stringify({
      succeeded, ephemeralArtifactsRemoved: true, sourceTrustUnchanged: true, regularProductBuildsUnchanged: true,
    }, null, 2) + '\n');
  }
  console.log(`Evidence: ${output}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
