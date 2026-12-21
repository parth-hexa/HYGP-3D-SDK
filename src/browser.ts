import {
  collarStripCrop,
  getSquareCropAreaFromCropPoint,
  planTexture,
  type CropAreaPixels,
  type PatternStripPlacement,
} from './index.js';
export interface GridSVGData {
  svgString: string;
  width: number;
  height: number;
  oWidth: number;
  oHeight: number;
  svgDoc: Document;
  sourceUrl: string;
}

export function create3x3GridSVG(
  imageUrl: string,
  originalWidth: number,
  originalHeight: number,
  sourceUrl = '',
  encoding: 'embedded' | 'references' = 'embedded',
): GridSVGData {
  if (!imageUrl.startsWith('data:image/') || /["<&]/.test(imageUrl))
    throw Error('Expected embedded image');
  if (
    ![originalWidth, originalHeight].every(
      (n) => Number.isInteger(n) && n > 0,
    ) ||
    originalWidth * originalHeight > 33554432
  )
    throw Error('IMAGE_TOO_LARGE');
  const parser = new DOMParser();
  const references = encoding === 'references';
  const definitions = references
    ? `<defs><image id="tile" href="${imageUrl}" width="${originalWidth}" height="${originalHeight}"/></defs>`
    : '';
  const tiles = [0, 1, 2]
    .flatMap((row) =>
      [0, 1, 2].map((col) =>
        references
          ? `<use href="#tile" x="${col * originalWidth}" y="${row * originalHeight}" />`
          : `<image href="${imageUrl}" x="${col * originalWidth}" y="${row * originalHeight}" width="${originalWidth}" height="${originalHeight}" />`,
      ),
    )
    .join('');

  const svgString = `<svg width="${originalWidth * 3}" height="${originalHeight * 3}" xmlns="http://www.w3.org/2000/svg">${definitions}${tiles}</svg>`;

  return {
    height: originalHeight * 3,
    oHeight: originalHeight,
    oWidth: originalWidth,
    sourceUrl,
    svgDoc: parser.parseFromString(svgString, 'image/svg+xml'),
    svgString,
    width: originalWidth * 3,
  };
}

export function buildCroppedSVG(
  grid: Pick<GridSVGData, 'oWidth' | 'oHeight' | 'svgDoc'>,
  unitCenterX: number,
  unitCenterY: number,
  unitCropHeight: number,
  heightRepeat = 1,
): { svg: string; width: number; height: number } {
  const { oWidth, oHeight, svgDoc } = grid;
  const {
    sw: cropWidth,
    sh: cropHeight,
    sx: offsetX,
    sy: offsetY,
  } = collarStripCrop(
    oWidth,
    oHeight,
    {
      translateX: unitCenterX,
      translateY: unitCenterY,
      scale: unitCropHeight,
    },
    heightRepeat,
  );
  const el = svgDoc.documentElement.cloneNode(true) as Element;
  el.setAttribute('width', String(cropWidth));
  el.setAttribute('height', String(cropHeight));
  el.setAttribute(
    'viewBox',
    `${offsetX} ${offsetY} ${cropWidth} ${cropHeight}`,
  );

  return { height: cropHeight, svg: el.outerHTML, width: cropWidth };
}

export function rasterizeGrid(
  svgString: string,
  targetHeight: number,
  maxTextureSize = 4096,
  signal?: AbortSignal,
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    try {
      signal?.throwIfAborted();
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgString, 'image/svg+xml');
      const svgElem = svgDoc.documentElement;

      const originalWidth =
        parseFloat(svgElem.getAttribute('width') ?? '1') || 1;
      const originalHeight =
        parseFloat(svgElem.getAttribute('height') ?? '1') || 1;
      const aspect = originalWidth / originalHeight;

      let tw = Math.round(targetHeight * aspect);
      let th = targetHeight;

      if (tw > maxTextureSize || th > maxTextureSize) {
        const scale = maxTextureSize / Math.max(tw, th);
        tw = Math.floor(tw * scale);
        th = Math.floor(th * scale);
      }

      if (
        ![tw, th].every((n) => Number.isFinite(n) && n >= 1 && n <= 16384) ||
        tw * th > 33554432
      )
        throw Error('IMAGE_TOO_LARGE');
      svgElem.setAttribute('width', `${tw}`);
      svgElem.setAttribute('height', `${th}`);
      svgElem.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

      const svgText = new XMLSerializer().serializeToString(svgElem);
      const blob = new Blob([svgText], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);

      loadImageFromUrl(url, signal)
        .then(resolve, (error) => reject(signal?.aborted ? error : Error('Failed to load SVG image')))
        .finally(() => URL.revokeObjectURL(url));
    } catch (err) {
      reject(err);
    }
  });
}

