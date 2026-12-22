import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { BufferGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Texture } from 'three';
import {
  planTexture,
  computeUV,
  endUserScale,
  resolveCollarStripPlacement,
  EndUserSizes,
} from '@hygp/texture-engine';
import {
  create3x3GridSVG,
  buildCroppedSVG,
  buildAdjustedCollarStripSVG,
} from '@hygp/texture-engine/browser';
import { generateArtworkSet } from '@hygp/buckle-svg/browser';
import { generateEngravingSvg } from '@hygp/buckle-svg';
import { AssetCache } from '@hygp/asset-cache';
import { validateCollarBinding } from '@hygp/viewer-react/collar';
import { captureFrame } from '@hygp/viewer-react';

const require = createRequire(import.meta.url);
const { window } = new JSDOM('');
globalThis.DOMParser = window.DOMParser;

test('standalone imports and client directive', () => {
  assert.match(
    readFileSync('packages/viewer-react/dist/index.js', 'utf8'),
    /^'use client'/,
  );
  for (const name of [
    'texture-engine',
    'asset-cache',
    'buckle-svg',
    'viewer-react',
  ]) {
    const dir = 'packages/' + name + '/dist/';
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
      for (const [, dep] of readFileSync(dir + file, 'utf8').matchAll(
        /from ["']([^"']+)["']/g,
      )) {
        if (name === 'buckle-svg' && file === 'fabric.js' && dep === 'fabric')
          continue;
        if (!dep.startsWith('.'))
          assert.ok(
            name === 'viewer-react' &&
              /^(react|three|@react-three\/fiber)(\/|$)/.test(dep),
            dep,
          );
      }
    }
  }
});
test('placement, size aliases and end-user scale', () => {
  assert.deepEqual(
    resolveCollarStripPlacement(
      {
        collar: [
          { size: 'MN', scale: 0.7 },
          { size: 'MW', scale: 0.9 },
        ],
      },
      'Medium Wide',
    ),
    { scale: 0.9, translateX: 0, translateY: 0 },
  );
  assert.equal(
    EndUserSizes.resolveClampedSizeEntry(
      [{ size: 'XS', scale: 4 }],
      'Extra Small',
    ).scale,
    2,
  );
  assert.equal(endUserScale(1), 1.005);
  assert.equal(endUserScale(1, true), 1);
  assert.deepEqual(computeUV({ width: 120, height: 60 }, 0.5, 3, -3, true), {
    repeat: [0.5, 1],
    offset: [0.5, -0.5],
  });
});
test('tile, negative wrap, explicit strip and repeat', () => {
  const input = {
    width: 100,
    height: 80,
    placement: {
      scale: 0.5,
      translateX: 0.2,
      translateY: -0.5,
      heightRepeat: 2,
    },
    sourceKind: 'tile',
    output: 'portal-cell',
  };
  assert.deepEqual(planTexture(input).crop, {
    sw: 100,
    sh: 80,
    sx: 110,
    sy: 60,
  });
  input.sourceKind = 'auto-portal';
  input.width = 200;
  assert.equal(planTexture(input).crop.sx, 200);
  input.placement.translateY = -2;
  assert.equal(planTexture(input).kind, 'original');
  assert.equal(planTexture({ ...input, width: 199 }).kind, 'draw');
  assert.throws(() => planTexture({ ...input, height: 0 }));
});
test('immutable nine-cell crop and strip', () => {
  const grid = create3x3GridSVG('data:image/png;base64,AA==', 100, 80);
  assert.equal(grid.svgDoc.querySelectorAll('image').length, 9);
  const crop = buildCroppedSVG(grid, 0.2, -0.5, 0.5, 2);
  assert.match(crop.svg, /viewBox="110 60 100 80"/);
  assert.equal(buildAdjustedCollarStripSVG(grid, 0, 0, 2).width, 800);
  assert.equal(grid.svgDoc.documentElement.hasAttribute('viewBox'), false);
});
test('artwork dimensions, original origin and unsafe markup', () => {
  const xml =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 2 30 12"><path d="M0 0"/></svg>';
  const set = generateArtworkSet(xml);
  for (const w of [15, 20, 25, 30]) {
    const root = new DOMParser().parseFromString(
      set[w],
      'image/svg+xml',
    ).documentElement;
    assert.equal(root.getAttribute('height'), w * 0.4 + 'mm');
    assert.equal(root.getAttribute('viewBox'), '-5 2 30 12');
  }
  for (const content of [
    '<script/>',
    '<use href="#a"/>',
    '<path onload="x"/>',
    '<path fill="url(https://invalid)"/>',
    '<foreignObject/>',
  ])
    assert.throws(() =>
      generateArtworkSet(xml.replace('<path', content + '<path')),
    );
  assert.throws(() => generateArtworkSet('<!DOCTYPE svg>' + xml));
});
test('Lambda CommonJS and ESM, blank, cat and XML', () => {
  const input = { line3: '<A&>', sizeName: 'SM', productType: 'CAT_COLLAR' };
  const svg = generateEngravingSvg(input);
  assert.equal(svg, require('@hygp/buckle-svg').generateEngravingSvg(input));
  assert.match(svg, /2800 2200/);
  assert.match(svg, /&lt;A&amp;&gt;/);
  assert.equal(generateEngravingSvg({}), null);
});
test('cache coalesces 20 calls, isolates cancellation and defers disposal', async () => {
  let loads = 0,
    disposed = 0;
  const cache = new AssetCache(
    async () => ++loads,
    () => disposed++,
    () => 1,
  );
  const a = new AbortController();
  const work = Array.from({ length: 20 }, (_, i) =>
    cache.acquire({ url: 'x' }, i === 0 ? a.signal : undefined),
  );
  a.abort();
  await assert.rejects(work[0]);
  const leases = await Promise.all(work.slice(1));
  assert.equal(loads, 1);
  cache.clearCache();
  assert.equal(disposed, 0);
  const next = await cache.acquire({ url: 'x' });
  assert.equal(next.value, 2);
  for (const l of leases) {
    l.release();
    l.release();
  }
  assert.equal(disposed, 1);
  next.release();
  cache.dispose();
  assert.equal(disposed, 2);
  assert.equal(cache.stats().leases, 0);
});
test('retry, clear in flight and byte limit', async () => {
  let n = 0;
  const disposed = [];
  const cache = new AssetCache(
    async () => {
      if (!n++) throw Error('first');
      return n;
    },
    (v) => disposed.push(v),
    () => 5,
    1,
  );
  await assert.rejects(cache.acquire({ url: 'a' }));
  const pending = cache.acquire({ url: 'a' });
  cache.clearCache();
  await assert.rejects(pending);
  const l = await cache.acquire({ url: 'a' });
  l.release();
  assert.deepEqual(disposed, [2, 3]);
});
test('collar rejects missing, duplicate, UV-less or array-material parts', () => {
  const part = (name, geometry = new PlaneGeometry(), material) => {
    const m = new Mesh(geometry, material);
    m.name = name;
    return m;
  };
  const build = (...parts) => {
    const root = new Group();
    root.add(...parts);
    return root;
  };
  assert.throws(() => validateCollarBinding(build()), /Missing required collar binding/);
  assert.throws(() => validateCollarBinding(build(part('Web'))), /Missing required collar binding/);
  assert.throws(
    () => validateCollarBinding(build(part('Web'), part('Web'), part('Buckle'))),
    /Ambiguous collar part Web/,
  );
  assert.throws(
    () => validateCollarBinding(build(part('Web', new PlaneGeometry(), [new MeshBasicMaterial()]), part('Buckle'))),
    /Ambiguous collar part Web/,
  );
  assert.throws(
    () => validateCollarBinding(build(part('Web', new BufferGeometry()), part('Buckle'))),
    /Missing Web UV/,
  );
  validateCollarBinding(build(part('Web'), part('Buckle'), part('Plane')));
});

