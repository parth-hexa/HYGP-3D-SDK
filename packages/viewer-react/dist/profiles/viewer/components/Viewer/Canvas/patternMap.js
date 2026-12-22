// Immutable raster data is shared. Every caller owns a separate sampler.
import { RasterSession } from '../../../loaders/RasterSession.js';
import { computeUV, flatCollarUV, resolveEndUserTransform, resolveExplicitTransform, } from '@hygp/texture-engine';
import { buildCroppedSVG, gridFromImage, rasterizeGrid, renderPattern, } from '@hygp/texture-engine/browser';
import { patternMap } from '@hygp/viewer-react';
import { CachedAssets } from '../../../loaders/CachedAssets.js';
/** An explicit placement wins over dataX. Null when dataX has no usable row. */
export function resolvePatternTransform(request) {
    const { placement, useLegacyBandanaTransform, useLegacyHarnessTransform } = request;
    if (placement) {
        return resolveExplicitTransform(placement, Boolean(useLegacyHarnessTransform || useLegacyBandanaTransform));
    }
    return resolveEndUserTransform({
        dataX: request.dataX,
        currentSize: request.currentSize,
        productKey: request.productKey,
        useLegacyBandanaTransform,
        useLegacyHarnessTransform,
    });
}
async function loadStripGrid(texturePath) {
    if (!texturePath)
        throw Error('Pattern image unavailable');
    const path = texturePath;
    return CachedAssets.loadGridSvgData(path, async () => {
        const source = CachedAssets.getTexture(path) ?? (await CachedAssets.loadTexture(path)).asset;
        if (!source)
            throw Error('Pattern image unavailable');
        return gridFromImage(source.image, path);
    });
}
/** The flat view owns its sampler. Never mutate a cached 3D strip on slider edits. */
export async function loadFlatTile(grid, texturePath, maxEdge, signal, session = new RasterSession()) {
    const source = grid ?? (await loadStripGrid(texturePath));
    return session.texture(source, 'tile:' + maxEdge, signal, async (shared) => {
        const tile = buildCroppedSVG(source, 0, 0, 1);
        const image = await rasterizeGrid(tile.svg, tile.height, maxEdge, shared);
        return { image, width: tile.width, height: tile.height };
    }, ({ image }) => patternMap({
        image,
        uv: { repeat: [1, 1], offset: [0, 0] },
        centered: false,
        mipmaps: true,
    }));
}
/**
 * Map for a placement that changes live. It is built once per source and then
 * moved by placeLiveMap. The caller owns it.
 */
export async function loadLiveMap({ signal, session, grid, texturePath, legacy, productKey, rasterHeight, maxEdge, }) {
    if (!legacy) {
        const { map, width, height } = await loadFlatTile(grid, texturePath, maxEdge, signal, session);
        map.userData = { width, height, legacy };
        return map;
    }
    const source = grid ?? (await loadStripGrid(texturePath));
    const map = await buildPatternMap({
        grid: source, signal, session,
        transform: resolveExplicitTransform({ scale: 1, translateX: 0, translateY: 0 }, true),
        productKey,
        rasterHeight,
        maxEdge,
    });
    map.userData = { width: source.width, height: source.height, legacy };
    return map;
}
/** Sets repeat and offset of a loadLiveMap map. Same crop as a rebuilt map. */
export function placeLiveMap(map, placement, productKey) {
    const { width, height, legacy } = map.userData;
    const { textureScale, translateX, translateY } = resolveExplicitTransform(placement, legacy);
    const uv = legacy
        ? computeUV({ width, height }, textureScale, translateX, translateY, productKey === 'HARNESS' || productKey === 'BANDANA')
        : flatCollarUV({ width, height }, { scale: textureScale, translateX, translateY });
    map.repeat.set(...uv.repeat);
    map.offset.set(...uv.offset);
}
/** Builds a fresh pattern map from a ready grid or the image URL. The caller owns the result. */
export async function buildPatternMap({ signal, session = new RasterSession(), texturePath, grid, transform, productKey, rasterHeight, maxEdge, }) {
    const source = grid ?? (await loadStripGrid(texturePath));
    const key = JSON.stringify(['strip', transform, productKey, rasterHeight, maxEdge]);
    const result = await session.texture(source, key, signal, (shared) => renderPattern(source, transform, productKey, rasterHeight, maxEdge, shared), patternMap);
    return result.map;
}
export async function loadPatternMap(request) {
    const transform = resolvePatternTransform(request);
    if (!transform || (!request.placement && !request.texturePath))
        return null;
    return buildPatternMap({
        ...request,
        grid: request.placement ? request.grid : null,
        transform,
    });
}
