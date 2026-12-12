const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { resolve, extname } = require('node:path');
const assert = require('node:assert/strict');
const root = resolve(__dirname, '../..');
const { chromium } = require(resolve(root, 'pvad-designer/node_modules/@playwright/test'));
const dist = resolve(root, 'websites/PVAD.Documentation/dist');
(async () => {
 const server = createServer((req,res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!path.startsWith('/assets/') && !path.startsWith('/docs/') && path !== '/') { res.writeHead(204); return res.end(); }
  try { const file=resolve(dist, path === '/' ? 'index.html' : path.slice(1)); res.setHeader('content-type', ({'.html':'text/html','.js':'application/javascript','.css':'text/css'})[extname(file)] || 'application/octet-stream'); res.end(readFileSync(file)); } catch { res.writeHead(404); res.end(); }
 });
 await new Promise((ok,fail) => {server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 let browser;
 try {
  browser = await chromium.launch({headless:true});
  const page = await browser.newPage(); const errors=[]; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  for (const lang of ['en','de','fr','es','it','ar']) {
   await page.goto(`http://127.0.0.1:${server.address().port}/?lang=${lang}#handbook-editor-overview--guide-1`);
   await page.waitForSelector('[data-handbook-topic]');
   assert.equal(await page.locator('[data-handbook-topic]').count(),29);
   assert.equal(await page.locator('[data-handbook-topic] li').count(),58);
   const before = JSON.parse(readFileSync(resolve(root, 'checklists/documentation-inventory/compatibility-before-handbook.json')));
   assert.ok(await page.evaluate(ids => ids.every(id => document.getElementById(id)), before.publicIds));
   const top = await page.locator('#handbook-editor-overview--guide-1').evaluate(node => node.getBoundingClientRect().top);
   assert.ok(top >= -1 && top < 720, `Direct guide link did not scroll into view: ${top}`);
   assert.equal(await page.locator('[data-handbook-topic]').first().getAttribute('lang'),lang);
   assert.equal(await page.locator('[data-handbook-topic]').first().getAttribute('dir'),lang==='ar'?'rtl':'ltr');
  }
  const facts = JSON.parse(readFileSync(resolve(root, 'docs/content/element-facts.json')));
  const inventory = JSON.parse(readFileSync(resolve(root, 'checklists/documentation-inventory/current.json')));
  for (const item of inventory.publicDocumentation.collections.elementReferenceDocs) {
   const id = item.key.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') + '-element';
   const rows = await page.locator('#'+id+' .pvad-doc-attribute-table tbody tr').evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('td')].map(cell => cell.textContent)));
   const properties = facts.elements.find(element => element.type === item.type).properties;
   assert.deepEqual(rows.map(row => row[0]), properties.map(property => property.name));
   assert.deepEqual(rows.map(row => row[1]), properties.map(property => property.allowedValues?.map(value => JSON.stringify(value)).join(' | ') ?? property.type));
   properties.forEach((property,index) => {if(property.default !== undefined) assert.ok(rows[index][2].includes('Default: '+property.default+'.'));});
  }
  for (const example of await page.locator('.pvad-code-sdk-example').all()) {
   await example.locator('.pvad-code-run').click();
   assert.match(await example.locator('.pvad-code-run-status').textContent(), /Parser preview updated|Parser warning:/);
   await example.locator('[data-language="java"]').click();
   assert.equal(await example.locator('.pvad-code-editor').isDisabled(), true);
   await example.locator('.pvad-code-run').click();
   assert.equal(await example.locator('.pvad-code-run-status').textContent(), 'Java coming soon');
  }
  const complete = await page.request.get(`http://127.0.0.1:${server.address().port}/docs/examples/first-pdf/README.md`);
  assert.equal(complete.status(),200);
  assert.match(await complete.text(), /dotnet run --project/);
  assert.deepEqual(errors,[]);
  console.log('Built documentation: six language routes, 29 guides and 58 steps each; no page errors.');
 } finally {if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(error=>{console.error(error);process.exitCode=1;});
