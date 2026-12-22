import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { JSDOM } from 'jsdom';
import { resolveEndUserTransform, resolveExplicitTransform } from '@hygp/texture-engine';
import { create3x3GridSVG, buildAdjustedCollarStripSVG } from '@hygp/texture-engine/browser';

const profile = (path) => import('../packages/viewer-react/dist/profiles/' + path);
const source = (path) =>
  readFileSync('packages/viewer-react/profiles/' + path, 'utf8');
const { window } = new JSDOM('');
globalThis.DOMParser = window.DOMParser;

test('a resize keeps the zoom level and frames the face that was fitted', async () => {
  const { fittedFace, keepZoom } = await profile('viewer/utils/refit.js');
  const size = { x: 4, y: 2, z: 1 };
  assert.deepEqual(fittedFace(size, 0, Math.PI / 2), [4, 2, 1]);
  assert.deepEqual(fittedFace(size, -Math.PI / 2, Math.PI / 2), [1, 2, 4]);
  assert.deepEqual(fittedFace(size, 0, 0), [4, 1, 2]);
  assert.equal(keepZoom(10, 10, 14), 14);
  assert.equal(keepZoom(8, 10, 20), 16);
});

test('guide planes exist only in the flat pattern scene, behind Viewer flatPattern', () => {
  const flat = source('viewer/components/Viewer/Canvas/FlatPatternScene.tsx');
  const webbing = flat.match(/const WEBBING_MESH_NAMES = (\[[^\]]*\]);/)[1];
  const guides = flat.match(/const GUIDE_MATERIALS: Record<string, string> = \{([^}]*)\}/)[1];
  const guideNames = [...guides.matchAll(/(\w+):/g)].map((m) => m[1]);
  assert.deepEqual(JSON.parse(webbing.replaceAll("'", '"')), ['Red', 'Yellow', 'Green']);
  assert.deepEqual(guideNames, ['greenplane', 'yellowplane', 'redplane']);
  assert.match(flat, /child\.name === 'greenplane'\) child\.visible = showGuide/);

  const scene = source('viewer/scene.tsx');
  assert.match(scene, /<FlatPatternScene showGuide=\{showGuide\} \/>/);

  const viewer = source('viewer/Viewer.tsx');
  assert.match(viewer, /flatPattern = null,/);
  assert.match(viewer, /const flat = flatPattern !== null;/);
  assert.match(viewer, /showGuide=\{flatPattern\.showGuide \?\? false\}/);

  // No other file under the viewer profile names the guide planes.
  for (const file of walk('packages/viewer-react/profiles/viewer')) {
    if (file.endsWith('FlatPatternScene.tsx')) continue;
    const code = readFileSync(file, 'utf8');
    assert.doesNotMatch(code, /greenplane|yellowplane|redplane/, relative('.', file));
  }
});

test('every viewer feature is off by default', async () => {
  const { DEFAULT_VIEWER_OPTIONS } = await profile('viewer/state/design3d/viewerOptions.js');
  assert.deepEqual(Object.keys(DEFAULT_VIEWER_OPTIONS).sort(), [
    'handHint',
    'introRotation',
    'leashPreview',
    'sizeGuide',
    'webbingText',
  ]);
  for (const [key, value] of Object.entries(DEFAULT_VIEWER_OPTIONS)) {
    assert.equal(value, false, key);
  }
});

