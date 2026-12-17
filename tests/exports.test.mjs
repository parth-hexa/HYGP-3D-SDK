import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../packages/viewer-react/', import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

// Every condition of every export target: relative, and present after build.
const targets = Object.entries(pkg.exports).flatMap(([subpath, value]) =>
  Object.entries(value).map(([condition, target]) => [subpath, condition, target]),
);

test('every export target starts with ./ and exists after build', () => {
  assert.ok(targets.length > 0);
  for (const [subpath, condition, target] of targets) {
    assert.ok(target.startsWith('./'), `${subpath} ${condition} ${target}`);
    assert.ok(existsSync(resolve(root, target)), `${subpath} ${condition} ${target}`);
  }
});

test('the catalog subpath is free of three and react', () => {
  const entry = pkg.exports['./viewer/catalog'];
  assert.ok(entry, 'missing ./viewer/catalog');
  const sources = [entry.types, entry.import].map((target) =>
    readFileSync(resolve(root, target), 'utf8'),
  );
  for (const source of sources) {
    const imports = [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(
      (match) => match[1],
    );
    for (const spec of imports) {
      assert.ok(!/^(three|react)(\/|$)/.test(spec) && !/^@react-three\//.test(spec), spec);
    }
  }
});