test('Designer embeds one source and nine references', () => {
  const grid = create3x3GridSVG(
    'data:image/png;base64,AA==',
    100,
    80,
    '',
    'references',
  );
  assert.equal(grid.svgDoc.querySelectorAll('use').length, 9);
  assert.equal(grid.svgDoc.querySelectorAll('image').length, 1);
  assert.equal(buildCroppedSVG(grid, 0.2, -0.5, 0.5, 2).height, 80);
});

test('end-user adapter distinguishes legacy meshes, identity and missing size', async () => {
  const { resolveEndUserTransform: resolve } =
    await import('@hygp/texture-engine');
  assert.equal(resolve({ dataX: '[]' }), null);
  const args = {
    dataX: '{"collar":[{"size":"LG","scale":1}]}',
    productKey: 'DOG_COLLAR',
    currentSize: 'Large',
  };
  assert.equal(resolve(args).textureScale, 1.005);
  assert.equal(
    resolve({ ...args, useLegacyBandanaTransform: true }).useLegacyUvTransform,
    true,
  );
});
test('explicit placement equals dataX placement', async () => {
  const {
    resolveEndUserTransform: resolve,
    resolveExplicitTransform: explicit,
  } = await import('@hygp/texture-engine');
  const scales = [0.001, 0.01, 0.5, 1, 1.0000001, 1.5, 2, 2.0001, 7];
  const cases = [
    { productKey: 'DOG_COLLAR', currentSize: 'Large', size: 'LG', key: 'collar', legacy: {} },
    { productKey: 'CAT_COLLAR', currentSize: 'Large', size: 'LG', key: 'collar', legacy: {} },
    {
      productKey: 'HARNESS',
      currentSize: 'Large',
      size: 'LG',
      key: 'harness',
      legacy: { useLegacyHarnessTransform: true },
    },
    {
      productKey: 'BANDANA',
      currentSize: 'Large',
      size: 'LG',
      key: 'bandana',
      legacy: { useLegacyBandanaTransform: true },
    },
  ];
  for (const c of cases) {
    for (const scale of scales) {
      const placement = { scale, translateX: 0.1, translateY: -0.2 };
      const dataX = JSON.stringify({
        [c.key]: [{ size: c.size, ...placement }],
      });
      const legacy = Boolean(c.legacy.useLegacyHarnessTransform || c.legacy.useLegacyBandanaTransform);
      assert.deepEqual(
        explicit(placement, legacy),
        resolve({
          dataX,
          productKey: c.productKey,
          currentSize: c.currentSize,
          ...c.legacy,
        }),
        `${c.productKey} scale ${scale}`,
      );
    }
  }
  for (const bad of [NaN, Infinity, -Infinity]) {
    assert.throws(
      () => explicit({ scale: bad, translateX: 0, translateY: 0 }),
      { name: 'RangeError', message: 'Invalid placement' },
    );
    assert.throws(
      () => explicit({ scale: 1, translateX: bad, translateY: 0 }, true),
      { name: 'RangeError', message: 'Invalid placement' },
    );
    assert.throws(
      () => explicit({ scale: 1, translateX: 0, translateY: bad }),
      { name: 'RangeError', message: 'Invalid placement' },
    );
  }
});

