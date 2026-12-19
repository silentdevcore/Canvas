import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateWorkflowActionPins } from './workflow-action-pins.mjs';

const root = resolve(import.meta.dirname, '../..');
const read = (path) => readFile(resolve(root, path), 'utf8');

function fail(message) {
  throw new Error(`Dependency compliance validation failed: ${message}`);
}

const catalog = JSON.parse(await read('product-metadata/dependency-compliance.json'));
if (catalog.schemaVersion !== 1) fail('schemaVersion must be 1');
if (typeof catalog.productionReady !== 'boolean') fail('productionReady must be boolean');
if (catalog.vulnerabilityPolicy?.nuget?.scope !== 'direct-and-transitive') {
  fail('NuGet policy must cover direct and transitive dependencies');
}
if (catalog.vulnerabilityPolicy?.nuget?.maximumAllowedSeverity !== 'none') {
  fail('NuGet vulnerability findings must be rejected');
}
if (catalog.vulnerabilityPolicy?.npm?.maximumAllowedSeverity !== 'moderate') {
  fail('npm must reject high and critical production findings');
}
const developmentPolicy = catalog.vulnerabilityPolicy?.npmDevelopment;
if (developmentPolicy?.scope !== 'production-and-development'
    || developmentPolicy.maximumAllowedSeverity !== 'moderate'
    || developmentPolicy.ciGate !== true
    || JSON.stringify(developmentPolicy.workspaces) !== JSON.stringify(['pvad-designer', 'websites/PVAD.Admin'])) {
  fail('Designer and Admin npm auditing must include development dependencies and reject high/critical findings');
}

const artifacts = new Set(catalog.sbom?.artifacts ?? []);
if (catalog.sbom?.format !== 'SPDX-JSON' || catalog.sbom?.version !== '2.2-or-later') {
  fail('SBOM policy must require SPDX JSON 2.2 or later');
}
for (const artifact of ['webapi', 'designer', 'webapi-container']) {
  if (!artifacts.has(artifact)) fail(`missing SBOM artifact ${artifact}`);
}

if (JSON.stringify(catalog.sbom.sdkCandidateArtifacts) !== JSON.stringify(['PVAD.Pdf', 'PVAD.Word', 'PVAD.Spreadsheet', 'PVAD.Generator'])) {
  fail('SDK candidate SBOM coverage must include all four customer packages');
}
const nativeLicensingWorkflow = await read('.github/workflows/native-library-licensing.yml');
if (!nativeLicensingWorkflow.includes('sdk-security-rehearsal.mjs --packages') ||
    !['PVAD.Pdf.spdx.json', 'PVAD.Word.spdx.json', 'PVAD.Spreadsheet.spdx.json',
      'PVAD.Generator.spdx.json', 'sdk-license-evidence.json', 'sdk-runtime-evidence.json']
      .every(file => nativeLicensingWorkflow.includes('artifacts/sdk-packages/*/sbom/' + file))) {
  fail('SDK package CI must generate and retain candidate SBOM evidence');
}

const decisions = catalog.licenseDecisions ?? [];
const pending = decisions.filter((decision) => !decision.productionApproved);
if (catalog.productionReady === (pending.length > 0)) {
  fail('productionReady does not match unresolved license decisions');
}
const npoi = decisions.find((decision) => decision.id === 'npoi-osmf-eula');
if (!npoi || npoi.version !== '2.8.0' || npoi.status !== 'pending-legal-review') {
  fail('NPOI 2.8.0 must remain an explicit pending legal decision');
}

const spreadsheetProject = await read(
  'src/Infrastructure/PVAD.Infrastructure.Spreadsheet/PVAD.Infrastructure.Spreadsheet.csproj',
);
if (!spreadsheetProject.includes('Include="NPOI" Version="2.8.0"')) {
  fail('NPOI project version and compliance decision differ');
}
if (spreadsheetProject.includes('AcceptNPOIOSMFLicense')) {
  fail('NPOI EULA cannot be accepted before the legal decision is approved');
}

const converterProject = await read(
  'src/Infrastructure/PVAD.Infrastructure.Converters/PVAD.Infrastructure.Converters.csproj',
);
if (converterProject.includes('Include="NPOI"')) {
  fail('the converter project must not carry the NPOI runtime dependency');
}

const [webApi, spreadsheet, converters, word, dependabot, ci, mcpIgnore, mcpLock] = await Promise.all([
  read('PVAD.WebApi/PVAD.WebApi.csproj'),
  read('src/Infrastructure/PVAD.Infrastructure.Spreadsheet/PVAD.Infrastructure.Spreadsheet.csproj'),
  read('src/Infrastructure/PVAD.Infrastructure.Converters/PVAD.Infrastructure.Converters.csproj'),
  read('src/Infrastructure/PVAD.Infrastructure.Word/PVAD.Infrastructure.Word.csproj'),
  read('.github/dependabot.yml'),
  read('.github/workflows/ci.yml'),
  read('tools/PVAD.Mcp/.gitignore'),
  read('tools/PVAD.Mcp/package-lock.json'),
]);
if (mcpIgnore.split(/\r?\n/u).includes('package-lock.json') || !mcpLock.includes('"lockfileVersion"')) {
  fail('MCP must commit a valid package lock for reproducible audits');
}
if (!webApi.includes('Include="Microsoft.OpenApi" Version="2.13.0"')) {
  fail('Microsoft.OpenApi security pin is missing');
}
for (const source of [spreadsheet, converters, word]) {
  if (!source.includes('Include="System.Security.Cryptography.Xml" Version="10.0.16"')) {
    fail('System.Security.Cryptography.Xml security pin is missing');
  }
}
for (const project of [
  'src/Generation/PVAD.Pdf/PVAD.Pdf.csproj',
  'src/Importing/PVAD.Importer/PVAD.Importer.csproj',
]) {
  const source = await read(project);
  if (!source.includes('Include="System.Security.Cryptography.Pkcs" Version="10.0.16"')) {
    fail(`System.Security.Cryptography.Pkcs security pin is missing: ${project}`);
  }
}
for (const directory of ['/', '/pvad-designer', '/websites/PVAD.Admin', '/tools/PVAD.Mcp', '/PVAD.WebApi']) {
  if (!dependabot.includes(`directory: "${directory}"`)) {
    fail(`Dependabot does not cover ${directory}`);
  }
}
for (const marker of [
  'check-nuget-vulnerabilities.mjs',
  'audit --omit=dev --audit-level=high',
  'Microsoft.Sbom.DotNetTool',
  'anchore/sbom-action@66cbf4bc1f1c0d2edc94016e65bc221b6bb0ad6c',
  'webapi-container',
]) {
  if (!ci.includes(marker)) fail(`CI marker is missing: ${marker}`);
}
for (const workspace of developmentPolicy.workspaces) {
  if (!ci.split(/\r?\n/u).some(line => line.trim() === `run: npm --prefix ${workspace} audit --audit-level=high`)) {
    fail(`${workspace} development dependency audit gate is missing`);
  }
}

const workflowDirectory = resolve(root, '.github/workflows');
const workflowFiles = (await readdir(workflowDirectory)).filter((name) => name.endsWith('.yml'));
const workflowSources = await Promise.all(
  workflowFiles.map(async (name) => ({ name, source: await read(`.github/workflows/${name}`) })),
);
validateWorkflowActionPins(workflowSources);

console.log(`Dependency compliance metadata is valid (${pending.length} production blocker).`);
