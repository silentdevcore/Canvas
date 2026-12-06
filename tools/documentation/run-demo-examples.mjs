import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
export const demoEntries = [
  ['booking-receipt','createBookingReceipt'], ['master-detail-report','createMasterDetailReport'],
  ['chart-report','createChartReport'], ['pdf-viewer-annotations-forms','createViewerSession'],
  ['spreadsheet-import-export','importSpreadsheet'], ['provider-migration-examples','migrateProviderCode'],
];
export async function executeDemoExamples({ write = false } = {}) {
  const results = [];
  for (const [id, entryPoint] of demoEntries) {
    const base = `websites/PVAD.Demo/public/examples/${id}/`;
    const input = JSON.parse(readFileSync(new URL(base + 'input.json', root)));
    const before = structuredClone(input);
    const source = await import(new URL(base + 'source.js', root));
    const result = source[entryPoint](input);
    assert.deepEqual(input, before, `${id} changed its input`);
    const serialized = JSON.stringify(result, null, 2) + '\n';
    const output = new URL(base + 'source-result.json', root);
    if (write) writeFileSync(output, serialized);
    else assert.deepEqual(JSON.parse(readFileSync(output)), result, `${id} source result is stale`);
    results.push({ id, entryPoint, kind: 'executed-javascript-data-mapping', resultPath: base + 'source-result.json',
      notProven: ['real PDF generation','file import/export','native SDK execution','provider migration','PDF viewer integration'] });
  }
  return results;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await executeDemoExamples({ write: process.argv.includes('--write') }), null, 2));
}
