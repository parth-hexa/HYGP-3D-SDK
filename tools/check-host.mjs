import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const sdk = fileURLToPath(new URL('../', import.meta.url));
const host = resolve(process.argv[2] ?? '.');
const json = (...parts) => JSON.parse(readFileSync(resolve(...parts), 'utf8'));
const version = json(sdk, 'package.json').version;
const lock = json(host, 'package-lock.json').packages;
const packages = Object.entries(json(host, 'package.json').dependencies ?? {})
  .filter(([name]) => name.startsWith('@hygp/'));
assert.ok(packages.length, 'Expected SDK dependencies in target app');
for (const [name, spec] of packages) {
  const short = name.slice(6);
  const entry = lock['node_modules/' + name];
  assert.equal(entry.version, version);
  if (spec.startsWith('github:')) {
    assert.equal(spec, 'github:parth-hexa/HYGP-3D-SDK#' + short + '-v' + version);
    assert.match(entry.resolved, /parth-hexa\/HYGP-3D-SDK\.git#[0-9a-f]{40}$/);
  } else {
    const archive = 'hygp-' + short + '-' + version + '.tgz';
    assert.equal(spec, 'file:vendor/' + archive);
    assert.equal(entry.resolved, spec);
    const data = readFileSync(resolve(host, 'vendor', archive));
    assert.equal(entry.integrity, 'sha512-' + createHash('sha512').update(data).digest('base64'));
    assert.ok(data.equals(readFileSync(resolve(sdk, 'artifacts', archive))), 'SDK archive mismatch');
  }
  assert.equal(json(host, 'node_modules', name, 'package.json').version, version);
  console.log(basename(host), name, version, 'verified');
}

// Scenes, loaders and cameras live in the SDK. Hosts keep the peers installed
// but never import them.
const renderer =
  /(?:from|import|require)\s*\(?\s*['"]((?:three|@react-three|camera-controls|postprocessing)(?:\/[^'"]*)?)['"]/;
const leaks = ['src', 'app', 'components', 'lib', 'hooks']
  .map((dir) => resolve(host, dir))
  .filter((dir) => existsSync(dir))
  .flatMap((dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && /\.[cm]?[jt]sx?$/.test(file.name))
      .map((file) => resolve(file.parentPath, file.name)),
  )
  .flatMap((file) => {
    const found = readFileSync(file, 'utf8').match(renderer);
    return found ? [file + ' imports ' + found[1]] : [];
  });
assert.deepEqual(leaks, [], 'Move 3D code into the SDK');
console.log(basename(host), 'has no direct 3D imports');
