import test from 'node:test';
import assert from 'node:assert/strict';
import { executeDemoExamples } from './run-demo-examples.mjs';
import { createBookingReceipt } from '../../websites/PVAD.Demo/public/examples/booking-receipt/source.js';
import { createChartReport } from '../../websites/PVAD.Demo/public/examples/chart-report/source.js';
import { importSpreadsheet } from '../../websites/PVAD.Demo/public/examples/spreadsheet-import-export/source.js';
import { migrateProviderCode } from '../../websites/PVAD.Demo/public/examples/provider-migration-examples/source.js';
test('all six public demo source functions reproduce their downloadable source results without changing inputs', async () => {
  const results = await executeDemoExamples();
  assert.equal(results.length, 6);
  assert.ok(results.every(result => result.kind === 'executed-javascript-data-mapping' && result.notProven.includes('native SDK execution')));
});
test('demo mapping preserves supplied values rather than using a canned preview', () => {
  const receipt = createBookingReceipt({ reference:'CHANGED',customer:'Synthetic customer',total:'37.00',items:[],date:'2026-12-05' });
  assert.equal(receipt.total, '37.00'); assert.equal(receipt.customer, 'Synthetic customer');
  const series = [{label:'Changed',value:37}];
  assert.deepEqual(createChartReport({ title:'Changed report', series }).chart.series, series);
  const rows = [['Changed',37]];
  assert.deepEqual(importSpreadsheet({sheet:'Changed',rows}).sheets[0].rows, rows);
  const migration = migrateProviderCode({provider:'Synthetic',domain:'PDF',kind:'code',targetNamespace:'Synthetic.Target'});
  assert.equal(migration.targetNamespace,'Synthetic.Target');
  assert.match(migration.diagnostics[0].message,/Synthetic/);
});
