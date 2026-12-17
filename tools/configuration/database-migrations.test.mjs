import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// deploy/api/apply-database-migrations.sh with a stand-in psql that records every call: a Production start
// without the retention approval of the same build must stop before touching the database.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const script = join(root, 'deploy/api/apply-database-migrations.sh');

function run(environment, approval) {
  const directory = mkdtempSync(join(tmpdir(), 'pvad-migrations-'));
  try {
    writeFileSync(join(directory, 'pvad-schema.sql'), 'INSERT INTO administration.__ef_migrations_history VALUES (1);\n');
    if (approval !== undefined) writeFileSync(join(directory, 'retention-approval'), `${approval}\n`);
    const log = join(directory, 'psql.log');
    const psql = join(directory, 'psql');
    writeFileSync(psql, `#!/bin/sh\necho "$*" >> "${log}"\necho 41\n`);
    chmodSync(psql, 0o755);
    const env = { PATH: `${directory}:/usr/bin:/bin`, PVAD_MIGRATIONS_DIRECTORY: directory, PGHOST: 'pvad-database', PGDATABASE: 'pvad' };
    if (environment !== undefined) env.ASPNETCORE_ENVIRONMENT = environment;
    const result = spawnSync('sh', [script], { env, encoding: 'utf8' });
    return { status: result.status, stderr: result.stderr, calls: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('Production without retention approval exits 78 before any database call', () => {
  for (const environment of ['Production', 'production', undefined]) {
    const result = run(environment, 'pending');
    assert.equal(result.status, 78, String(environment));
    assert.match(result.stderr, /PVADSTART001/);
    assert.deepEqual(result.calls, [], 'psql must not run');
  }
});

test('an approved build, or a non-production environment, applies the script once and reports the count', () => {
  for (const [environment, approval] of [['Production', 'approved'], ['Staging', 'pending'], ['Development', 'pending']]) {
    const result = run(environment, approval);
    assert.equal(result.status, 0, `${environment} ${approval}: ${result.stderr}`);
    assert.equal(result.calls.length, 2);
    assert.match(result.calls[0], /-v ON_ERROR_STOP=1 --file .*pvad-schema\.sql/);
    assert.match(result.calls[1], /__ef_migrations_history/);
  }
});

test('a missing approval file stops the step without database calls', () => {
  const result = run('Staging', undefined);
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.calls, []);
});
