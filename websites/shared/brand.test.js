import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import { pvadBrand } from './brand.js';

test('current public website sources contain no former product names', () => {
  const root = new URL('../../', import.meta.url);
  const files = execFileSync('git', ['ls-files', '-z', '--',
    'websites/PVAD.Company', 'websites/PVAD.Documentation', 'websites/PVAD.Demo',
  ], { cwd: root, encoding: 'utf8' }).split('\0').filter(file =>
    /\/src\//.test(file) && !/\.test\./.test(file)
    || /\.html$/.test(file) && !file.includes('/public/'))
    // A tracked file deleted in the working tree (not yet committed) has no content left to check.
    .filter(file => fs.existsSync(new URL(file, root)));
  assert.ok(files.length > 25);
  for (const file of files) {
    const absolute = new URL(file, root);
    assert.ok(fs.lstatSync(absolute).isFile(), file);
    let text = fs.readFileSync(absolute, 'utf8');
    // The generated PDF Trust catalog links the published test files, which keep their original filenames
    // (like everything under public/). Only those download paths are exempt; every other value is checked.
    if (file === 'websites/PVAD.Documentation/src/pdfTrustCatalog.json')
      text = text.replace(/"href": "\/downloads\/pdf-trust\/[\w./-]+"/g, '"href": ""');
    assert.doesNotMatch(text, /pxa|power[\s_-]*dox|renamed to PVAD/i, file);
  }
});

test('owned website and Designer styles use canonical technical symbols', () => {
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const path = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, directory);
      if (entry.isDirectory()) visit(path);
      else if (entry.name.endsWith('.css'))
        assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /(?:\.|--)pxa-/, path.pathname);
    }
  };
  visit(new URL('./styles/', import.meta.url));
  visit(new URL('../../pvad-designer/src/styles/', import.meta.url));
  for (const name of ['Company', 'Documentation', 'Demo', 'Account', 'Admin']) {
    const path = new URL(`../PVAD.${name}/src/site.css`, import.meta.url);
    assert.doesNotMatch(fs.readFileSync(path, 'utf8'), /(?:\.|--)pxa-/, path.pathname);
  }
});

test('technical identity and public product branding stay distinct', () => {
  assert.equal(pvadBrand.technicalName, 'PVAD');
  assert.equal(pvadBrand.displayName, 'PVADE');
  assert.equal(pvadBrand.products.pdf, 'PVADP');
  assert.equal(pvadBrand.products.spreadsheet, 'PVADS');
  // The shared footer of Company, Documentation and Demo (websites/shared/siteChrome.js) names the products by
  // their approved descriptive names and shows the market name with the version.
  const chrome = fs.readFileSync(new URL('./siteChrome.js', import.meta.url), 'utf8');
  assert.match(chrome, /\['PDF documents', companyPage\('products\/generator'\)\]/);
  assert.match(chrome, /\['Spreadsheets', companyPage\('products\/spreadsheet'\)\]/);
  assert.match(chrome, /\$\{pvadBrand\.displayName\} \$\{pvadVersion\}/);
  assert.doesNotMatch(chrome, /Power Dox Automation|\bPXA\b/);
});

test('frontend package and lockfile identities use the technical prefix', () => {
  for (const relative of [
    'pvad-designer', 'tools/PVAD.Mcp', 'websites/PVAD.Company',
    'websites/PVAD.Documentation', 'websites/PVAD.Demo',
    'websites/PVAD.Admin', 'websites/PVAD.Account',
  ]) {
    const base = new URL(`../../${relative}/`, import.meta.url);
    const pkg = JSON.parse(fs.readFileSync(new URL('package.json', base), 'utf8'));
    assert.match(pkg.name, /^pvad-/);
    const lockPath = new URL('package-lock.json', base);
    if (!fs.existsSync(lockPath)) continue;
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    assert.equal(lock.name, pkg.name);
    assert.equal(lock.packages[''].name, pkg.name);
  }
});

