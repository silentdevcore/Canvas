import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('reference-data.json', import.meta.url), 'utf8'));
assert.equal(metadata.schemaVersion, 1);
assert.equal(metadata.files.length, 4);
for (const file of metadata.files) {
  assert.ok(!file.path.startsWith('/') && !file.path.split('/').includes('..'));
  const bytes = await readFile(new URL(file.path, root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, `Reference bytes changed: ${file.path}`);
}
console.log('Atlas, input corpus and both overlay references match their recorded SHA256 values.');
