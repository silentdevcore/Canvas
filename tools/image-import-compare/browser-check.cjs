const path = require('node:path');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const packages = path.join(root, 'pvad-designer/node_modules');
const output = path.join(root, 'artifacts/image-import-compare');
const { chromium, expect } = require(path.join(packages, '@playwright/test'));
const { PDFDocument, StandardFonts } = require(path.join(packages, 'pdf-lib'));
(async () => {
 await fs.mkdir(output, {recursive:true});
 const browser = await chromium.launch({headless:true});
 try {
  const context = await browser.newContext({viewport:{width:1440,height:1100}});
  const page = await context.newPage();
  const errors = []; const unexpected = []; const requests=[]; const hashes=[];
  page.on('pageerror', e => errors.push(e.message));
  const document = await PDFDocument.create();
  const pdfPage=document.addPage([595,842]);
  const font=await document.embedFont(StandardFonts.Helvetica);
  pdfPage.drawText('Synthetic comparison UI test',{x:40,y:780,size:18,font});
  const pdf=Buffer.from(await document.save());
  let failOcr=false; let denyImage=false; let missingLicense=false;
  const design={name:'Vergleich',pages:[{id:'page-1',elements:[{id:'txt',type:'text',content:'Rechnung 123',x:40,y:40,width:300,height:40,style:{fontSize:18}}]}],pageSettings:{width:595,height:842}};
  await context.route('**/api/**',async route=>{
   const r=route.request(); const url=new URL(r.url()); requests.push(url.pathname);
   if(url.pathname==='/api/pvad/v1/auth/me') return route.fulfill({json:{id:'comparison-ui-test',username:'synthetic',email:'test@example.invalid',displayName:'UI Test',roles:[],permissions:['designer.pdf.import'],accountCapabilities:denyImage?['import.pdf']:['import.pdf','import.image','export.pdf'],organizations:[],activeOrganizationId:null,lastLoginAt:null,apiVersion:'1'}});
   if(url.pathname==='/api/pvad/v1/auth/csrf') return route.fulfill({json:{token:'synthetic-ui-only-token'}});
   assert.equal(r.headers()['x-pvad-application'],'designer');
   assert.equal(r.headers()['x-pvad-csrf'],'synthetic-ui-only-token');
   if(url.pathname==='/api/templates/render-design') return route.fulfill({contentType:'application/pdf',body:pdf});
   if(['/api/document/import-image-analysis','/api/document/convert-image-to-pdf'].includes(url.pathname)) {
    if(missingLicense) return route.fulfill({status:503,json:{code:'PVADLIC001',detail:'Contact the server operator to configure or renew the native product license.'}});
    const request=new Request('http://example.invalid',{method:'POST',headers:r.headers(),body:r.postDataBuffer()});
    const form=await request.formData();
    hashes.push(crypto.createHash('sha256').update(Buffer.from(await form.get('file').arrayBuffer())).digest('hex'));
    assert.equal(form.get('pageWidthPt'),'595'); assert.equal(form.get('pageHeightPt'),'842');
    if(url.pathname.endsWith('convert-image-to-pdf')) {
     assert.equal(form.get('includeBackgroundImage'),'false');
     if(failOcr) return route.fulfill({status:400,json:{error:'Synthetischer OCR-Testfehler'}});
     return route.fulfill({json:{design:{...design,pages:[{id:'page-1',elements:[...design.pages[0].elements,{id:'table',type:'table',cellData:[['Artikel','Betrag'],['Test','25.00']]}]}]},diagnostics:{wordCount:8},warnings:['Synthetischer Diagnosehinweis']}});
    }
    return route.fulfill({json:{design,diagnostics:{shapeCount:1}}});
   }
   unexpected.push(url.pathname); return route.fulfill({status:404,json:{error:'Unexpected UI-test request'}});
  });
  await page.goto('http://localhost:5176/image-import-compare.html');
  await expect(page.getByRole('heading',{name:'Welcher Bildimport passt besser?'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Beide testen',exact:true})).toBeDisabled();
  const image = await page.evaluate(() => {
   const canvas=document.createElement('canvas'); canvas.width=560;canvas.height=320;
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,560,320);
   ctx.fillStyle='#092d50';ctx.font='24px sans-serif';ctx.fillText('Synthetische Rechnung',35,50);
   ctx.strokeStyle='#092d50';ctx.strokeRect(35,90,490,130);return canvas.toDataURL('image/png');
  });
  await page.getByLabel('Bild auswählen',{exact:true}).setInputFiles({name:'synthetic-invoice.png',mimeType:'image/png',buffer:Buffer.from(image.split(',')[1],'base64')});
  await page.screenshot({path:path.join(output, 'ready.png'),fullPage:true});
  await page.getByRole('button',{name:'Beide testen',exact:true}).click();
  await expect(page.getByText('Import erfolgreich',{exact:true})).toHaveCount(2);
  await expect(page.getByLabel('Eigene Bildanalyse – PDF-Ergebnis',{exact:true})).toBeVisible();
  await expect(page.getByLabel('Tesseract OCR – PDF-Ergebnis',{exact:true})).toBeVisible();
  await expect(page.locator('.react-pdf__Page__canvas')).toHaveCount(2);
  assert.equal(hashes.length,2); assert.equal(hashes[0],hashes[1]);
  const ocr=page.getByRole('region',{name:'Tesseract OCR',exact:true});
  await ocr.getByRole('tab',{name:'Erkannter Text',exact:true}).click();
  await expect(ocr.getByRole('tabpanel')).toContainText('Artikel');
  await expect(ocr.getByRole('tabpanel')).toContainText('25.00');
  await ocr.getByRole('tab',{name:'Ergebnis',exact:true}).click();
  await expect(page.locator('.react-pdf__Page__canvas')).toHaveCount(2);
  await page.screenshot({path:path.join(output, 'results.png'),fullPage:true});
  await page.getByRole('button',{name:'Nur Nr. 2',exact:true}).click();
  await expect(page.getByRole('button',{name:'Beide testen',exact:true})).toBeEnabled();
  await expect(page.getByText('Import erfolgreich',{exact:true})).toHaveCount(2);
  await expect(page.getByLabel('Tesseract OCR – PDF-Ergebnis',{exact:true})).toBeVisible();
  failOcr=true;
  await page.getByRole('button',{name:'Beide testen',exact:true}).click();
  await expect(ocr.getByRole('alert')).toContainText('Synthetischer OCR-Testfehler');
  await expect(page.getByRole('region',{name:'Eigene Bildanalyse',exact:true}).getByText('Import erfolgreich',{exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:path.join(output, 'mobile.png'),fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  missingLicense=true;
  await page.getByRole('button',{name:'Nur Nr. 2',exact:true}).click();
  await expect(page.getByRole('region',{name:'Eigene Bildanalyse',exact:true}).getByRole('alert')).toContainText('keine native Produktlizenz geladen');
  await expect(page.getByRole('region',{name:'Eigene Bildanalyse',exact:true}).getByRole('alert')).toContainText('PVADLIC001');
  await expect(page.getByRole('button',{name:'Beide testen',exact:true})).toBeEnabled();
  denyImage=true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Dein Konto erlaubt keinen Bildimport');
  await expect(page.getByRole('button',{name:'Beide testen',exact:true})).toBeDisabled();
  assert.deepEqual(errors,[]); assert.deepEqual(unexpected,[]);
  await fs.writeFile(path.join(output, 'result.json'),JSON.stringify({passed:true,scenarios:['same-file-both-importers','authenticated-csrf-requests','pdf-preview-both-results','recognized-table-text','one-import-fails-other-remains','single-retest-preserves-other-result','mobile-no-overflow','missing-native-license-explained','account-capability-denied'],requests},null,2));
  console.log('PASS: 9 browser scenarios; no page errors; original upload bytes identical.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
