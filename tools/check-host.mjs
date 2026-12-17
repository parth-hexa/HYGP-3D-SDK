import { readFileSync } from 'node:fs';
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
  const archive = 'hygp-' + name.slice(6) + '-' + version + '.tgz';
  assert.equal(spec, 'file:vendor/' + archive);
  const entry = lock['node_modules/' + name];
  assert.equal(entry.version, version);
  assert.equal(entry.resolved, spec);
  const data = readFileSync(resolve(host, 'vendor', archive));
  assert.equal(entry.integrity, 'sha512-' + createHash('sha512').update(data).digest('base64'));
  assert.ok(data.equals(readFileSync(resolve(sdk, 'artifacts', archive))), 'SDK archive mismatch');
  assert.equal(json(host, 'node_modules', name, 'package.json').version, version);
  console.log(basename(host), name, version, 'verified');
}
