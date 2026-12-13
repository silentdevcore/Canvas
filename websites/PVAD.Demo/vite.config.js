import { fileURLToPath } from "node:url";
import { resolvePvadDevApiTarget } from "../../tools/configuration/environment.mjs";
const apiTarget = resolvePvadDevApiTarget();
import {
  pvadBuildInfoPlugin,
  pvadStaticStatusPagesPlugin,
  pvadVersionDefines,
  readPvadBuildInfo,
} from '../shared/vitePvadVersion.js';

const buildInfo = readPvadBuildInfo();

export default {
  define: pvadVersionDefines(buildInfo),
  plugins: [pvadBuildInfoPlugin(buildInfo), pvadStaticStatusPagesPlugin('Try PVADE')],
  // pdf.js for the report and viewer demos (checklists/Try-PVADE-Redesign.md, E2): the exact pdfjs-dist install of the
  // Designer (pvad-designer/package-lock.json), so both use one audited version and the Demo needs no own install.
  resolve: {
    alias: { 'pdfjs-dist': fileURLToPath(new URL('../../pvad-designer/node_modules/pdfjs-dist', import.meta.url)) },
  },
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
    fs: {
      // The invoice workspace imports the sample inputs that tools/demo-samples renders into the sample PDFs.
      allow: ['..', '../../tools/configuration', '../../tools/demo-samples/input', '../../pvad-designer/node_modules/pdfjs-dist'],
    },
  },
};
