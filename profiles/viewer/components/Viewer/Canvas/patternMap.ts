// Immutable raster data is shared. Every caller owns a separate sampler.
import { RasterSession } from '../../../loaders/RasterSession';
import {
  computeUV,
  flatCollarUV,
  type PatternStripPlacement,
  resolveEndUserTransform,
  resolveExplicitTransform,
  type TextureTransformResult,
} from '@hygp/texture-engine';
import {
  buildCroppedSVG,
  gridFromImage,
  rasterizeGrid,
  type PatternGridInput,
  renderPattern,
} from '@hygp/texture-engine/browser';
import { patternMap } from '@hygp/viewer-react';
import type * as THREE from 'three';

import { CachedAssets } from '../../../loaders/CachedAssets';

export interface PatternMapRequest {
  signal?: AbortSignal;
  session?: RasterSession;
  texturePath?: string | null;
  grid?: PatternGridInput | null;
  placement?: PatternStripPlacement | null;
  dataX?: string | null;
  currentSize?: string | null;
  productKey?: string;
  useLegacyBandanaTransform?: boolean;
  useLegacyHarnessTransform?: boolean;
  rasterHeight: number;
  maxEdge: number;
}

/** An explicit placement wins over dataX. Null when dataX has no usable row. */
export function resolvePatternTransform(
  request: Omit<PatternMapRequest, 'rasterHeight' | 'maxEdge'>,
): TextureTransformResult | null {
  const { placement, useLegacyBandanaTransform, useLegacyHarnessTransform } =
    request;
  if (placement) {
    return resolveExplicitTransform(
      placement,
      Boolean(useLegacyHarnessTransform || useLegacyBandanaTransform),
    );
  }
  return resolveEndUserTransform({
    dataX: request.dataX,
    currentSize: request.currentSize,
    productKey: request.productKey,
    useLegacyBandanaTransform,
    useLegacyHarnessTransform,
  });
}

async function loadStripGrid(texturePath: string | null | undefined) {
  if (!texturePath) throw Error('Pattern image unavailable');
  const path = texturePath;
  return CachedAssets.loadGridSvgData(path, async () => {
    const source =
      CachedAssets.getTexture(path) ?? (await CachedAssets.loadTexture(path)).asset;
    if (!source) throw Error('Pattern image unavailable');
    return gridFromImage(source.image, path);
  });
}

/** The flat view owns its sampler. Never mutate a cached 3D strip on slider edits. */
export async function loadFlatTile(
  grid: PatternGridInput | null,
  texturePath: string | null,
  maxEdge: number,
  signal?: AbortSignal,
  session = new RasterSession(),
) {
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
export async function loadLiveMap({
  signal, session,
  grid,
  texturePath,
  legacy,
  productKey,
  rasterHeight,
  maxEdge,
}: {
  signal?: AbortSignal;
  session?: RasterSession;
  grid: PatternGridInput | null;
  texturePath: string | null;
  /** Harness and bandana sample the full grid. Other products sample one tile. */
  legacy: boolean;
  productKey?: string;
  rasterHeight: number;
  maxEdge: number;
}): Promise<THREE.Texture> {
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
export function placeLiveMap(
  map: THREE.Texture,
  placement: PatternStripPlacement,
  productKey?: string,
): void {
  const { width, height, legacy } = map.userData as {
    width: number;
    height: number;
    legacy: boolean;
  };
  const { textureScale, translateX, translateY } = resolveExplicitTransform(
    placement,
    legacy,
  );
  const uv = legacy
    ? computeUV(
        { width, height },
        textureScale,
        translateX,
        translateY,
        productKey === 'HARNESS' || productKey === 'BANDANA',
      )
    : flatCollarUV(
        { width, height },
        { scale: textureScale, translateX, translateY },
      );
  map.repeat.set(...uv.repeat);
  map.offset.set(...uv.offset);
}

/** Builds a fresh pattern map from a ready grid or the image URL. The caller owns the result. */
export async function buildPatternMap({
  signal, session = new RasterSession(),
  texturePath,
  grid,
  transform,
  productKey,
  rasterHeight,
  maxEdge,
}: {
  texturePath?: string | null;
  grid?: PatternGridInput | null;
  signal?: AbortSignal;
  session?: RasterSession;
  transform: TextureTransformResult;
  productKey?: string;
  rasterHeight: number;
  maxEdge: number;
}): Promise<THREE.Texture> {
  const source = grid ?? (await loadStripGrid(texturePath));
  const key = JSON.stringify(['strip', transform, productKey, rasterHeight, maxEdge]);
  const result = await session.texture(source, key, signal,
    (shared) => renderPattern(source, transform, productKey, rasterHeight, maxEdge, shared),
    patternMap,
  );
  return result.map;
}

export async function loadPatternMap(request: PatternMapRequest): Promise<THREE.Texture | null> {
  const transform = resolvePatternTransform(request);
  if (!transform || (!request.placement && !request.texturePath)) return null;
  return buildPatternMap({
    ...request,
    grid: request.placement ? request.grid : null,
    transform,
  });
}