export function drawCollarStrip(
  image: CanvasImageSource & { width: number; height: number },
  placement: PatternStripPlacement,
): HTMLCanvasElement {
  const tileWidth = image.width;
  const tileHeight = image.height;
  if (tileWidth <= 0 || tileHeight <= 0) {
    throw new Error('Pattern image has no pixels');
  }

  const crop = collarStripCrop(tileWidth, tileHeight, placement);
  if (
    tileWidth * tileHeight * 9 > 67108864 ||
    crop.sw * crop.sh > 16777216 ||
    Math.max(tileWidth * 3, tileHeight * 3, crop.sh) > 16384
  )
    throw Error('IMAGE_TOO_LARGE');
  const grid = document.createElement('canvas');
  grid.width = tileWidth * 3;
  grid.height = tileHeight * 3;
  const gridContext = grid.getContext('2d');
  if (!gridContext) throw new Error('Canvas 2D unavailable');

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      gridContext.drawImage(image, col * tileWidth, row * tileHeight);
    }
  }

  const output = document.createElement('canvas');
  output.width = Math.max(1, Math.round(crop.sw));
  output.height = Math.max(1, Math.round(crop.sh));
  const outputContext = output.getContext('2d');
  if (!outputContext) throw new Error('Canvas 2D unavailable');
  outputContext.drawImage(
    grid,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    0,
    0,
    output.width,
    output.height,
  );
  return output;
}

export function buildAdjustedCollarStripSVG(
  grid: Omit<GridSVGData, 'sourceUrl'>,
  unitCenterX: number,
  unitCenterY: number,
  unitCropHeight: number,
): { dataUrl: string; width: number; height: number; svgString: string } {
  const cropped = buildCroppedSVG(
    grid,
    unitCenterX,
    unitCenterY,
    unitCropHeight,
  );
  const width = cropped.width;
  const height = cropped.height;
  const plan = planTexture({
    width: grid.oWidth,
    height: grid.oHeight,
    sourceKind: 'tile',
    output: 'designer-strip',
    placement: {
      scale: unitCropHeight,
      translateX: unitCenterX,
      translateY: unitCenterY,
    },
  });
  if (plan.kind !== 'draw') throw Error('Invalid strip');
  const repeatTimes = plan.copies;
  const stripWidth = width * repeatTimes;

  const svgString = `<svg width="${stripWidth}" height="${height}" viewBox="0 0 ${stripWidth} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="innerPattern2" width="${width}" height="${height}" patternUnits="userSpaceOnUse">
      <g>
        ${cropped.svg}
      </g>
    </pattern>
  </defs>
  <rect width="${stripWidth}" height="${height}" fill="url(#innerPattern2)"/>
</svg>`;

  const dataUrl = `data:image/svg+xml,${encodeURIComponent(svgString)}`;
  return { dataUrl, height, svgString, width: stripWidth };
}

import { computeUV, type TextureTransformResult } from './index.js';
function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function imageBitmapToDataURL(bitmap: ImageBitmap): string {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  ctx.drawImage(bitmap, 0, 0);
  return canvas.toDataURL();
}

function imageElementToDataURL(image: HTMLImageElement): string {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) throw new Error('Invalid texture image dimensions');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  ctx.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL();
}

function loadImageFromUrl(
  src: string,
  signal?: AbortSignal,
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      img.removeAttribute('src');
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };

    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = (err) => {
      cleanup();
      reject(err);
    };

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort);
    img.src = src;
  });
}

async function asDataUrl(image: unknown) {
  const source = image as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | OffscreenCanvas
    | undefined;

  if (source instanceof HTMLImageElement) {
    return imageElementToDataURL(source);
  }
  if (source instanceof HTMLCanvasElement) {
    return source.toDataURL();
  }
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
    return imageBitmapToDataURL(source);
  }
  if (
    typeof OffscreenCanvas !== 'undefined' &&
    source instanceof OffscreenCanvas
  ) {
    const blob = await source.convertToBlob();
    return blobToDataURL(blob);
  }

  throw Error('Unsupported pattern image source');
}

