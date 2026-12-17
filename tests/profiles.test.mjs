import test from 'node:test';
import assert from 'node:assert/strict';
import { Texture, TextureLoader } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

const profile = (path) =>
  import('../packages/viewer-react/dist/profiles/' + path);

test('asset loaders share concurrent work and retry after a failure', async (t) => {
  const { CachedAssets } = await profile('end-user/loaders/CachedAssets.js');
  for (const [Loader, load, get, status] of [
    [TextureLoader, 'loadTexture', 'getTexture', 'getTextureStatus'],
    [HDRLoader, 'loadHdr', 'getHdr', 'getHdrStatus'],
    [GLTFLoader, 'loadModel', 'getModel', 'getModelStatus'],
  ]) {
    let calls = 0;
    t.mock.method(Loader.prototype, 'loadAsync', async () => {
      if (++calls === 1) throw Error('offline');
      return new Texture();
    });
    const url = '/synthetic/' + load;
    const failed = await Promise.all([
      CachedAssets[load](url),
      CachedAssets[load](url),
    ]);
    assert.equal(calls, 1, load);
    assert.ok(failed.every((r) => r.isError && !r.asset));
    assert.deepEqual(CachedAssets[status](url), {
      isError: true,
      isLoaded: false,
      isLoading: false,
    });

    const loaded = await Promise.all(
      Array.from({ length: 5 }, () => CachedAssets[load](url)),
    );
    assert.equal(calls, 2, load);
    assert.equal(new Set(loaded.map((r) => r.asset)).size, 1);
    assert.equal(CachedAssets[get](url), loaded[0].asset);
    assert.equal(CachedAssets[status](url).isError, false);
    await CachedAssets[load](url);
    assert.equal(calls, 2, load);
  }
});

test('blob textures stay out of the shared cache', async (t) => {
  const { CachedAssets } = await profile('end-user/loaders/CachedAssets.js');
  t.mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture());
  const [a, b] = await Promise.all([
    CachedAssets.loadTexture('blob:synthetic'),
    CachedAssets.loadTexture('blob:synthetic'),
  ]);
  assert.notEqual(a.asset, b.asset);
  assert.equal(CachedAssets.getTexture('blob:synthetic'), null);
});

// A raw TypeScript enum here breaks every Vite dev server.
test('catalogs expose their enums as plain JavaScript', async () => {
  const endUser = await profile('end-user/catalog.js');
  const designer = await profile('designer/catalog.js');
  assert.equal(endUser.ProductType.DOG_COLLAR, 'DOG_COLLAR');
  assert.equal(endUser.Feature.SIZE, 'SIZE');
  assert.equal(designer.ProductType.DOG_COLLAR, 'dogCollar');
});
