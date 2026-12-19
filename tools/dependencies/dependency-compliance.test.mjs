import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import { requiredActionPins, validateWorkflowActionPins } from './workflow-action-pins.mjs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('compliance catalog keeps unresolved licenses as production blockers', async () => {
  const catalog = JSON.parse(await read('product-metadata/dependency-compliance.json'));
  const blockers = catalog.licenseDecisions.filter((decision) => !decision.productionApproved);
  assert.equal(catalog.productionReady, false);
  assert.deepEqual(blockers.map((decision) => decision.id), ['npoi-osmf-eula']);
  assert.equal(blockers[0].status, 'pending-legal-review');
});

test('SBOM coverage includes every shipped execution surface', async () => {
  const catalog = JSON.parse(await read('product-metadata/dependency-compliance.json'));
  assert.deepEqual(
    new Set(catalog.sbom.artifacts),
    new Set(['webapi', 'designer', 'webapi-container']),
  );
  assert.equal(catalog.sbom.format, 'SPDX-JSON');
  assert.equal(catalog.sbom.version, '2.2-or-later');
  assert.deepEqual(catalog.sbom.sdkCandidateArtifacts, ['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet', 'PVAD.Generator']);
});

test('cryptographic dependencies retain the reviewed security patches', async () => {
  const packages = [
    ['System.Security.Cryptography.Pkcs', 'src/Generation/PVAD.Pdf/PVAD.Pdf.csproj'],
    ['System.Security.Cryptography.Pkcs', 'src/Importing/PVAD.Importer/PVAD.Importer.csproj'],
    ['System.Security.Cryptography.Xml', 'src/Infrastructure/PVAD.Infrastructure.Spreadsheet/PVAD.Infrastructure.Spreadsheet.csproj'],
    ['System.Security.Cryptography.Xml', 'src/Infrastructure/PVAD.Infrastructure.Word/PVAD.Infrastructure.Word.csproj'],
    ['System.Security.Cryptography.Xml', 'src/Infrastructure/PVAD.Infrastructure.Converters/PVAD.Infrastructure.Converters.csproj'],
  ];
  for (const [name, path] of packages) {
    const source = await read(path);
    const version = '10.0.16';
    assert.ok(source.includes(`Include="${name}" Version="${version}"`), `${path}: missing ${name} security pin`);
  }
});

test('external GitHub Actions use immutable commit pins', async () => {
  const workflowDirectory = new URL('.github/workflows/', root);
  const workflowFiles = (await readdir(workflowDirectory)).filter((name) => name.endsWith('.yml'));

  for (const name of workflowFiles) {
    const source = await read(`.github/workflows/${name}`);
    const uses = source.matchAll(/^\s*(?:-\s*)?uses:\s*([^@\s]+)@([^\s#]+)/gmu);
    for (const [, action, reference] of uses) {
      if (action.startsWith('./')) continue;
      assert.match(reference, /^[a-f0-9]{40}$/u, `${name}: ${action} is not SHA-pinned`);
    }
  }
});

test('every occurrence uses the reviewed action pin, including duplicate uses', () => {
  const source = [...requiredActionPins].map(([action, sha]) => `- uses: ${action}@${sha}`).join('\n');
  const valid = [{ name: 'reviewed.yml', source }];
  validateWorkflowActionPins(valid);
  assert.throws(() => validateWorkflowActionPins([...valid, {
    name: 'stale.yml', source: `- uses: actions/setup-node@${'a'.repeat(40)}`,
  }]), /stale.yml has an unexpected actions\/setup-node pin/u);
  assert.throws(() => validateWorkflowActionPins([...valid, {
    name: 'mutable.yml', source: '- uses: unknown/action@v1',
  }]), /full commit SHA/u);
  assert.throws(() => validateWorkflowActionPins([]), /Required action pin is missing/u);
});

test('actual workflows consistently use all reviewed action pins', async () => {
  const names = (await readdir(new URL('.github/workflows/', root))).filter((name) => name.endsWith('.yml'));
  const sources = [];
  for (const name of names) sources.push({ name, source: await read(`.github/workflows/${name}`) });
  validateWorkflowActionPins(sources);
});

test('Designer and Admin audits include development tools without weakening production gates', async () => {
  const catalog = JSON.parse(await read('product-metadata/dependency-compliance.json'));
  assert.deepEqual(catalog.vulnerabilityPolicy.npmDevelopment, {
    scope: 'production-and-development',
    workspaces: ['pvad-designer', 'websites/PVAD.Admin'],
    maximumAllowedSeverity: 'moderate',
    ciGate: true,
  });
  assert.equal(catalog.vulnerabilityPolicy.npm.maximumAllowedSeverity, 'moderate');
  const workflow = await read('.github/workflows/ci.yml');
  assert.match(workflow, /^\s*run: npm --prefix pvad-designer audit --audit-level=high\s*$/mu);
  assert.match(workflow, /^\s*run: npm --prefix websites\/PVAD\.Admin audit --audit-level=high\s*$/mu);
  for (const workspace of ['pvad-designer', 'websites/PVAD.Admin', 'tools/PVAD.Mcp']) {
    assert.ok(workflow.includes(`npm --prefix ${workspace} audit --omit=dev --audit-level=high`));
  }
});


test('builds and deployed containers require the serviced .NET runtime floor', async () => {
  const sdk = JSON.parse(await read('global.json')).sdk;
  assert.equal(sdk.version, '10.0.405');
  assert.equal(sdk.rollForward, 'latestPatch');
  assert.equal(sdk.allowPrerelease, false);
  const targets = await read('Directory.Build.targets');
  assert.match(targets, /<PropertyGroup Condition="'\$\(TargetFramework\)' == 'net10\.0'">[\s\S]*?<RuntimeFrameworkVersion>10\.0\.16<\/RuntimeFrameworkVersion>/);
  for (const path of ['PVAD.WebApi/Dockerfile', 'src/Observability/PVAD.Observability.WebhookRelay/Dockerfile']) {
    const source = await read(path);
    assert.match(source, /FROM mcr\.microsoft\.com\/dotnet\/sdk:10\.0\.405 AS build/);
    assert.match(source, /FROM mcr\.microsoft\.com\/dotnet\/aspnet:10\.0\.16(?: AS final)?(?:\r?\n|$)/);
  }
});


test('OpenIddict persistence raises the transitive cryptography dependency to the patched floor', async () => {
  assert.match(await read('src/Infrastructure/PVAD.Infrastructure.Persistence/PVAD.Infrastructure.Persistence.csproj'),
    /Include="Microsoft\.Bcl\.Cryptography" Version="10\.0\.16"/);
});
