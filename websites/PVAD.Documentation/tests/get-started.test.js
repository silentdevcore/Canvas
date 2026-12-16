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
