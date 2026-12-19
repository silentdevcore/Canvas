import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { runtimeLibraries, validatePlatformResult, main } from './platform-package-check.mjs';
import { migrationProjects } from './joint-package-rehearsal.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
function sample() {
  return { schemaVersion: 1, platform: 'linux', architecture: 'Arm64',
    scope: 'native-products-and-migrations-fifty-six-assembly-graph',
    modules: Object.keys(migrationProjects).map(name => name + '.dll'), independentPackageReferences: 54,
    singleProductProducts: ['converter', 'importer', 'pdf', 'spreadsheet', 'word'], singleProductChecks: 67,
    unlicensedMetadataAssemblies: 56, unlicensedCoreDtoTypes: ['PVAD.Core.Contracts.DesignExportDto'], unlicensedContractChecks: 2,
    syntheticOnly: true, pdfPixelsEqual: true, jsonWordSpreadsheetEqual: true, nativeOcrExecuted: true,
    unprotectedRepeatVerified: true, testJitPolicy: 'inherited-runtime-settings',
    codeWorkerExecuted: true, codeWorkerPdfPixelsEqual: true, migrationProviderComparisonPassed: true,
    publicationPerformed: false, productionTrustProvisioned: false, productWideAcceptance: false,
    converterCallCases: 62, codeWorkerRequestCases: 12,
    migrationConsumerResults: { 'migration-code': {}, 'migration-report': {}, 'migration-viewer': {} } };
}

test('signed admission jobs install Unix OCR dependencies before executing native probes', () => {
  const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
  const workflow = require('js-yaml').load(read('../../.github/workflows/native-library-licensing.yml'));
  const job = workflow.jobs.licensing;
  assert.deepEqual(job.strategy.matrix.os, ['ubuntu-24.04', 'windows-2025', 'macos-15-intel']);
  assert.deepEqual(job.strategy.matrix.os, workflow.jobs['platform-package-protection'].strategy.matrix.os);
  const firstProbe = job.steps.findIndex(step => step.run === 'node tools/native-licensing/with-test-license.mjs pdf');
  const inventory = job.steps.findIndex(step => step.run === 'node --test tools/native-licensing/*.test.mjs');
  for (const [os, library] of [['Linux', 'liblept.so.5'], ['macOS', 'libleptonica.dylib']]) {
    const index = job.steps.findIndex(step => step.if === `runner.os == '${os}'` && (step.run?.includes(library) || (os === 'macOS' && step.run?.includes('prepare-macos-runtime.mjs'))));
    assert.ok(index > inventory && inventory >= 0 && index < firstProbe, os);
    if (os === 'Linux') {
      assert.ok(job.steps[index].run.includes('ln -s'));
      assert.ok(!job.steps[index].run.includes('ln -sf'), 'Existing runtime files must not be overwritten.');
    } else {
      assert.ok(job.steps[index].run.includes('prepare-macos-runtime.mjs'));
    }
  }
  const probe = read('./ImporterEngineProbe/ImporterEngineProbe.csproj');
  assert.ok(probe.includes('SkiaSharp.NativeAssets.Linux.NoDependencies" Version="3.119.2"'));
  assert.ok(probe.includes("IsOSPlatform('Linux')"));
});

test('platform acceptance requires the complete graph and actual OCR, code execution and document parity', () => {
  validatePlatformResult(sample(), 'linux');
  for (const property of ['nativeOcrExecuted', 'codeWorkerExecuted', 'codeWorkerPdfPixelsEqual', 'pdfPixelsEqual', 'jsonWordSpreadsheetEqual', 'migrationProviderComparisonPassed', 'unprotectedRepeatVerified']) {
    const result = sample(); result[property] = false;
    assert.throws(() => validatePlatformResult(result, 'linux'), undefined, property);
  }
  for (const change of [r => r.modules.splice(0, 1), r => r.modules[0] = 'Other.dll',
    r => r.independentPackageReferences--, r => r.converterCallCases--, r => r.codeWorkerRequestCases--,
    r => r.singleProductProducts.pop(), r => r.singleProductChecks--,
    r => r.unlicensedMetadataAssemblies--, r => r.unlicensedCoreDtoTypes = [],
    r => r.unlicensedCoreDtoTypes.push(r.unlicensedCoreDtoTypes[0]),
    r => r.unlicensedCoreDtoTypes[0] = 'Unreviewed.Engine', r => r.unlicensedContractChecks = 0,
    r => delete r.migrationConsumerResults['migration-report'], r => r.publicationPerformed = true,
    r => r.productionTrustProvisioned = true, r => r.productWideAcceptance = true,
    r => r.platform = 'darwin', r => r.architecture = 'Unknown', r => r.testJitPolicy = 'adaptive']) {
    const result = sample(); change(result); assert.throws(() => validatePlatformResult(result, 'linux'));
  }
  assert.throws(() => validatePlatformResult({ ...sample(), platform: 'win32' }, 'win32'));
});