export async function gridFromImage(image: unknown, url: string) {
  const embedded = await asDataUrl(image);
  const img = await loadImageFromUrl(embedded);
  return create3x3GridSVG(embedded, img.width, img.height, url);
}

/** Fields read by renderPattern, buildCroppedSVG and rasterizeGrid. */
export type PatternGridInput = Pick<
  GridSVGData,
  'svgString' | 'width' | 'height' | 'oWidth' | 'oHeight' | 'svgDoc'
>;

export async function renderPattern(
  grid: PatternGridInput,
  transform: TextureTransformResult,
  product: string | undefined,
  rasterHeight: number,
  maxEdge: number,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const { textureScale, translateX, translateY, useLegacyUvTransform } =
    transform;
  const wide = product === 'HARNESS' || product === 'BANDANA';
  if (useLegacyUvTransform) {
    return {
      image: await loadImageFromUrl(
        'data:image/svg+xml,' + encodeURIComponent(grid.svgString),
        signal,
      ),
      uv: computeUV(grid, textureScale, translateX, translateY, wide),
      centered: wide,
      mipmaps: true,
    };
  }
  const crop = buildCroppedSVG(grid, translateX, translateY, textureScale, 1);
  return {
    image: await rasterizeGrid(crop.svg, rasterHeight, maxEdge, signal),
    uv: computeUV(crop, 1, 0, 0, wide),
    centered: false,
    mipmaps: false,
  };
}

export type DesignerGrid = Omit<GridSVGData, 'sourceUrl'> & { dataUrl: string };
export async function imageToDataUrl(imageUrl: string): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        if (img.width * img.height > 33554432)
          throw new Error('IMAGE_TOO_LARGE');
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Failed to get 2D canvas context'));
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({ dataUrl, height: img.height, width: img.width });
      } catch (error) {
        reject(error);
      }
    };
    img.onerror = (err) => {
      reject(new Error(`Failed to load image for DataURL conversion: ${err}`));
    };
    img.src = imageUrl;
  });
}

/**
 * Generates a 3x3 grid SVG string and SVG Data URL from image dimensions and data URL
 */
function referenceGrid(
  imageDataUrl: string,
  imageWidth: number,
  imageHeight: number,
): DesignerGrid {
  const grid = create3x3GridSVG(
    imageDataUrl,
    imageWidth,
    imageHeight,
    '',
    'references',
  );
  const dataUrl = URL.createObjectURL(
    new Blob([grid.svgString], { type: 'image/svg+xml;charset=utf-8' }),
  );
  return { ...grid, dataUrl };
}

/**
 * Utility to process a PNG image URL directly into 3x3 Grid SVG result
 */
export async function processPatternImage(
  pngImageUrl: string,
): Promise<DesignerGrid> {
  const { dataUrl, width, height } = await imageToDataUrl(pngImageUrl);
  return referenceGrid(dataUrl, width, height);
}

/** Crop an image to WebP. The caller owns the returned object URL. */
export function getCroppedImg(
  imageSrc: string,
  pixelCrop: CropAreaPixels,
  signal?: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const image = new Image();
    const abort = () => {
      image.onload = image.onerror = null;
      image.removeAttribute('src');
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', abort, { once: true });
    image.crossOrigin = 'Anonymous';
    image.onerror = (error) => {
      signal?.removeEventListener('abort', abort);
      reject(error);
    };
    image.onload = () => {
      signal?.removeEventListener('abort', abort);
      const { x, y, width, height } = pixelCrop;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context not available'));
        return;
      }
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (signal?.aborted) reject(signal.reason);
          else if (blob) resolve(URL.createObjectURL(blob));
          else reject(new Error('Canvas is empty'));
        },
        'image/webp',
        0.85,
      );
    };
    image.src = imageSrc;
  });
}

export function buildPreviewThumbnailFromStrip(
  stripDataUrl: string,
  stripWidth: number,
  stripHeight: number,
  cropPoint: number,
  signal?: AbortSignal,
): Promise<string> {
  return getCroppedImg(
    stripDataUrl,
    getSquareCropAreaFromCropPoint(stripWidth, stripHeight, cropPoint),
    signal,
  );
}
