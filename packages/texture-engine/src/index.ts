import type { PatternStripPlacement, PatternStripCrop } from './portal.js';
export * from './portal.js';
export * from './sizes.js';
export * from './designer.js';
/** Crop window inside the 3×3 grid, in source pixels. */
export function collarStripCrop(
  imageWidth: number,
  imageHeight: number,
  placement: PatternStripPlacement,
  heightRepeat = 1,
): PatternStripCrop {
  if (
    ![imageWidth, imageHeight, heightRepeat, placement.scale].every(
      (v) => Number.isFinite(v) && v > 0,
    ) ||
    ![placement.translateX, placement.translateY].every(Number.isFinite)
  )
    throw new RangeError('Invalid placement');
  const cropWidth = imageWidth;
  const cropHeight = placement.scale * imageHeight * heightRepeat;
  return {
    sh: cropHeight,
    sw: cropWidth,
    sx:
      imageWidth * 1.5 -
      cropWidth / 2 +
      placement.translateX * (imageWidth / 2),
    sy:
      imageHeight * 1.5 -
      cropHeight / 2 +
      placement.translateY * (imageHeight / 2),
  };
}

/** Continue the collar crop outside v=[0,1] by wrapping the whole source tile.
 * The center strip still samples the same pixels as the cropped 3D map. */
export function flatCollarUV(
  tile: { width: number; height: number },
  placement: PatternStripPlacement,
) {
  const crop = collarStripCrop(tile.width, tile.height, placement);
  // The middle tile of the 3x3 grid starts at (width, height).
  return {
    repeat: [crop.sh / tile.width, crop.sh / tile.height] as [number, number],
    offset: [crop.sx / tile.width - 1, crop.sy / tile.height - 1] as [number, number],
  };
}

export function computeUV(
  grid: { width: number; height: number },
  scale: number,
  x: number,
  y: number,
  wideProduct: boolean,
) {
  collarStripCrop(grid.width, grid.height, {
    scale,
    translateX: x,
    translateY: y,
  });
  const aspect = grid.width / grid.height;
  const repeat: [number, number] =
    wideProduct && aspect > 1
      ? [scale, scale * aspect]
      : [scale / aspect, scale];
  return { repeat, offset: [x / 6, y / 6] as [number, number] };
}

export function endUserScale(value: number, legacy = false) {
  if (!Number.isFinite(value)) throw Error('Invalid scale');
  return !legacy && value === 1 ? 1.005 : Math.max(0.01, Math.min(2, value));
}

export function planTexture(input: {
  width: number;
  height: number;
  placement: PatternStripPlacement & { heightRepeat?: number };
  sourceKind: 'auto-portal' | 'rendered-strip' | 'tile';
  output: 'portal-cell' | 'designer-strip' | 'cropped-map' | 'legacy-grid';
  wideProduct?: boolean;
}) {
  const {
    width,
    height,
    placement,
    sourceKind,
    output,
    wideProduct = false,
  } = input;
  const crop = collarStripCrop(
    width,
    height,
    placement,
    placement.heightRepeat,
  );
  if (![crop.sw, crop.sh, crop.sx, crop.sy].every(Number.isFinite))
    throw Error('Invalid crop');
  if (
    output === 'portal-cell' &&
    (sourceKind === 'rendered-strip' ||
      (sourceKind === 'auto-portal' && width / height >= 2.5))
  ) {
    const translateY = placement.translateY % 2;
    if (!translateY) return { kind: 'original' } as const;
    Object.assign(
      crop,
      collarStripCrop(width, height, { scale: 1, translateX: 0, translateY }),
    );
  }
  if (output === 'legacy-grid')
    return {
      kind: 'draw',
      crop: { sx: 0, sy: 0, sw: 3 * width, sh: 3 * height },
      logicalWidth: 3 * width,
      logicalHeight: 3 * height,
      copies: 1,
      uv: computeUV(
        input,
        placement.scale,
        placement.translateX,
        placement.translateY,
        wideProduct,
      ),
    } as const;
  const copies =
    output === 'designer-strip' ? Math.ceil(crop.sh / crop.sw) * 4 : 1;
  return {
    kind: 'draw',
    crop,
    copies,
    logicalWidth: copies * crop.sw,
    logicalHeight: crop.sh,
    uv:
      output === 'cropped-map'
        ? computeUV({ width: crop.sw, height: crop.sh }, 1, 0, 0, wideProduct)
        : undefined,
  } as const;
}

import { EndUserSizes } from './sizes.js';
export interface PatternSelection {
  dataX?: string | null;
  currentSize?: string | null;
  productKey?: string;
  useLegacyBandanaTransform?: boolean;
  useLegacyHarnessTransform?: boolean;
}
export interface TextureTransformResult {
  textureScale: number;
  translateX: number;
  translateY: number;
  useLegacyUvTransform: boolean;
}
export function resolveEndUserTransform({
  dataX,
  currentSize,
  productKey,
  useLegacyBandanaTransform: bandana,
  useLegacyHarnessTransform: harness,
}: PatternSelection): TextureTransformResult | null {
  if (!currentSize) return null;
  const collar = productKey === 'DOG_COLLAR' || productKey === 'CAT_COLLAR';
  const entry = bandana
    ? EndUserSizes.resolveLegacyBandanaEntry(
        EndUserSizes.parseBandanaSizeEntries(dataX),
        currentSize,
      )
    : harness
      ? EndUserSizes.resolveLegacyHarnessEntry(
          EndUserSizes.parseHarnessSizeEntries(dataX),
          currentSize === 'XLARGE' ? 'EXTRA_LARGE' : currentSize,
        )
      : EndUserSizes.resolveClampedSizeEntry(
          collar
            ? EndUserSizes.parseCollarSizeEntries(dataX)
            : EndUserSizes.parseSizeEntries(dataX, productKey),
          currentSize,
        );
  const legacy = Boolean(bandana || harness);
  return {
    textureScale: endUserScale(entry.scale ?? 1, legacy),
    translateX: entry.translateX ?? 0,
    translateY: entry.translateY ?? 0,
    useLegacyUvTransform: legacy,
  };
}

/**
 * Transform for an explicit placement (scale, translateX, translateY), using the
 * same scale rules as resolveEndUserTransform for a matching dataX row.
 */
export function resolveExplicitTransform(
  placement: PatternStripPlacement,
  legacy = false,
): TextureTransformResult {
  if (
    ![placement.scale, placement.translateX, placement.translateY].every(
      Number.isFinite,
    )
  )
    throw new RangeError('Invalid placement');
  return {
    textureScale: endUserScale(placement.scale, legacy),
    translateX: placement.translateX,
    translateY: placement.translateY,
    useLegacyUvTransform: legacy,
  };
}