test('hardware profiles preserve leash and breakaway assignments', async () => {
  const { hardwareFinish } = await import('@hygp/viewer-react');
  assert.equal(hardwareFinish('Buckle', 'BREAKAWAY'), null);
  assert.equal(hardwareFinish('Cat_Buckle', 'BREAKAWAY'), 'breakaway');
  assert.equal(hardwareFinish('Tri_Glide', 'BREAKAWAY'), 'metal');
  assert.equal(hardwareFinish('D_Ring', 'PLASTIC'), 'metal');
  assert.equal(hardwareFinish('Buckle', 'PLASTIC'), 'plastic');
});

test('Fabric and Sharp share slots, including intentional blank lines', async () => {
  const { webpDimensions, extractLines, engravingSlots } =
    await import('@hygp/buckle-svg');
  assert.equal(
    webpDimensions({ sizeName: 'LG', productType: 'CAT_COLLAR' }).mappedSize,
    'SM',
  );
  assert.equal(extractLines({ line1: 'one', line3: 'three' }).length, 3);
  assert.deepEqual(engravingSlots(1, 1000, 40), [{ top: 160, height: 700 }]);
  assert.deepEqual(engravingSlots(3, 1000, 40), [
    { top: 0, height: 600 },
    { top: 620, height: 180 },
    { top: 820, height: 180 },
  ]);
  const { FabricCanvasService } = await import('@hygp/buckle-svg/fabric');
  assert.ok(new FabricCanvasService());
});
test('sampler settings and engraving dimensions', async () => {
  const { patternMap, engravingDimensions } =
    await import('@hygp/viewer-react');
  const map = patternMap({
    image: { width: 100, height: 80 },
    uv: { repeat: [0.8, 1], offset: [0, 0] },
    centered: false,
    mipmaps: false,
  });
  assert.equal(map.flipY, false);
  assert.equal(map.generateMipmaps, false);
  assert.equal(map.repeat.x, 0.8);
  const mesh = new Mesh(new PlaneGeometry(3, 2));
  mesh.name = 'Web';
  assert.deepEqual(engravingDimensions(mesh, { width: 1, height: 1 }), {
    width: 120,
    height: 80,
  });
});

