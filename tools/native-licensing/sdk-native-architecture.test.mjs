import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectSdkNativeArchitecture } from './sdk-native-architecture.mjs';

function elf(machine, width = 2) {
  const bytes = Buffer.alloc(64);
  Buffer.from([0x7f, 0x45, 0x4c, 0x46, width, 1]).copy(bytes);
  bytes.writeUInt16LE(3, 16);
  bytes.writeUInt16LE(machine, 18);
  return bytes;
}
function pe(machine, width = 0x20b) {
  const bytes = Buffer.alloc(128);
  bytes.write('MZ');
  bytes.writeUInt32LE(64, 60);
  bytes.writeUInt32LE(0x4550, 64);
  bytes.writeUInt16LE(machine, 68);
  bytes.writeUInt16LE(0x2000, 86);
  bytes.writeUInt16LE(width, 88);
  return bytes;
}
function mach(cpu) {
  const bytes = Buffer.alloc(32);
  bytes.writeUInt32LE(0xfeedfacf);
  bytes.writeUInt32LE(cpu, 4);
  bytes.writeUInt32LE(6, 12);
  return bytes;
}
function fat() {
  const bytes = Buffer.alloc(112);
  bytes.writeUInt32BE(0xcafebabe);
  bytes.writeUInt32BE(2, 4);
  for (const [index, cpu] of [0x01000007, 0x0100000c].entries()) {
    const entry = 8 + index * 20, offset = 48 + index * 32;
    bytes.writeUInt32BE(cpu, entry);
    bytes.writeUInt32BE(offset, entry + 8);
    bytes.writeUInt32BE(32, entry + 12);
    mach(cpu).copy(bytes, offset);
  }
  return bytes;
}

test('SDK native headers verify actual ELF, PE and macOS universal machine types', () => {
  for (const [file, rid, bytes, expected] of [
    ['lib.so', 'linux-x64', elf(62), ['x64']],
    ['lib.so', 'linux-arm64', elf(183), ['arm64']],
    ['lib.so', 'linux-arm', elf(40, 1), ['arm']],
    ['lib.dll', 'win-x64', pe(0x8664), ['x64']],
    ['lib.dll', 'win-arm64', pe(0xaa64), ['arm64']],
    ['lib.dylib', 'osx', fat(), ['arm64', 'x64']],
  ]) {
    const result = inspectSdkNativeArchitecture({ file, runtimeIdentifier: rid }, bytes);
    assert.deepEqual(result.architectures, expected);
    assert.equal(result.architectureVerified, true);
  }
});

test('SDK inventory rejects wrong RIDs and malformed headers rather than claiming architecture coverage', () => {
  assert.throws(() => inspectSdkNativeArchitecture({ file: 'lib.so', runtimeIdentifier: 'linux-arm64' }, elf(62)));
  assert.throws(() => inspectSdkNativeArchitecture({ file: 'lib.so', runtimeIdentifier: 'linux-arm' }, elf(40, 2)));
  const invalid = fat(); invalid.writeUInt32BE(48, 36);
  assert.throws(() => inspectSdkNativeArchitecture({ file: 'lib.dylib', runtimeIdentifier: 'osx' }, invalid));
  const wrong = pe(0x8664); wrong.writeUInt32LE(1024, 60);
  assert.throws(() => inspectSdkNativeArchitecture({ file: 'lib.dll', runtimeIdentifier: 'win-x64' }, wrong));
  assert.equal(inspectSdkNativeArchitecture({ file: 'runtimes/win-x64/native/lib.pdb' },
    Buffer.from('Microsoft C/C++ MSF 7.00')).architectureVerified, false);
  assert.equal(inspectSdkNativeArchitecture({ file: 'lib/native/zxing.winmd' }, Buffer.alloc(0)).assetKind,
    'legacy-winrt-metadata-or-resource');
});
