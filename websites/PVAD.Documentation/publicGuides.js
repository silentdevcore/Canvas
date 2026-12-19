import { readFileSync, readdirSync } from 'node:fs';

export const publicGuidePaths = [
  'docs/architecture/designer-assets.md', 'docs/architecture/existing-pdf-boundaries.md',
  'docs/examples/first-pdf/README.md',
  'docs/examples/creation-sdk/README.md',
  'docs/csharp-cookbook.md', 'docs/native-designer-project-formats.md',
  'docs/charts.md', 'docs/code-designer-workspace.md',
  'docs/guides/PVAD.Styled-Table-Pagination.md',
  'docs/guides/PVAD.Native-Library-Activation.md',
  'docs/guides/PVAD.Designer-Preview.md',
  'docs/guides/PVAD.EInvoicing.md', 'docs/guides/PVAD.Pdf-Trust-Generator-Examples.md',
  'docs/guides/PVAD.Pdf-Trust-Migration-Examples.md', 'docs/guides/PVAD.Unified-Migration-Provider-Coverage.md',
];

export const publicExamplePaths = [
  'docs/examples/first-pdf/FirstPdf.csproj',
  'docs/examples/first-pdf/Program.cs',
  'docs/examples/first-pdf/FirstPdfExample.cs',
  'docs/examples/creation-sdk/PdfExample.cs',
  'docs/examples/creation-sdk/WordExample.cs',
  'docs/examples/creation-sdk/SpreadsheetExample.cs',
  'docs/examples/creation-sdk/BundleExample.cs',
];

export function publicGuidesPlugin() {
  return {
    name: 'pvad-public-guide-downloads',
    generateBundle() {
      const paths = [...publicGuidePaths, ...publicExamplePaths];
      for (const directory of ['docs/schema', 'docs/fixtures/native-projects']) {
        const root = new URL(`../../${directory}/`, import.meta.url);
        for (const entry of readdirSync(root, { withFileTypes: true }))
          if (entry.isFile()) paths.push(`${directory}/${entry.name}`);
      }
      for (const path of paths) this.emitFile({
        type: 'asset', fileName: path, source: readFileSync(new URL(`../../${path}`, import.meta.url)),
      });
    },
  };
}
