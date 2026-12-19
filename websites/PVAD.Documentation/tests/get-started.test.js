import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// Get started (checklists/Get-Started-Page.md): facts must match the repository sources they come from.
const root = new URL('../../../', import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), 'utf8');
const main = read('websites/PVAD.Documentation/src/main.js');
const start = main.slice(main.indexOf('function renderGetStarted()'), main.indexOf('// PDF Trust files chapter'));

test('Get started is the first section of the Start chapter and keeps the Quickstarts target', () => {
  assert.ok(main.indexOf('${renderGetStarted()}') < main.indexOf('id="quickstarts"'));
  assert.match(main, /<section class="pvad-doc-section gs" id="get-started" data-chapter="start"/);
  for (const id of ['get-started', 'get-started-sdk', 'get-started-docker', 'get-started-cloud']) assert.match(main, new RegExp(`\\['[^']+', '#${id}'\\]`), id);
  assert.match(main, /id="quickstarts" data-chapter="start"/, 'the handbook mounts its first-pdf guide here');
});

test('commands and code are the repository ones', () => {
  const example = read('docs/examples/first-pdf/FirstPdfExample.cs');
  for (const line of ['Pdf.CreateDocument();', 'document.Info.Title = "Synthetic offer";', 'page.DrawText("Offer DEMO-001", x: 40, y: 800, fontSize: 18);', 'var bytes = document.ToBytes();'])
    assert.ok(example.includes(line) && start.includes(line), line);
  assert.ok(read('docs/examples/first-pdf/README.md').includes('dotnet run --project docs/examples/first-pdf/FirstPdf.csproj --'));
  assert.ok(read('docs/examples/first-pdf/Program.cs').includes('Created a synthetic PDF. Inspect the result before using it as a template.'));
  assert.ok(start.includes('Created a synthetic PDF. Inspect the result before using it as a template.'));
  assert.ok(read('deploy/api/README.md').includes('node tools/configuration/pvad-compose.mjs -f deploy/api/docker-compose.api.yml'));
  const compose = read('deploy/api/docker-compose.api.yml');
  assert.match(compose, /PVAD_API_HOST_IP:-127\.0\.0\.1\}:\$\{PVAD_API_HOST_PORT:-5087\}:8080/);
  assert.match(compose, /pvad-api-data:\/app\/data/);
  assert.match(read('PVAD.WebApi/Program.cs'), /MapHealthChecks\("\/health\/ready"/);
});

test('no unpublished package, registry or cloud endpoint is promised', () => {
  assert.doesNotMatch(start, /dotnet add package|docker pull|ghcr\.io|docker\.io|https:\/\/[a-z.]*pvade\.com/);
  assert.match(start, /Not yet on NuGet/);
  assert.match(start, /PVADE Cloud <span class="gs-badge gs-badge--planned">Planned<\/span>/);
  assert.match(start, /no endpoint and no sign-up yet/);
  assert.match(start, /need a native license with the PDF product/);
  assert.doesNotMatch(start, /SLA|price|GDPR-compliant|available now/i);
});

test('the Docker path documents both license files and marks fresh-checkout startup as unverified', async () => {
  const docker = start.slice(start.indexOf('id="get-started-docker"'), start.indexOf('id="get-started-cloud"'));
  const compose = read('deploy/api/docker-compose.api.yml');
  const readme = read('deploy/api/README.md');
  // Server-license public key: required by Compose, set by the reader.
  assert.match(compose, /\$\{PVAD_LICENSE_PUBLIC_KEY_FILE:\?Set PVAD_LICENSE_PUBLIC_KEY_FILE\}/);
  assert.match(main, /publicKey: 'export PVAD_LICENSE_PUBLIC_KEY_FILE=\/absolute\/path\/to\/license-public\.pem'/);
  assert.ok(docker.includes('renderCommand(getStartedCommands.publicKey)'));
  assert.ok(docker.includes('required variable PVAD_LICENSE_PUBLIC_KEY_FILE is missing a value'));
  // Native license: separate, read-only, path inside the container.
  assert.ok(readme.includes('NativeLicensing__LicensePath'));
  assert.match(main, /NativeLicensing__LicensePath: \/run\/secrets\/pvad_native_license/);
  assert.match(main, /file: \/absolute\/path\/to\/native-license\.json`/);
  assert.ok(docker.includes("renderCopyBlock('native-license.compose.yml', getStartedNativeLicenseCompose)"));
  assert.match(docker, /<strong>inside the container<\/strong>/);
  // The help link is published with the website build.
  const { publicGuidePaths } = await import('../publicGuides.js');
  assert.ok(docker.includes('<a href="docs/guides/PVAD.Native-Library-Activation.md">'));
  assert.ok(publicGuidePaths.includes('docs/guides/PVAD.Native-Library-Activation.md'));
  const guide = read('docs/guides/PVAD.Native-Library-Activation.md');
  assert.match(guide, /Operator configures `NativeLicensing__LicensePath`/);
  assert.match(guide, /^## API, Worker And REST SDK Boundary$/m);
  assert.ok(readme.includes('(../../docs/guides/PVAD.Native-Library-Activation.md#api-worker-and-rest-sdk-boundary)'));
  assert.match(start, /Startup not yet verified/);
  assert.match(docker, /Docker startup from a fresh checkout is not yet verified/);
  assert.match(docker, /the API does not reach <code>\/health\/ready<\/code>/);
  assert.doesNotMatch(start, /Build and start|Expected answer: <samp>Healthy|A running API that reports it is ready/);
  assert.doesNotMatch(main, /getStartedCommands\.(docker|health)|curl http:\/\/127\.0\.0\.1:5087\/health\/ready/);
  const flows = main.slice(main.indexOf('function renderGetStartedFlow'), main.indexOf('function renderGetStarted()'));
  const flow = flows.slice(flows.indexOf('docker: {'), flows.indexOf('cloud: {'));
  assert.match(flow, /PostgreSQL/);
  assert.doesNotMatch(flow, /\/health\/ready/);
  assert.doesNotMatch(flow, /offer\.pdf/);
  assert.doesNotMatch(start, /Both create the same synthetic offer PDF|the same offer PDF, three ways/);
  assert.doesNotMatch(start, /PDF over REST/);
});

test('creation SDK guide links all four unpublished package examples', async () => {
  const { publicGuidePaths, publicExamplePaths } = await import('../publicGuides.js');
  const guidePath = 'docs/examples/creation-sdk/README.md';
  assert.ok(start.includes(`href="${guidePath}"`));
  assert.ok(publicGuidePaths.includes(guidePath));
  const guide = read(guidePath);
  for (const [packageName, file] of [['PVAD.Pdf', 'PdfExample.cs'], ['PVAD.Word', 'WordExample.cs'],
    ['PVAD.Spreadsheet', 'SpreadsheetExample.cs'], ['PVAD.Generator', 'BundleExample.cs']]) {
    assert.ok(guide.includes(packageName) && guide.includes(file));
    const path = 'docs/examples/creation-sdk/' + file;
    assert.ok(publicExamplePaths.includes(path));
    assert.ok(read(path).includes('PvadLicense.LoadFromFile'));
  }
  assert.match(guide, /Public NuGet\s+installation and customer distribution are pending/);
});