test('runtime aliases retain the reviewed Linux architecture mapping and Windows uses its package runtime', () => {
  assert.ok(runtimeLibraries('linux', 'arm64').every(([, path]) => path.startsWith('/usr/lib/aarch64-linux-gnu/')));
  assert.ok(runtimeLibraries('linux', 'x64').every(([, path]) => path.startsWith('/usr/lib/x86_64-linux-gnu/')));
  assert.equal(runtimeLibraries('linux', 'x64').length, 3);
  assert.deepEqual(runtimeLibraries('linux', 'arm64'), [
    ['x64/libleptonica-1.82.0.so', '/usr/lib/aarch64-linux-gnu/liblept.so.5'],
    ['x64/libtesseract50.so', '/usr/lib/aarch64-linux-gnu/libtesseract.so.5'],
    ['libdl.so', '/usr/lib/aarch64-linux-gnu/libdl.so.2'],
  ]);
  assert.deepEqual(runtimeLibraries('win32', 'x64'), []);
  assert.throws(() => runtimeLibraries('win32', 'arm64'));
  assert.throws(() => runtimeLibraries('linux', 'ia32'));
  assert.throws(() => runtimeLibraries('other', 'x64'));
  const mac = runtimeLibraries('darwin', 'x64', name => '/opt/' + name);
  assert.equal(mac.length, 2); assert.ok(mac.every(([path]) => path.startsWith('x64/')));
  assert.deepEqual(mac.map(([, path]) => path), ['/opt/leptonica/lib/libleptonica.dylib', '/opt/tesseract/lib/libtesseract.dylib']);
  const isolated = runtimeLibraries('darwin', 'x64', () => { throw new Error('Homebrew must not run'); }, '/tmp/pvad-native');
  assert.deepEqual(isolated.map(([, path]) => path), ['/tmp/pvad-native/lib/libleptonica.dylib', '/tmp/pvad-native/lib/libtesseract.dylib']);
  assert.throws(() => runtimeLibraries('darwin', 'x64', () => '/opt', 'relative/path'), /must be absolute/);
});

test('Intel macOS jobs use identical pinned binary tools without a Homebrew source build', () => {
  const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
  const workflow = require('js-yaml').load(read('../../.github/workflows/native-library-licensing.yml'));
  const settings = [];
  for (const name of ['licensing', 'platform-package-protection']) {
    const job = workflow.jobs[name];
    const install = job.steps.find(step => step.id === 'macos-native');
    assert.equal(install.if, "runner.os == 'macOS'");
    assert.equal(install.uses, 'mamba-org/setup-micromamba@f457c30a868e4760d3a6fcea5f25dc655b8edf39');
    assert.equal(install.with['micromamba-version'], '2.10.0-0');
    assert.equal(install.with['post-cleanup'], 'all');
    for (const spec of ['tesseract=5.5.2=h5479c25_0', 'leptonica=1.87.0=h2f7ad99_1', 'poppler=26.12.0=h59e2a42_2'])
      assert.ok(install.with['create-args'].includes(spec));
    assert.ok(!job.steps.some(step => step.run?.includes('brew install')));
    assert.ok(job.steps.some(step => step.env?.PVAD_MACOS_RUNTIME_PREFIX === '${{ steps.macos-native.outputs.environment-path }}'));
    settings.push(install.with);
  }
  assert.deepEqual(settings[0], settings[1]);
});

test('the platform wrapper owns only temporary native aliases and never edits source trust or production paths', () => {
  assert.throws(() => main(['publish']), /No runtime, output, trust or publication overrides/);
  const source = read('./platform-package-check.mjs');
  for (const value of ["rehearse(['--migrations'])", "PVAD_PACKAGE_REQUIRE_NATIVE_OCR = '1'", 'rmSync(native',
    'jointCleanup: cleanup', 'Object.entries(previous)', 'publicationPerformed: false']) assert.ok(source.includes(value));
  assert.ok(!source.includes('AcceptNPOIOSMFLicense'));
  const probe = read('./GeneratorPackageProbe/ImporterPackageChecks.cs');
  assert.ok(probe.includes('PVAD_PACKAGE_REQUIRE_NATIVE_OCR'));
  assert.ok(probe.includes('real-protected-worker-native-ocr-text'));
  assert.ok(read('./joint-package-rehearsal.mjs').includes('skipping is not platform acceptance'));
});