test('core viewer graph has no fabric or buckle-svg imports', () => {
  const roots = [
    'packages/viewer-react/profiles/viewer/index.ts',
    'packages/viewer-react/profiles/viewer/Viewer.tsx',
    'packages/viewer-react/profiles/viewer/pattern/index.ts',
    'packages/viewer-react/profiles/viewer/collar/StaticCollar.tsx',
  ];
  const seen = new Set();
  const packages = new Set();
  const queue = [...roots];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of importsOf(file)) {
      if (spec.startsWith('.')) {
        const target = resolveModule(join(dirname(file), spec));
        assert.ok(target, `${spec} from ${file}`);
        queue.push(target);
      } else {
        packages.add(spec);
      }
    }
  }
  assert.ok(seen.size > 10, 'walk reached the viewer modules');
  for (const file of seen) {
    assert.doesNotMatch(
      relative('.', file).replaceAll('\\', '/'),
      /profiles\/viewer\/engraving\//,
      'engraving must stay out of the core graph',
    );
  }
  for (const spec of packages) {
    assert.ok(
      !/^fabric(\/|$)/.test(spec) && !/^@hygp\/buckle-svg(\/|$)/.test(spec),
      spec,
    );
  }
});

test('explicit placement equals the dataX result, including clamped scales', () => {
  const cases = [
    { productKey: 'DOG_COLLAR', key: 'collar', legacy: false },
    { productKey: 'HARNESS', key: 'harness', legacy: true },
    { productKey: 'BANDANA', key: 'bandana', legacy: true },
  ];
  for (const c of cases) {
    for (const scale of [0.001, 1, 1.005, 2, 2.5, 7]) {
      const placement = { scale, translateX: 0.1, translateY: -0.2 };
      const dataX = JSON.stringify({ [c.key]: [{ size: 'LG', ...placement }] });
      assert.deepEqual(
        resolveExplicitTransform(placement, c.legacy),
        resolveEndUserTransform({
          dataX,
          productKey: c.productKey,
          currentSize: 'Large',
          ...(c.legacy
            ? c.key === 'harness'
              ? { useLegacyHarnessTransform: true }
              : { useLegacyBandanaTransform: true }
            : {}),
        }),
        `${c.productKey} scale ${scale}`,
      );
    }
  }
});

test('explicit placement clamps scale to 2, keeps translate, and matches dataX', () => {
  const cases = [
    { productKey: 'DOG_COLLAR', key: 'collar', legacy: false, flags: {} },
    {
      productKey: 'HARNESS',
      key: 'harness',
      legacy: true,
      flags: { useLegacyHarnessTransform: true },
    },
    {
      productKey: 'BANDANA',
      key: 'bandana',
      legacy: true,
      flags: { useLegacyBandanaTransform: true },
    },
  ];
  for (const c of cases) {
    const expectedScale = { 1: c.legacy ? 1 : 1.005, 2.5: 2 };
    for (const scale of [1, 2.5]) {
      const placement = { scale, translateX: 0.25, translateY: -0.5 };
      const explicit = resolveExplicitTransform(placement, c.legacy);
      assert.equal(explicit.textureScale, expectedScale[scale], `${c.productKey} scale ${scale}`);
      assert.equal(explicit.translateX, 0.25, c.productKey);
      assert.equal(explicit.translateY, -0.5, c.productKey);
      const dataX = JSON.stringify({ [c.key]: [{ size: 'LG', ...placement }] });
      assert.deepEqual(
        explicit,
        resolveEndUserTransform({ dataX, productKey: c.productKey, currentSize: 'Large', ...c.flags }),
        `${c.productKey} scale ${scale} matches dataX`,
      );
    }
  }
});

test('load tracker reports each kind once per change', async () => {
  const { createLoadTracker } = await profile('viewer/state/loadTracker.js');
  const log = [];
  const tracker = createLoadTracker((kind, done) => log.push([kind, done]));

  // Overlapping loads: false on the first begin only, true after the last end.
  const a = tracker.begin('hdr');
  const b = tracker.begin('hdr');
  assert.deepEqual(log, [['hdr', false]]);
  a();
  a();
  assert.equal(tracker.pendingCount('hdr'), 1, 'double end removes one count');
  assert.deepEqual(log, [['hdr', false]]);
  b();
  assert.deepEqual(log, [['hdr', false], ['hdr', true]]);

  // settle reports idle kinds true once; hdr is already true and is not repeated.
  tracker.settle();
  assert.deepEqual(log.slice(2), [
    ['glb', true],
    ['materialHdr', true],
    ['materials', true],
  ]);
  tracker.settle();
  assert.equal(log.length, 5);

  // StrictMode runs begin and end twice: the final state is true.
  const strict1 = tracker.begin('glb');
  strict1();
  const strict2 = tracker.begin('glb');
  strict2();
  assert.deepEqual(log.slice(5), [
    ['glb', false],
    ['glb', true],
    ['glb', false],
    ['glb', true],
  ]);
});

