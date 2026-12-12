import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { documentationCode } from './designer-examples.mjs';
const blocks = documentationCode('rest-api');
const javascript = blocks.find(block => block.lang === 'javascript').code;
const design = JSON.parse(blocks.find(block => block.lang === 'http').code.split('\n\n')[1].split('\n────────────────')[0]);
const run = fetch => new Function('fetch', `${javascript}; return renderDesignInDesigner;`)(fetch)(design);

test('documented browser example sends raw design with session and fresh CSRF header', async () => {
  const calls = [];
  const result = await run(async (url, init) => {
    calls.push({ url, init });
    return calls.length === 1 ? Response.json({ token: 'synthetic-request-token' }) : new Response('%PDF-test', { headers: { 'Content-Type': 'application/pdf' } });
  });
  assert.equal(calls[0].url, '/api/pvad/v1/auth/csrf');
  assert.equal(calls[1].url, '/api/pvad/templates/render-design');
  assert.equal(calls[1].init.credentials, 'same-origin');
  assert.equal(calls[1].init.headers['X-PVAD-Application'], 'designer');
  assert.equal(calls[1].init.headers['X-PVAD-CSRF'], 'synthetic-request-token');
  assert.deepEqual(JSON.parse(calls[1].init.body), design);
  assert.equal(result.type, 'application/pdf');
  assert.ok(design.pages[0].elements.length);
  const controller = readFileSync(new URL('../../PVAD.WebApi/Controllers/TemplatesController.cs', import.meta.url), 'utf8');
  assert.match(controller, /\[Route\("api\/pvad\/templates"\)\]/);
  assert.match(controller, /\[HttpPost\("render-design"\)\][\s\S]*?RenderDesign\(\[FromBody\] DesignExportDto design\)/);
});

test('failed CSRF response or empty token cannot issue a render mutation', async () => {
  for (const response of [new Response('', { status: 401 }), Response.json({ token: '' })]) {
    let calls = 0;
    await assert.rejects(run(async () => { calls++; return response; }));
    assert.equal(calls, 1);
  }
});

test('HTTP denial and non-PDF success cannot be treated as PDF output', async () => {
  for (const response of [new Response('denied', { status: 403 }), Response.json({ error: 'failed' })]) {
    let calls = 0;
    await assert.rejects(run(async () => ++calls === 1 ? Response.json({ token: 'synthetic' }) : response));
  }
});

test('stored-template helper matches query ID and raw data body in current controller', () => {
  const helper = documentationCode('csharp-examples').find(block => block.code.includes('RenderStoredTemplateAsync')).code;
  assert.match(helper, /render\?templateId=/);
  assert.match(helper, /Uri\.EscapeDataString\(templateId\)/);
  assert.match(helper, /JsonSerializer\.Serialize\(data,/);
  const controller = readFileSync(new URL('../../PVAD.WebApi/Controllers/TemplatesController.cs', import.meta.url), 'utf8');
  assert.match(controller, /RenderTemplate\(\[FromQuery\] string templateId, \[FromBody\] object payload/);
});

test('documented DTO field types agree with the canonical Core contract', () => {
  const reference = readFileSync(new URL('../../pvad-designer/src/features/docs/DocumentationReference.tsx', import.meta.url), 'utf8');
  const core = readFileSync(new URL('../../src/Core/PVAD.Core/Contracts/DesignExportDto.cs', import.meta.url), 'utf8');
  const elementClass = core.split('public sealed class ElementDto')[1].split('public sealed class ')[0];
  const mapping = reference.split('<section id="json-to-csharp"')[1].split('</section>')[0];
  let checked = 0;
  for (const match of mapping.matchAll(/\['elements\[\]\.[^']+',\s*'ElementDto\.(\w+)',\s*'([^']+)'/g)) {
    checked++;
    const declaration = elementClass.match(new RegExp('public ([^\\n]+?) ' + match[1] + ' \\{'));
    assert.ok(declaration, `Missing DTO property ${match[1]}`);
    assert.equal(match[2], declaration[1], `Wrong documentation type for ${match[1]}`);
  }
  assert.ok(checked >= 10, 'No meaningful DTO mapping coverage');
});


test('every route advertised in the API overview is declared by a current controller', () => {
  const directory = new URL('../../PVAD.WebApi/Controllers/', import.meta.url);
  const routes = new Set();
  for (const file of readdirSync(directory).filter(name => name.endsWith('.cs'))) {
    const source = readFileSync(new URL(file, directory), 'utf8');
    const prefixes = [...source.split(/public (?:sealed )?class /)[0].matchAll(/\[Route\("([^"]+)"\)\]/g)].map(match => '/' + match[1]);
    for (const action of source.matchAll(/\[Http(Get|Post|Put|Delete|Patch)(?:\("([^"]*)"\))?\]/g)) {
      for (const prefix of prefixes) routes.add(`${action[1].toUpperCase()} ${prefix}${action[2] ? '/' + action[2] : ''}`);
    }
  }
  const reference = readFileSync(new URL('../../pvad-designer/src/features/docs/DocumentationReference.tsx', import.meta.url), 'utf8');
  const overview = reference.split('<section id="rest-api"')[1];
  const entries = [...overview.matchAll(/method: '(\w+)',\s*path: '([^']+)'/g)];
  assert.ok(entries.length > 20);
  for (const entry of entries) assert.ok(routes.has(`${entry[1]} ${entry[2]}`), `Undeclared route: ${entry[1]} ${entry[2]}`);
});


test('documentation map references existing repository guides rather than missing files', () => {
  const reference = readFileSync(new URL('../../pvad-designer/src/features/docs/DocumentationReference.tsx', import.meta.url), 'utf8');
  const section = reference.split('<section id="documentation-map"')[1];
  const paths = [...section.matchAll(/\['[^']+', '([^']+\.(?:md|json))',/g)].map(match => match[1]);
  assert.ok(paths.length >= 5);
  for (const path of paths) assert.ok(existsSync(new URL('../../' + path, import.meta.url)), `Missing reference ${path}`);
});


test('style mapping describes dictionary values rather than nonexistent typed style properties', () => {
  const reference = readFileSync(new URL('../../pvad-designer/src/features/docs/DocumentationReference.tsx', import.meta.url), 'utf8');
  const mapping = reference.split('<section id="json-to-csharp"')[1].split('</section>')[0];
  const rows = [...mapping.matchAll(/\['style\.[^']+',\s*'Style\["[^"]+"\]',\s*'([^']+)'/g)];
  assert.ok(rows.length >= 5);
  for (const row of rows) assert.equal(row[1], 'object');
});
