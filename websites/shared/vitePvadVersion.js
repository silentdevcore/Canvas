import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pvadBrand } from './brand.js';
import { readPvadEnvironment } from '../../tools/configuration/environment.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function readCommit() {
  const configured = readPvadEnvironment('PVAD_BUILD_COMMIT');
  if (configured !== undefined) return configured;

  try {
    return execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
      cwd: repositoryRoot,
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'unknown';
  }
}

export function readPvadBuildInfo() {
  return {
    product: pvadBrand.technicalName,
    productVersion: readFileSync(resolve(repositoryRoot, 'VERSION'), 'utf8').trim(),
    releaseManifestHash: createHash('sha256').update(readFileSync(resolve(repositoryRoot, 'product-metadata/pvad-releases.json'))).digest('hex'),
    commitId: readCommit(),
    buildTime: readPvadEnvironment('PVAD_BUILD_TIME') ?? new Date().toISOString(),
  };
}

export function pvadVersionDefines(buildInfo = readPvadBuildInfo()) {
  return {
    __PVAD_VERSION__: JSON.stringify(buildInfo.productVersion),
    __PVAD_BUILD_COMMIT__: JSON.stringify(buildInfo.commitId),
    __PVAD_BUILD_TIME__: JSON.stringify(buildInfo.buildTime),
  };
}

export function pvadBuildInfoPlugin(buildInfo = readPvadBuildInfo()) {
  return {
    name: 'pvad-build-info',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'pvad-build-info.json',
        source: `${JSON.stringify(buildInfo, null, 2)}\n`,
      });
    },
  };
}

const staticStatusDefinitions = {
  '404.html': {
    code: '404',
    category: 'Page',
    tone: 'wait',
    icon: 'search',
    title: 'Page not found',
    message: 'The address may be incorrect, or the page may have moved.',
    action: 'Go home',
  },
  '500.html': {
    code: '500',
    category: 'Service',
    tone: 'stop',
    icon: 'alert',
    title: 'Something went wrong',
    message: `${pvadBrand.displayName} could not load this application. Your stored work is not affected.`,
    action: 'Try again',
  },
  'maintenance.html': {
    code: '503',
    category: 'Service',
    tone: 'stop',
    icon: 'wrench',
    title: 'Planned maintenance',
    message: `${pvadBrand.displayName} is undergoing planned maintenance. Your stored documents are not affected.`,
    action: 'Check again',
  },
};

function escapeStaticText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const staticIcons = {
  search: ['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M20 20l-4.35-4.35'],
  alert: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  wrench: ['M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z'],
};

/**
 * The approved PVADE wordmark, inlined so the fallback needs no other file, script or network request.
 * The SVG namespace URL is dropped: inline SVG in HTML does not need it, and the page stays free of URLs.
 * Also used by the PDF Trust download pages, which must load nothing else either.
 */
export function staticLogo() {
  const svg = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'brand/pvade-farbe-transparent.svg'), 'utf8').trim();
  return svg
    .replace(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, '<svg class="logo" width="1860" height="520"')
    .replace(/<title>[^<]*<\/title>/, '')
    .replace('aria-label="PVADe"', 'aria-label="PVADE"');
}

export function renderStaticStatusPage(fileName, productName = pvadBrand.displayName) {
  const status = staticStatusDefinitions[fileName];
  if (!status) throw new Error(`Unknown static PVAD status page: ${fileName}`);
  const product = escapeStaticText(productName);
  const productLabel = escapeStaticText(String(productName).replace(/^PVADE\s+/, ''));
  const icon = staticIcons[status.icon].map((d) => `<path d="${d}"></path>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeStaticText(status.title)} | ${product}</title>
  <style>
    :root{color-scheme:light;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#132033;background:#f7f9fc}
    *{box-sizing:border-box}body{margin:0}.shell{display:flex;min-height:100vh;flex-direction:column}
    header{display:flex;min-height:68px;align-items:center;gap:14px;padding:0 clamp(16px,4vw,40px);background:#fff;border-bottom:1px solid #e3e8ef}
    .logo{display:block;width:auto;height:30px}.divider{width:1px;height:22px;background:#c9d3e0}.product{color:#4a5a70;font-size:15px;font-weight:600}
    main{display:flex;flex:1;align-items:center;justify-content:center;padding:clamp(32px,7vh,72px) clamp(16px,4vw,40px)}
    section{display:flex;width:min(100%,600px);flex-direction:column;gap:16px}
    .icon{display:inline-flex;width:52px;height:52px;align-items:center;justify-content:center;border-radius:14px;color:${status.tone === 'stop' ? '#b91c1c' : '#062d55'};background:${status.tone === 'stop' ? '#fee2e2' : '#e6eef7'}}
    .code{margin:4px 0 0;color:#b45309;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
    h1{margin:0;color:#062d55;font-size:clamp(1.75rem,4vw,2.5rem);line-height:1.12;letter-spacing:-.03em}h1:focus{outline:none}
    p{max-width:620px;margin:0;color:#4a5a70;font-size:17px;line-height:1.6}
    a.action{display:inline-flex;align-self:flex-start;min-height:46px;align-items:center;margin-top:4px;padding:0 20px;color:#fff;background:#062d55;border-radius:10px;font-weight:600;text-decoration:none}
    a.action:hover{background:#0b3f75}a.action:focus-visible{outline:3px solid #062d55;outline-offset:2px}
    footer{padding:16px clamp(16px,4vw,40px);color:#5b6678;background:#fff;border-top:1px solid #e3e8ef;font-size:13px}
    @media (max-width:540px){main{align-items:flex-start}a.action{align-self:stretch;justify-content:center;min-height:48px}}
  </style>
</head>
<body>
  <div class="shell">
    <header>${staticLogo()}${productLabel && productLabel !== product ? `<span class="divider" aria-hidden="true"></span><span class="product">${productLabel}</span>` : ''}</header>
    <main>
      <section aria-labelledby="status-title">
        <span class="icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${icon}</svg></span>
        <p class="code">${status.category} · ${status.code}</p>
        <h1 id="status-title" tabindex="-1">${status.title}</h1>
        <p>${status.message}</p>
        <a class="action" href="/">${status.action}</a>
      </section>
    </main>
    <footer>${pvadBrand.displayName}</footer>
  </div>
</body>
</html>\n`;
}

export function pvadStaticStatusPagesPlugin(productName) {
  return {
    name: 'pvad-static-status-pages',
    apply: 'build',
    generateBundle() {
      Object.keys(staticStatusDefinitions).forEach((fileName) => {
        this.emitFile({
          type: 'asset',
          fileName,
          source: renderStaticStatusPage(fileName, productName),
        });
      });
    },
  };
}
