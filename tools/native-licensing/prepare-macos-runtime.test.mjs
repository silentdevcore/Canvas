import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareMacosRuntime } from './prepare-macos-runtime.mjs';

test('native preparation modifies only new test copies and refuses to replace existing files', () => {
  const root = mkdtempSync(join(tmpdir(), 'pvad-macos-runtime-'));
  const prefix = join(root, 'environment'), destination = join(root, 'native');
  mkdirSync(join(prefix, 'lib'), { recursive: true });
  for (const name of ['libleptonica.dylib', 'libtesseract.dylib']) writeFileSync(join(prefix, 'lib', name), name);
  try {
    const calls = [];
    const targets = prepareMacosRuntime(prefix, destination, (command, args) => calls.push([command, args]));
    assert.equal(calls.length, 4);
    assert.ok(calls.filter(([command]) => command === 'install_name_tool').every(([, args]) => args[0] === '-add_rpath' && args[1] === join(prefix, 'lib')));
    assert.ok(calls.filter(([command]) => command === 'codesign').every(([, args]) => args.includes('-')));
    for (const name of ['libleptonica.dylib', 'libtesseract.dylib']) assert.equal(readFileSync(join(prefix, 'lib', name), 'utf8'), name);
    assert.throws(() => prepareMacosRuntime(prefix, destination, () => assert.fail('A collision must be detected first')), /must not be overwritten/);
    for (const target of targets) assert.ok(existsSync(target));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a relocation error removes owned copies and leaves provider libraries intact', () => {
  const root = mkdtempSync(join(tmpdir(), 'pvad-macos-runtime-'));
  const prefix = join(root, 'environment'), destination = join(root, 'native');
  mkdirSync(join(prefix, 'lib'), { recursive: true });
  for (const name of ['libleptonica.dylib', 'libtesseract.dylib']) writeFileSync(join(prefix, 'lib', name), name);
  try {
    assert.throws(() => prepareMacosRuntime(prefix, destination, () => { throw new Error('fixture relocation failure'); }), /fixture relocation/);
    assert.ok(!existsSync(join(destination, 'libleptonica-1.82.0.dylib')));
    assert.ok(!existsSync(join(destination, 'libtesseract50.dylib')));
    for (const name of ['libleptonica.dylib', 'libtesseract.dylib']) assert.equal(readFileSync(join(prefix, 'lib', name), 'utf8'), name);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
