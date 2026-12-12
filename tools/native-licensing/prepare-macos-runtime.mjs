import assert from 'node:assert/strict';
import { constants, copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));

// MSBuild copies these libraries into test output folders. Preserve their
// environment's dependency search path when @loader_path no longer points there.
export function prepareMacosRuntime(prefix, destination, run = execFileSync) {
  assert.ok(isAbsolute(prefix) && isAbsolute(destination), 'Native runtime paths must be absolute.');
  const libraries = [
    ['libleptonica.dylib', 'libleptonica-1.82.0.dylib'],
    ['libtesseract.dylib', 'libtesseract50.dylib'],
  ].map(([source, target]) => [join(prefix, 'lib', source), join(destination, target)]);
  for (const [source, target] of libraries) {
    assert.ok(existsSync(source), 'A required pinned native library is missing.');
    assert.ok(!existsSync(target), 'Existing native libraries must not be overwritten.');
  }
  mkdirSync(destination, { recursive: true });
  const created = [];
  try {
    for (const [source, target] of libraries) {
      copyFileSync(source, target, constants.COPYFILE_EXCL);
      created.push(target);
      run('install_name_tool', ['-add_rpath', join(prefix, 'lib'), target], { stdio: 'pipe' });
      run('codesign', ['--force', '--sign', '-', target], { stdio: 'pipe' });
    }
  } catch (error) {
    for (const target of created) rmSync(target);
    throw error;
  }
  return libraries.map(([, target]) => target);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  assert.equal(process.platform, 'darwin');
  assert.equal(process.argv.length, 2, 'This prepares only the repository-owned test runtime.');
  prepareMacosRuntime(process.env.PVAD_MACOS_RUNTIME_PREFIX ?? '',
    join(root, 'src/Importing/PVAD.FileImporter.ImageOcr/native/x64'));
}