test('load tracker abort ends every kind and ignores late ends', async () => {
  const { createLoadTracker } = await profile('viewer/state/loadTracker.js');
  const log = [];
  const tracker = createLoadTracker((kind, done) => log.push([kind, done]), ['glb', 'materials']);
  const endMaterials = tracker.begin('materials');
  const endGlb = tracker.begin('glb');
  tracker.abort();
  assert.equal(tracker.pendingCount('materials'), 0);
  endMaterials();
  endGlb();
  assert.deepEqual(log, [
    ['materials', false],
    ['glb', false],
    ['glb', true],
    ['materials', true],
  ]);
});

// Lets queued promise callbacks run before the next assertion.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('pattern session applies only the newest grid and releases each lease once', async () => {
  const { PatternSession } = await profile('viewer/pattern/session.js');
  const pending = new Map();
  const grid = (url) => ({
    svgString: '<svg/>',
    dataUrl: 'blob:' + url,
    width: 1,
    height: 1,
    oWidth: 1,
    oHeight: 1,
  });
  const session = new PatternSession({
    processImage: (url) =>
      new Promise((resolve, reject) =>
        pending.set(url, { ok: () => resolve(grid(url)), fail: () => reject(Error('decode')) }),
      ),
  });
  const finish = async (url, ok = true) => {
    // The cache calls processImage after its own async step.
    await flush();
    if (ok) pending.get(url).ok();
    else pending.get(url).fail();
    await flush();
  };
  const leases = () => session.gridCache.stats().leases;

  // Stale load: the newer load applies first, the older one resolves after it.
  const a = session.load('synthetic://a', 'v1', () => true);
  const b = session.load('synthetic://b', 'v1', () => true);
  await finish('synthetic://b');
  assert.equal(await b, true);
  assert.equal(session.grid.dataUrl, 'blob:synthetic://b');
  await finish('synthetic://a');
  assert.equal(await a, false, 'superseded load does not apply');
  assert.equal(session.grid.dataUrl, 'blob:synthetic://b', 'current grid kept');
  assert.equal(leases(), 1, 'superseded lease released');

  // Clear while pending: the pending load never replaces the empty session.
  const c = session.load('synthetic://c', 'v1', () => true);
  session.clear();
  await finish('synthetic://c');
  assert.equal(await c, false);
  assert.equal(session.grid, null);
  assert.equal(session.hasPattern, false);
  assert.equal(leases(), 0);

  // The caller's current() check still rejects a load.
  const d = session.load('synthetic://d', 'v1', () => false);
  await finish('synthetic://d');
  assert.equal(await d, false);
  assert.equal(session.grid, null);

  // A failed image leaves the grid null and warns without details.
  const warnings = [];
  const warn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const f = session.load('synthetic://f', 'v1', () => true);
    await finish('synthetic://f', false);
    assert.equal(await f, true);
  } finally {
    console.warn = warn;
  }
  assert.equal(session.grid, null);
  assert.deepEqual(warnings, ['Unable to prepare the selected pattern']);

  // Reloading the same version re-leases the entry; clear releases it exactly once.
  const g1 = session.load('synthetic://g', 'v1', () => true);
  await finish('synthetic://g');
  await g1;
  const g2 = session.load('synthetic://g', 'v1', () => true);
  await flush();
  assert.equal(await g2, true);
  assert.equal(leases(), 1);
  session.clear();
  session.clear();
  assert.equal(leases(), 0);

  // A null url clears the session and resolves true.
  const h = session.load('synthetic://h', 'v1', () => true);
  await finish('synthetic://h');
  await h;
  assert.notEqual(session.grid, null);
  assert.equal(await session.load(null, 'v1', () => true), true);
  assert.equal(session.grid, null);
  assert.equal(leases(), 0);
});

