import { readFileSync, realpathSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicGuidePaths, publicExamplePaths, publicGuidesPlugin } from '../../websites/PVAD.Documentation/publicGuides.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
export function assertPublicAsset(path, bytes) {
  if (!path.startsWith('docs/') || path.split('/').some(part=>part==='..' || part.startsWith('.')) ||
      /operator|checklists|legal-evidence|documentation-maintenance|TrustedKeys|(^|\/)(trust|license)\.json$|\.(pem|pfx|p12|key)$/i.test(path)) throw new Error(`Protected public asset: ${path}`);
  if (/-----BEGIN (?:EC |RSA |ENCRYPTED )?PRIVATE KEY-----/.test(String(bytes))) throw new Error(`Private key in public asset: ${path}`);
}
export function checkPublication() {
  for (const path of [...publicGuidePaths,...publicExamplePaths]) {
    assertPublicAsset(path,'');
    const actual=realpathSync(resolve(root,path));
    if (!relative(resolve(root,'docs'),actual) || relative(resolve(root,'docs'),actual).startsWith('..')) throw new Error(`Public source outside docs: ${path}`);
    assertPublicAsset(path,readFileSync(actual));
  }
  const emitted=[];
  publicGuidesPlugin().generateBundle.call({emitFile:asset=>{assertPublicAsset(asset.fileName,asset.source);emitted.push(asset.fileName);}});
  if (new Set(emitted).size!==emitted.length) throw new Error('Duplicate public assets');
  return {publishedAssets:emitted.length,operatorMaterialPublished:false};
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log(JSON.stringify(checkPublication()));
