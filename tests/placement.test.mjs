import test from 'node:test';
import assert from 'node:assert/strict';
import { observable, autorun, runInAction } from 'mobx';
import { Texture } from 'three';
import { placementsFor } from '../packages/viewer-react/dist/profiles/viewer/state/PatternPlacementManager.js';
import { placeLiveMap } from '../packages/viewer-react/dist/profiles/viewer/components/Viewer/Canvas/patternMap.js';

test('a burst wakes the demand canvas once and applies the latest UV across both roots', () => {
  const slider = observable({ x: 0, scale: 1 });
  const grid = {};
  const productManager = { get textureManager() {
    return { selectedPattern: { grid, placement: {
      scale: slider.scale, translateX: slider.x, translateY: -0.2,
    } } };
  } };
  let applied = 0;
  const host = { designManager: { productManager }, events: { onPlacementApplied: () => applied++ } };
  const manager = placementsFor(host);
  assert.equal(placementsFor(host), manager);
  let renders = 0;
  const stop = autorun(() => { manager.source.get(); renders++; });
  const a = new Texture(), b = new Texture(), expected = new Texture();
  for (const map of [a, b, expected]) map.userData = { width: 800, height: 500, legacy: false };
  let wakes = 0;
  const unregister = manager.bind(a, 'DOG_COLLAR', () => {}, false);
  const detach = manager.bind(b, 'DOG_COLLAR', () => wakes++, true);
  manager.flush();
  wakes = applied = 0;
  const before = a.offset.clone();
  for (let i = 1; i <= 100; i++) runInAction(() => { slider.x = i / 100; slider.scale = 2.5; });
  assert.equal(renders, 1);
  assert.equal(wakes, 1);
  assert.deepEqual(a.offset, before);
  manager.flush();
  manager.flush();
  assert.equal(applied, 1);
  placeLiveMap(expected, productManager.textureManager.selectedPattern.placement, 'DOG_COLLAR');
  for (const map of [a, b]) {
    assert.deepEqual(map.offset, expected.offset);
    assert.deepEqual(map.repeat, expected.repeat);
    assert.equal(map.version, 0);
  }
  detach();
  runInAction(() => { slider.x = 0; });
  manager.flush();
  assert.notDeepEqual(a.offset, b.offset);
  unregister();
  stop();
  runInAction(() => { slider.x = 1; });
  manager.flush();
  assert.equal(wakes, 1);
  assert.equal(applied, 2);
});

test('handles multiple harness meshes, late binds, grid replacement and independent hosts', () => {
  const state = observable({ x: 0, source: 'one' });
  const productManager = { get textureManager() {
    return { selectedPattern: { pngImage: state.source,
      placement: { scale: 1.3, translateX: state.x, translateY: .1 } } };
  } };
  const host = { designManager: { productManager } };
  const manager = placementsFor(host);
  assert.notEqual(manager, placementsFor({ ...host }));
  const harness = () => {
    const map = new Texture();
    map.userData = { width: 512, height: 1024, legacy: true };
    return map;
  };
  let renders = 0;
  const stop = autorun(() => { manager.source.get(); renders++; });
  const a = harness(), b = harness(), expected = harness();
  const offA = manager.bind(a, 'HARNESS', () => {}, false);
  runInAction(() => { state.x = .6; });
  const offB = manager.bind(b, 'HARNESS', () => {}, false);
  manager.flush();
  placeLiveMap(expected, productManager.textureManager.selectedPattern.placement, 'HARNESS');
  assert.deepEqual(a.offset, expected.offset);
  assert.deepEqual(b.repeat, expected.repeat);
  assert.equal(renders, 1);
  runInAction(() => { state.source = 'two'; });
  assert.equal(renders, 2);
  offA(); offB(); stop();
});

test('obsolete thumbnail work stops before image decode', async () => {
  const { buildPreviewThumbnailFromStrip } = await import('@hygp/texture-engine/browser');
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(buildPreviewThumbnailFromStrip('synthetic', 100, 10, 0, controller.signal),
    { name: 'AbortError' });
});