test('a live placement moves the sampler to the same crop as a rebuilt map', async () => {
  const { placeLiveMap } = await profile('viewer/components/Viewer/Canvas/patternMap.js');
  const { collarStripCrop, computeUV, endUserScale } = await import('@hygp/texture-engine');
  const { Texture } = await import('three');
  const size = { width: 800, height: 500 };
  const map = new Texture();
  map.userData = { ...size, legacy: false };
  const version = map.version;
  for (const scale of [0.36, 1, 1.7, 2.5]) {
    const placement = { scale, translateX: -0.3, translateY: 0.4 };
    placeLiveMap(map, placement, 'DOG_COLLAR');
    const crop = collarStripCrop(size.width, size.height, { ...placement, scale: endUserScale(scale) });
    const mod = (n) => n - Math.floor(n);
    for (const v of [0, 0.5, 1]) {
      const u = 0.37;
      assert.ok(Math.abs(mod(map.offset.x + u * map.repeat.x) - mod((crop.sx + u * crop.sh) / size.width)) < 1e-9);
      assert.ok(Math.abs(mod(map.offset.y + v * map.repeat.y) - mod((crop.sy + v * crop.sh) / size.height)) < 1e-9);
    }
  }
  map.userData = { ...size, legacy: true };
  placeLiveMap(map, { scale: 1.5, translateX: 0.6, translateY: -0.6 }, 'HARNESS');
  const uv = computeUV(size, 1.5, 0.6, -0.6, true);
  assert.deepEqual([map.repeat.x, map.repeat.y], uv.repeat);
  assert.deepEqual([map.offset.x, map.offset.y], uv.offset);
  assert.equal(map.version, version, 'no texture upload');
});

test('collar strip SVG matches the pre-SDK output fixture', async () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/collar-strip.json', 'utf8'));
  const { input, output } = fixture;
  const grid = create3x3GridSVG(input.image, input.width, input.height);
  assert.deepEqual(
    buildAdjustedCollarStripSVG(grid, input.unitCenterX, input.unitCenterY, input.unitCropHeight),
    output,
  );
});

function importsOf(file) {
  const code = readFileSync(file, 'utf8');
  const specs = [];
  for (const m of code.matchAll(/\b(?:import|export)\b[^;'"`]*?\bfrom\s*['"]([^'"]+)['"]/g))
    specs.push(m[1]);
  for (const m of code.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) specs.push(m[1]);
  for (const m of code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) specs.push(m[1]);
  return specs;
}

function resolveModule(base) {
  for (const candidate of [
    base + '.ts',
    base + '.tsx',
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
    base,
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile())
      return candidate.replaceAll('\\', '/');
  }
  return null;
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

test('a model is found by URL in every variant slot', async () => {
  const { MeshManager } = await profile('viewer/state/design3d/managers/MeshManager.js');
  const { ProductType } = await profile('viewer/catalog.js');
  const THREE = await import('three');
  const manager = new MeshManager({
    designManager: { productManager: { productId: ProductType.CAT_COLLAR } },
  });
  for (const variant of ['DEFAULT', 'PLASTIC', 'BREAKAWAY']) {
    const group = new THREE.Group();
    manager.setMeshGroup(`${variant}.glb`, group, variant);
    assert.equal(manager.getMeshGroup(`${variant}.glb`)?.uuid, group.uuid, variant);
  }
  assert.equal(manager.getMeshGroup('missing.glb'), undefined);
});