test('Designer placement matches saved sizes and edits linked sizes', async () => {
  const {
    matchPatternScaleItem: match,
    editPatternDataX,
    isPatternScaleItemModified,
  } = await import('@hygp/texture-engine');
  const row = (size, scale) => ({ size, scale, translateX: 0.1, translateY: -0.2 });
  const dataX = {
    collar: [row('Small', 0.6)],
    harness: [row('Medium Narrow', 0.75), row('Custom', 0.3)],
  };
  assert.equal(match(dataX, 'dogCollar', 'SM').scale, 0.6);
  assert.equal(match([row('Small', 0.4)], 'bandana', 'Small').scale, 0.4);
  // Only harness treats Medium and Medium Narrow as the same size.
  assert.equal(match(dataX, 'harness', 'Medium').scale, 0.75);
  assert.equal(
    match({ collar: [row('Medium Narrow', 0.75)] }, 'dogCollar', 'Medium').scale,
    1,
  );
  assert.deepEqual(match(null, 'bandana', 'Large'), {
    size: 'Large',
    scale: 1,
    translateX: 0,
    translateY: 0,
  });

  const placement = { scale: 0.5, translateX: 0, translateY: 0 };
  const edit = editPatternDataX(
    dataX,
    'harness',
    'Medium',
    placement,
    (size) => size === 'Custom',
  );
  assert.deepEqual(edit.activeItem, { size: 'Medium Narrow', ...placement });
  assert.deepEqual(
    edit.dataX.harness.map((r) => r.scale),
    [0.5, 0.5],
  );
  assert.deepEqual(edit.dataX.collar, dataX.collar);
  assert.equal(edit.dataX.bandana.length, 7);
  assert.equal(dataX.harness[0].scale, 0.75);
  assert.ok(isPatternScaleItemModified(dataX.harness[0], edit.activeItem));
  // Legacy arrays become the collar list. Other products start from defaults.
  const legacy = editPatternDataX([row('Odd', 0.2)], 'dogCollar', 'Huge', placement, () => false);
  assert.equal(legacy.dataX.collar.length, 9);
  assert.equal(legacy.activeItem.size, 'Huge');
});
test('square strip crops and their inverse', async () => {
  const {
    getSquareCropAreaFromCropPoint: crop,
    cropPointFromCroppedAreaPixels: point,
  } = await import('@hygp/texture-engine');
  const square = (x, y, side) => ({ x, y, width: side, height: side });
  assert.deepEqual(crop(1000, 100, 0), square(450, 0, 100));
  assert.deepEqual(crop(1000, 100, 1), square(900, 0, 100));
  assert.deepEqual(crop(1000, 100, -1), square(0, 0, 100));
  assert.deepEqual(crop(200, 200, 0.5), square(0, 0, 200));
  assert.deepEqual(crop(80, 400, 0), square(0, 160, 80));
  for (const [w, h] of [[1200, 90], [90, 1200]])
    assert.ok(Math.abs(point(w, h, crop(w, h, 0.35)) - 0.35) < 1e-9);
  assert.equal(point(50, 50, square(0, 0, 50)), 0);
});
test('product image trims transparent pixels and keeps harness framing', async () => {
  const { opaqueBounds, productImagePlacement } =
    await import('@hygp/viewer-react');
  const pixels = new Uint8ClampedArray(5 * 4 * 4);
  assert.equal(opaqueBounds(pixels, 5, 4), null);
  for (const [x, y] of [[1, 2], [3, 1]]) pixels[(y * 5 + x) * 4 + 3] = 1;
  assert.deepEqual(opaqueBounds(pixels, 5, 4), { x: 1, y: 1, width: 3, height: 2 });
  assert.deepEqual(productImagePlacement(2), { x: 200, y: 600, width: 1600, height: 800 });
  assert.deepEqual(productImagePlacement(1, true), {
    x: 400,
    y: 800 / 1.2,
    width: 1200,
    height: 1200,
  });
});
test('Designer slider keeps its saved scale units', async () => {
  const { sliderFromScale, storedScaleFromSlider, liveScaleFromSlider } =
    await import('@hygp/texture-engine');
  assert.equal(sliderFromScale(0.7), 30.3);
  assert.equal(sliderFromScale(1.2), -20.2);
  assert.equal(storedScaleFromSlider(50.5), 0.5);
  assert.equal(liveScaleFromSlider(0), 1);
  // Half-up on the decimal digits, matching values already saved.
  assert.equal(sliderFromScale(0.1265), 88.223);
  assert.equal(sliderFromScale(0.0085), 100.142);
  assert.equal(sliderFromScale(1), 0);
  assert.ok(Number.isNaN(sliderFromScale(undefined)));
  for (let i = 1; i <= 200; i++) {
    const scale = i / 100;
    const slider = sliderFromScale(scale);
    assert.equal(storedScaleFromSlider(slider), scale);
    assert.ok(Math.abs(liveScaleFromSlider(slider) - scale) < 1e-5);
  }
});

