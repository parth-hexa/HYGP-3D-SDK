import test from 'node:test';
import assert from 'node:assert/strict';
import { RotationQuality } from '../packages/viewer-react/dist/profiles/viewer/state/performance.js';
import { BoxGeometry, Group, Mesh } from 'three';
import { ShadowChanges } from '../packages/viewer-react/dist/profiles/viewer/state/shadowChanges.js';

test('rotation needs sustained motion and restores full quality for capture and idle', () => {
  const q = new RotationQuality();
  const run = (speed, dt = 16, capture = false) => q.sample(speed, dt, capture, {});
  assert.equal(run(5), 1);
  for (let i = 0; i < 10; i++) assert.equal(run(0.1), 1);
  assert.equal(run(1, 100), .9);
  assert.equal(run(4, 100), .85);
  assert.equal(run(4, 16, true), 1);
  assert.equal(run(1, 100), .9);
  assert.equal(run(0, 60), .9);
  assert.equal(run(0, 61), 1);
});

test('shadow follows geometry, pose, visibility and replacement but ignores color edits', () => {
  const changes = new ShadowChanges();
  const group = new Group();
  const mesh = new Mesh(new BoxGeometry());
  group.add(mesh);
  assert.equal(changes.changed(group), true);
  mesh.material.color.set('red');
  assert.equal(changes.changed(group), false);
  mesh.rotation.x = 1;
  assert.equal(changes.changed(group), true);
  assert.equal(changes.changed(group), false);
  mesh.visible = false;
  assert.equal(changes.changed(group), true);
  mesh.visible = true;
  assert.equal(changes.changed(group), true);
  mesh.geometry = new BoxGeometry();
  assert.equal(changes.changed(group), true);
  group.remove(mesh);
  assert.equal(changes.changed(group), true);
});

test('shadow resizes for new casters, including ones that arrive late, but not for motion', () => {
  const changes = new ShadowChanges();
  const group = new Group();
  changes.changed(group);
  assert.equal(changes.reshaped, false);
  const mesh = new Mesh(new BoxGeometry());
  group.add(mesh);
  changes.changed(group);
  assert.equal(changes.reshaped, true);
  group.rotation.y = 1;
  assert.equal(changes.changed(group), true);
  assert.equal(changes.reshaped, false);
  mesh.geometry = new BoxGeometry(2, 2, 2);
  changes.changed(group);
  assert.equal(changes.reshaped, true);
});

import { Texture } from 'three';
import { RasterSession } from '../packages/viewer-react/dist/profiles/viewer/loaders/RasterSession.js';
import { RetentionCache } from '../packages/viewer-react/dist/profiles/viewer/loaders/RetentionCache.js';
import { registerCaptureBarrier, snapshotCanvas, captureFrame } from '@hygp/viewer-react';

test('two views share raster work but own independent samplers and leases', async () => {
  const session = new RasterSession();
  const grid = {};
  let builds = 0;
  const load = (signal) => session.texture(grid, 'tile', signal, async () => {
    builds++;
    return { image: { width: 32, height: 32 } };
  }, ({ image }) => new Texture(image));
  const abort = new AbortController();
  const stale = load(abort.signal);
  const current = load();
  abort.abort();
  await assert.rejects(stale, /ABORTED/);
  const a = await current;
  const b = await load();
  assert.equal(builds, 1);
  assert.equal(a.map.image, b.map.image);
  a.map.offset.x = 1;
  assert.equal(b.map.offset.x, 0);
  assert.equal(session.stats().leases, 2);
  session.clear();
  a.map.dispose();
  assert.equal(session.stats().leases, 1);
  b.map.dispose();
  assert.equal(session.stats().leases, 0);
});

test('last cancellation skips obsolete rasterization', async () => {
  const session = new RasterSession();
  const abort = new AbortController();
  let ran = false;
  const pending = session.texture({}, 'tile', abort.signal, () => { ran = true; }, () => new Texture());
  abort.abort();
  await assert.rejects(pending);
  assert.equal(ran, false);
  assert.equal(session.stats().pending, 0);
});

test('byte and count budgets evict cold sources first', () => {
  const cache = new RetentionCache(3, (bytes) => bytes, 10);
  cache.set('a', 4);
  cache.set('b', 4);
  cache.get('a');
  cache.set('c', 4);
  assert.equal(cache.has('b'), false);
  assert.equal(cache.has('a'), true);
  cache.set('d', 1);
  cache.set('e', 1);
  assert.equal(cache.has('a'), false);
});

test('snapshots wait for ready pixels and force a render before readback', async () => {
  const source = { width: 85, height: 85, toDataURL() { return this.width; } };
  let ready = false;
  const remove = registerCaptureBarrier(source, {
    ready: () => ready, render: () => { source.width = 100; },
  });
  assert.equal(snapshotCanvas(source), null);
  ready = true;
  assert.equal(snapshotCanvas(source), 100);
  source.width = 85;
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  try {
    await captureFrame(source, 'download');
    assert.equal(source.width, 100);
  } finally {
    delete globalThis.document;
    remove();
  }
  source.width = 85;
  assert.equal(snapshotCanvas(source), 85);
});