test('all six Designer languages use the approved product navigation names', () => {
  for (const language of ['en', 'de', 'fr', 'es', 'it', 'ar']) {
    const locale = JSON.parse(fs.readFileSync(new URL(
      `../../pvad-designer/src/locales/${language}/common.json`, import.meta.url,
    ), 'utf8'));
    assert.equal(locale.nav.pdf, pvadBrand.products.pdf);
    assert.equal(locale.nav.spreadsheet, pvadBrand.products.spreadsheet);
  }
});

test('application entrypoints use current text branding without missing scaffold artwork', () => {
  for (const relative of [
    'pvad-designer', 'websites/PVAD.Company', 'websites/PVAD.Documentation',
    'websites/PVAD.Demo', 'websites/PVAD.Admin', 'websites/PVAD.Account',
  ]) {
    const html = fs.readFileSync(new URL(`../../${relative}/index.html`, import.meta.url), 'utf8');
    assert.match(html, /<title>PVADE(?:\s|<)/, relative);
    assert.doesNotMatch(html, /\/vite\.svg|Power Dox Automation|\bPXA\b/, relative);
    assert.match(html, /name="description"/, relative);
    if (/designer|Admin|Account/.test(relative))
      assert.match(html, /name="robots" content="noindex, nofollow"/, relative);
    for (const link of html.matchAll(/<link\b[^>]*href="([^"]+)"[^>]*>/g)) {
      if (!/rel="(?:icon|manifest|apple-touch-icon)"/.test(link[0])) continue;
      const asset = link[1];
      assert.ok(!asset.startsWith('http') && !asset.startsWith('//'), relative);
      assert.ok(fs.existsSync(new URL(`../../${relative}/public/${asset.replace(/^\//, '')}`,
        import.meta.url)), `${relative}: missing ${asset}`);
    }
  }
});

test('public brand links expose the market name to assistive technology', () => {
  for (const [file, label] of [
    ['websites/shared/siteChrome.js', 'PVADE Company home'],
  ]) {
    const source = fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.ok(source.includes(`aria-label="${label}"`), file);
    assert.doesNotMatch(source, /aria-label="(?:PVAD\.|PXA)/, file);
  }
});

test('Company HTML metadata uses current branding on every page, not only the root', () => {
  function inspect(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (['node_modules', 'dist', 'public'].includes(entry.name)) continue;
      const path = new URL(entry.name, directory);
      if (entry.isDirectory()) inspect(new URL(`${entry.name}/`, directory));
      else if (entry.name.endsWith('.html')) {
        const source = fs.readFileSync(path, 'utf8');
        for (const metadata of source.matchAll(/<title>[\s\S]*?<\/title>|<meta\b[^>]*>/g))
          assert.doesNotMatch(metadata[0], /\bPXA\b|Power Dox Automation/, path.pathname);
      }
    }
  }
  inspect(new URL('../PVAD.Company/', import.meta.url));
});