test('flat collar continues the center crop past both edges without restarting it', async () => {
  const { flatCollarUV, collarStripCrop } = await import('@hygp/texture-engine');
  const tile = { width: 800, height: 500 };
  for (const scale of [0.36, 1.005, 1.7, 2]) {
    const placement = { scale, translateX: -0.3, translateY: 0.4 };
    const crop = collarStripCrop(tile.width, tile.height, placement);
    const { repeat, offset } = flatCollarUV(tile, placement);
    // A diagonal row of pennants changes phase with height. A cropped sampler
    // jumps back to the top at v=1 instead of continuing into the next row.
    const mod = (n) => n - Math.floor(n);
    for (const v of [-0.4, -0.001, 0, 0.5, 0.999, 1, 1.001, 1.4]) {
      const u = 0.37;
      const x = mod(offset[0] + u * repeat[0]);
      const y = mod(offset[1] + v * repeat[1]);
      assert.ok(Math.abs(x - mod((crop.sx + u * crop.sh) / tile.width)) < 1e-9);
      assert.ok(Math.abs(y - mod((crop.sy + v * crop.sh) / tile.height)) < 1e-9);
    }
  }
});

test('end user harness preview eases pitch home without losing yaw', async () => {
  const { ProductType } = await import('../packages/viewer-react/dist/profiles/viewer/catalog.js');
  const { ModelRotationManager } = await import('../packages/viewer-react/dist/profiles/viewer/state/design3d/managers/ModelRotationManager.js');
  const { PerspectiveCamera } = await import('three');
  for (const hz of [60, 120]) {
    for (const endUserHarnessPreview of [true, false]) {
      const manager = new ModelRotationManager({
        designManager: { productManager: { productId: ProductType.HARNESS, activeFeature: null } },
        design3DManager: {
          viewerOptions: { endUserHarnessPreview },
          cameraManager: { setIsUserControlling() {} },
        },
      });
      const camera = new PerspectiveCamera();
      camera.position.z = 5;
      manager.attachModel(new Group(), new Group());
      manager.isDragging = true;
      manager.targetPitch = .5;
      manager.targetYaw = 1;
      for (let frame = 0; frame < hz / 20; frame++) manager.update(1 / hz, camera, null);
      const response = 1 - Math.exp(-(endUserHarnessPreview ? 12 : 24) / 20);
      assert.ok(Math.abs(manager.pitch - response / 2) < 1e-8, 'pitch drag response');
      assert.ok(Math.abs(manager.yaw - response) < 1e-8, 'yaw drag response');
      manager.endDrag(true);
      manager.update(1 / hz, camera, null);
      if (endUserHarnessPreview) {
        assert.ok(Math.abs(manager.pitch - response / 2 * Math.exp(-6 / hz)) < 1e-8);
      }
      for (let frame = 0; frame < hz * 2; frame++) manager.update(1 / hz, camera, null);
      assert.equal(manager.pitch, endUserHarnessPreview ? 0 : .5);
      assert.equal(manager.yaw, 1);
    }
  }
});
