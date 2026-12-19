import assert from 'node:assert/strict';

const elfMachines = { 3: 'x86', 40: 'arm', 62: 'x64', 183: 'arm64', 243: 'riscv64', 258: 'loongarch64' };
const peMachines = { 0x14c: 'x86', 0x8664: 'x64', 0xaa64: 'arm64' };
const machMachines = { 0x01000007: 'x64', 0x0100000c: 'arm64' };

function elfArchitecture(bytes) {
  assert.ok(bytes.length >= 52 && bytes.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46])));
  assert.equal(bytes[5], 1, 'Expected little-endian Linux ELF.');
  assert.equal(bytes.readUInt16LE(16), 3, 'Expected an ELF shared object.');
  const architecture = elfMachines[bytes.readUInt16LE(18)];
  assert.ok(architecture, 'Unknown ELF architecture.');
  assert.equal(bytes[4], ['x86', 'arm'].includes(architecture) ? 1 : 2, 'ELF class and machine disagree.');
  return architecture;
}

function peArchitecture(bytes) {
  assert.ok(bytes.length >= 64 && bytes.toString('ascii', 0, 2) === 'MZ');
  const offset = bytes.readUInt32LE(60);
  assert.ok(offset >= 64 && offset + 26 <= bytes.length, 'Invalid PE header offset.');
  assert.equal(bytes.readUInt32LE(offset), 0x00004550, 'Invalid PE signature.');
  const architecture = peMachines[bytes.readUInt16LE(offset + 4)];
  assert.ok(architecture, 'Unknown PE architecture.');
  assert.ok((bytes.readUInt16LE(offset + 22) & 0x2000) !== 0, 'Expected a native PE DLL.');
  assert.equal(bytes.readUInt16LE(offset + 24), architecture === 'x86' ? 0x10b : 0x20b, 'PE architecture and optional header disagree.');
  return architecture;
}

function thinMachArchitecture(bytes) {
  assert.ok(bytes.length >= 32);
  assert.equal(bytes.readUInt32LE(0), 0xfeedfacf, 'Expected a little-endian 64-bit Mach-O slice.');
  const architecture = machMachines[bytes.readUInt32LE(4)];
  assert.ok(architecture, 'Unknown Mach-O architecture.');
  assert.equal(bytes.readUInt32LE(12), 6, 'Expected a Mach-O dynamic library.');
  return architecture;
}

function machArchitectures(bytes) {
  assert.ok(bytes.length >= 8);
  if (bytes.readUInt32BE(0) !== 0xcafebabe) return [thinMachArchitecture(bytes)];
  const count = bytes.readUInt32BE(4);
  assert.ok(count > 0 && count <= 8 && 8 + count * 20 <= bytes.length, 'Invalid Mach-O universal header.');
  const architectures = [], ranges = [];
  for (let i = 0; i < count; i++) {
    const entry = 8 + i * 20;
    const declared = machMachines[bytes.readUInt32BE(entry)];
    const offset = bytes.readUInt32BE(entry + 8), size = bytes.readUInt32BE(entry + 12);
    assert.ok(offset >= 8 + count * 20 && size >= 32 && offset + size <= bytes.length, 'Invalid Mach-O slice bounds.');
    assert.ok(ranges.every(([start, end]) => offset >= end || offset + size <= start), 'Overlapping Mach-O slices.');
    ranges.push([offset, offset + size]);
    const actual = thinMachArchitecture(bytes.subarray(offset, offset + size));
    assert.equal(actual, declared, 'Mach-O outer and inner architecture disagree.');
    architectures.push(actual);
  }
  assert.equal(new Set(architectures).size, architectures.length, 'Duplicate Mach-O architecture.');
  return architectures.sort();
}

export function inspectSdkNativeArchitecture(candidate, bytes) {
  const file = candidate.file.toLowerCase();
  if (file.endsWith('.pdb')) {
    assert.equal(bytes.toString('ascii', 0, 24), 'Microsoft C/C++ MSF 7.00');
    return { assetKind: 'vendor-debug-symbols', binaryFormat: 'PDB', architectures: [], architectureVerified: false };
  }
  if (file.startsWith('lib/native/zxing.') && /\.(xml|pri|winmd)$/.test(file)) {
    return { assetKind: 'legacy-winrt-metadata-or-resource', binaryFormat: file.split('.').at(-1).toUpperCase(),
      architectures: [], architectureVerified: false };
  }
  const rid = candidate.runtimeIdentifier;
  assert.ok(rid, 'Unclassified SDK native payload: ' + candidate.file);
  let binaryFormat, architectures;
  if (file.endsWith('.so')) {
    binaryFormat = 'ELF';
    architectures = [elfArchitecture(bytes)];
    assert.match(rid, /^linux-/);
  } else if (file.endsWith('.dll')) {
    binaryFormat = 'PE';
    architectures = [peArchitecture(bytes)];
    assert.match(rid, /^win-/);
  } else if (file.endsWith('.dylib')) {
    binaryFormat = 'Mach-O';
    architectures = machArchitectures(bytes);
    assert.match(rid, /^osx(?:-|$)/);
  } else {
    throw new Error('Unclassified SDK native payload: ' + candidate.file);
  }
  const declared = rid === 'osx' ? ['arm64', 'x64'] : [rid.split('-').at(-1)];
  assert.deepEqual(architectures, declared, 'Native binary does not match its declared RID: ' + candidate.file);
  return { assetKind: 'shared-library', binaryFormat, architectures, architectureVerified: true };
}
