import {
  collarStripCrop,
  planTexture,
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
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    try {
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

      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load SVG image'));
      };

      img.src = url;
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