test('Account, Admin and the public websites show the approved PVADE wordmark, not a text tile', async () => {
  const { pvadeLogo } = await import('./brandLogo.js');
  for (const background of ['light', 'dark']) {
    const html = pvadeLogo({ background, alt: 'PVADE' });
    const src = html.match(/src="([^"]+)"/)[1];
    assert.ok(fs.existsSync(new URL(src)), src);
    assert.match(html, /alt="PVADE"/);
    assert.match(html, /width="1860" height="520"/);
  }
  assert.match(pvadeLogo(), /alt=""/, 'decorative unless a name is given');
  for (const [file, uses, retired] of [
    ['websites/PVAD.Account/src/main.ts', 1, /<span>PVADE<\/span>/],
    ['websites/PVAD.Account/src/shell.ts', 2, /<span>PVADE<\/span>|>PVADE Account</],
    ['websites/PVAD.Admin/src/main.js', 4, /admin-brand-mark/], // sign-in, public pages, sidebar, phone top bar (Admin redesign)
  ]) {
    const source = fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.equal(source.match(/\$\{pvadeLogo\(/g)?.length ?? 0, uses, file);
    assert.doesNotMatch(source, retired, file);
  }
  // Company, Documentation and Demo show the logo through the shared header and footer (decision M,
  // checklists/Docs-Demo-Redesign.md); none of them keeps the old text tile or the old shared footer.
  const chrome = fs.readFileSync(new URL('./siteChrome.js', import.meta.url), 'utf8');
  assert.equal(chrome.match(/\$\{pvadeLogo\(/g)?.length, 4, 'header, footer and the two product marks of the product menu');
  for (const file of ['websites/PVAD.Company/src/main.js', 'websites/PVAD.Documentation/src/main.js', 'websites/PVAD.Demo/src/renderers.js']) {
    const source = fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.match(source, /renderSiteHeader\(/, file);
    assert.match(source, /renderSiteFooter\(\)/, file);
    assert.doesNotMatch(source, /pvad-brand__mark|renderPvadFooter|pvad-site-header/, file);
  }
  assert.ok(!fs.existsSync(new URL('./footer.js', import.meta.url)), 'the old shared footer is retired');
});

test('website logo files are byte-identical copies of the approved Designer runtime files', () => {
  const same = (a, b) => assert.ok(fs.readFileSync(new URL(a, import.meta.url)).equals(
    fs.readFileSync(new URL(b, import.meta.url))), `${a} differs from ${b}`);
  for (const file of ['pvade-farbe-transparent.svg', 'pvade-weiss-orange-transparent.svg'])
    same(`./brand/${file}`, `../../pvad-designer/public/brand/${file}`);
  for (const file of ['pvadp-farbe-transparent.svg', 'pvads-farbe-transparent.svg'])
    same(`./brand/${file}`, `../../pvad-designer/public/brand/${file}`);
  for (const site of ['PVAD.Account', 'PVAD.Admin', 'PVAD.Documentation', 'PVAD.Company', 'PVAD.Demo'])
    for (const file of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png'])
      same(`../${site}/public/brand/${file}`, `../../pvad-designer/public/brand/${file}`);
});

test('Company website: approved brand, every page with favicon, all legal pages linked, no internal project content', async () => {
  const { pvadeLogo } = await import('./brandLogo.js');
  for (const product of ['pdf', 'spreadsheet']) {
    const src = pvadeLogo({ product }).match(/src="([^"]+)"/)[1];
    assert.ok(fs.existsSync(new URL(src)), src);
  }
  const company = new URL('../PVAD.Company/', import.meta.url);
  const main = fs.readFileSync(new URL('src/main.js', company), 'utf8');
  // Header and footer come from the shared chrome (decision M, checklists/Docs-Demo-Redesign.md).
  const chrome = fs.readFileSync(new URL('./siteChrome.js', import.meta.url), 'utf8');
  assert.match(main, /renderSiteHeader\(/);
  assert.match(main, /renderSiteFooter\(\)/);
  assert.match(chrome, /aria-label="PVADE Company home">\$\{pvadeLogo\(/);
  assert.doesNotMatch(main, /pvad-brand__mark|renderPvadFooter|Platform snapshot|renderRoadmap|Company site/);
  for (const page of ['terms', 'privacy', 'cookie-storage', 'imprint', 'withdrawal', 'dpa', 'license'])
    assert.match(chrome, new RegExp(`companyPage\\('${page}'\\)\\]`), `footer links ${page}`);
  assert.match(chrome, /data-pvad-storage-settings/);
  assert.match(chrome, /siteLinks\.account\}register/);
  assert.doesNotMatch(main, /siteLinks\.operator/);
  for (const image of main.matchAll(/src="(\/images\/[^"]+)"/g))
    assert.ok(fs.existsSync(new URL(`public${image[1]}`, company)), image[1]);
  const pages = ['about', 'contact', 'cookie-storage', 'dpa', 'imprint', 'index', 'license', 'pricing', 'privacy', 'products', 'support', 'terms', 'withdrawal',
    'products/designer', 'products/generator', 'products/importer', 'products/migration', 'products/pdf-viewer', 'products/spreadsheet'];
  for (const page of pages) {
    const html = fs.readFileSync(new URL(`${page}.html`, company), 'utf8');
    assert.match(html, /href="\/brand\/favicon\.svg"/, page);
    assert.match(html, /href="\/brand\/apple-touch-icon\.png"/, page);
  }
});
