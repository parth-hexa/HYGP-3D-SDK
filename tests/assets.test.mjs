import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copyViewerAssets } from '@hygp/viewer-react/assets';

test('viewer asset profiles publish original bytes under the default URL', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hygp-viewer-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const viewer = 'packages/viewer-react/profiles/viewer';
  const host = readFileSync(join(viewer, 'host.ts'), 'utf8');
  const base = host.match(/DEFAULT_ASSET_BASE_PATH = '\/([^']+)'/)[1];
  const dir = join(root, base);
  copyViewerAssets(root, 'collar');
  assert.deepEqual(readdirSync(dir).sort(), [
    'metro_vijzelgracht_1k2.hdr', 'photo_studio_01_1k.hdr', 'plasticLogo.png',
    'webbingNormal.webp', 'white1.hdr',
  ]);
  writeFileSync(join(dir, 'white1.hdr'), 'stale');
  copyViewerAssets(root);
  const references = new Set();
  for (const path of readdirSync(viewer, { recursive: true })) {
    if (!/\.tsx?$/.test(path)) continue;
    const source = readFileSync(join(viewer, path), 'utf8');
    for (const match of source.matchAll(/['"]([\w-]+\.(?:hdr|webp|png|jpg))['"]/g)) {
      // Capture output names are not source textures.
      if (!['preview.webp', 'leash-preview.webp'].includes(match[1])) references.add(match[1]);
    }
  }
  assert.deepEqual(readdirSync(dir).sort(), [...references].sort());
  for (const name of references) {
    assert.deepEqual(readFileSync(join(dir, name)), readFileSync(join('packages/viewer-react/assets', name)));
  }
});