test('each reviewed OS keeps package candidates, keys and maps out of report and synthetic-image artifacts', () => {
  const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
  const workflow = require('js-yaml').load(read('../../.github/workflows/native-library-licensing.yml'));
  const licensingSteps = workflow.jobs.licensing.steps;
  const preserve = licensingSteps.findIndex(step => step.run === 'git config --global core.autocrlf false');
  const checkout = licensingSteps.findIndex(step => step.uses?.startsWith('actions/checkout@'));
  assert.ok(preserve >= 0 && preserve < checkout, 'Byte preservation must precede checkout in the licensing matrix too.');
  const job = workflow.jobs['platform-package-protection'];
  assert.deepEqual(job.strategy.matrix.os, ['ubuntu-24.04', 'windows-2025', 'macos-15-intel']);
  assert.equal(job['runs-on'], '${{ matrix.os }}');
  assert.equal(job.strategy['fail-fast'], false);
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.ok(job.steps.some(step => step.run === 'node tools/native-licensing/platform-package-check.mjs'));
  assert.ok(job.steps.some(step => step.run?.includes('core.autocrlf false')));
  for (const os of ['Linux', 'Windows', 'macOS']) assert.ok(job.steps.some(step => step.if === `runner.os == '${os}'`));
  const upload = job.steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));
  assert.equal(upload.if, 'always()');
  assert.deepEqual(upload.with.path.trim().split('\n').map(path => path.trim()), [
    'artifacts/native-platform-packages/*/report.json', 'artifacts/native-platform-packages/*/cleanup.json',
    'artifacts/native-joint-packages/*/report.json', 'artifacts/native-joint-packages/*/cleanup.json']);
  const rasterUpload = job.steps.find(step => step.name === 'Upload fixed synthetic Converter raster review');
  assert.equal(rasterUpload.if, 'always()');
  assert.equal(rasterUpload.with['if-no-files-found'], 'ignore');
  assert.deepEqual(rasterUpload.with.path.trim().split('\n').map(path => path.trim()), [
    'artifacts/native-joint-packages/*/raster-review/index.html',
    'artifacts/native-joint-packages/*/raster-review/report.json',
    'artifacts/native-joint-packages/*/raster-review/*.png']);
  assert.ok(job.steps.some(step => step.if === "runner.os == 'Windows'" && step.run?.includes('magick -version')));
  assert.ok(!JSON.stringify(job).includes('nuget push'));
});

test('SDK creation packages have independent native platform rehearsals', () => {
  const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
  const workflow = require('js-yaml').load(read('../../.github/workflows/native-library-licensing.yml'));
  const job = workflow.jobs['sdk-package-protection'];
  assert.equal(job['runs-on'], '${{ matrix.os }}');
  assert.equal(job.strategy['fail-fast'], false);
  assert.deepEqual(job.strategy.matrix.include, [
    { os: 'ubuntu-24.04', platform: 'linux', architecture: 'x64' },
    { os: 'windows-2025', platform: 'win32', architecture: 'x64' },
    { os: 'macos-15', platform: 'darwin', architecture: 'arm64' },
    { os: 'macos-15-intel', platform: 'darwin', architecture: 'x64' },
  ]);
  const guard = job.steps.findIndex(step => step.run?.includes('process.env.SDK_EXPECTED_ARCH'));
  const rehearsal = job.steps.findIndex(step => step.run === 'node tools/native-licensing/sdk-security-rehearsal.mjs --packages');
  assert.ok(guard >= 0 && rehearsal > guard);
  assert.ok(job.steps.some(step => step.run?.startsWith('npm ci --prefix pvad-designer')));
  assert.ok(job.steps.some(step => step.run?.includes('PVAD.SdkCreation.Tests.csproj')));
  for (const path of ['docs/examples/creation-sdk/**', 'src/Core/PVAD.Core/**', 'assets/licenses/**',
    'product-metadata/sdk-native-source-evidence.v1.json']) assert.ok(workflow.on.pull_request.paths.includes(path));
});
