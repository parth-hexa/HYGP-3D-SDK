import { engravingSlots } from './layout.js';
import { FabricText, StaticCanvas } from 'fabric';
type TextSize = 'SMALL' | 'MEDIUM' | 'LARGE';

export interface FittedTextOptions {
  text: string;
  heightBudget: number;
  maxWidth: number;
  fontFamily: string;
  fontWeight: string;
  fill?: string;
}

export interface WebbingTextureOptions {
  planeHeight: number;
  lowTier: boolean;
  text: string;
  fontFamily: string;
  color: string;
  fontSize: TextSize;
  productId: string;
}

export interface EngravingRenderLine {
  text: string;
  fontFamily: string;
  fontWeight: string;
}

export interface EngravingTextureOptions {
  lines: EngravingRenderLine[];
  width: number;
  height: number;
  /**
   * When true, skip the expensive per-pixel normal-map generation.
   * Useful on low-end devices where the embossed look is not critical.
   */
  skipNormalMap?: boolean;
}

export interface TextureResult {
  imageUrl: string;
  normalUrl?: string;
  aspect: number;
}

export interface FabricCanvasServiceConfig {
  /** Fill color for engraving text. Default: '#575757' */
  engravingFill?: string;
  /**
   * Internal supersampling factor for engraving renders.
   * Higher values produce sharper decals at the cost of more CPU and memory.
   * Default: 2
   */
  engravingRenderScale?: number;
  /** Vertical padding ratio for engraving canvas. Default: 0.05 */
  engravingPaddingYRatio?: number;
  /** Horizontal padding ratio for engraving canvas. Default: 0.01 */
  engravingPaddingXRatio?: number;
  /** Gap between lines as ratio of canvas height. Default: 0.002 */
  lineGapRatio?: number;
  /**
   * Hero (first) line height ratio per total line count.
   * Controls how dominant the first line is relative to secondary lines.
   */
  heroHeightRatios?: Record<number, number>;
  /**
   * Scale multiplier per font size tier for webbing text.
   */
  fontScaleMap?: Record<TextSize, number>;
  /**
   * Horizontal scale tuning for webbing text canvas-to-mesh UV mapping.
   * Default: 0.681
   */
  webbingScaleX?: number;
}

const DEFAULT_CONFIG: Required<FabricCanvasServiceConfig> = {
  engravingFill: '#575757',
  engravingPaddingXRatio: 0.01,
  engravingPaddingYRatio: 0.05,
  engravingRenderScale: 1,
  fontScaleMap: {
    LARGE: 1,
    MEDIUM: 0.75,
    SMALL: 0.5,
  },
  heroHeightRatios: {
    1: 0.75,
    2: 0.75,
    3: 0.55,
    4: 0.4,
  },
  lineGapRatio: 0.045,
  webbingScaleX: 0.681,
};

/**
 * Core business service for all Fabric.js canvas operations.
 *
 * Responsibilities:
 *  - Canvas creation and disposal
 *  - Text object creation and scaling
 *  - Multi-line layout and positioning
 *  - Canvas trimming
 *  - Engraving texture generation
 *  - Webbing text texture generation
 *
 * Font loading and MobX state are intentionally outside this class.
 * Inject an instance wherever canvas rendering is needed.
 *
 * @example
 * // Default usage
 * const fabricService = new FabricCanvasService();
 *
 * // Custom config (e.g. different fill for a product line)
 * const fabricService = new FabricCanvasService({ engravingFill: '#333333' });
 */
export class FabricCanvasService {
  private readonly config: Required<FabricCanvasServiceConfig>;

  constructor(config: FabricCanvasServiceConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  private getEngravingRenderScale(): number {
    const deviceScale =
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    return Math.max(1, this.config.engravingRenderScale ?? deviceScale);
  }

  /**
   * Creates a Fabric StaticCanvas backed by a new HTMLCanvasElement.
   */
  createCanvas(width: number, height: number, scale: number = 1): StaticCanvas {
    const scaledWidth = Math.max(1, Math.round(width * scale));
    const scaledHeight = Math.max(1, Math.round(height * scale));
    const el = document.createElement('canvas');
    el.width = scaledWidth;
    el.height = scaledHeight;
    return new StaticCanvas(el, {
      height: scaledHeight,
      renderOnAddRemove: false,
      width: scaledWidth,
    });
  }

  /**
   * Exports a Fabric StaticCanvas to a blob URL.
   * Caller is responsible for revoking the URL.
   */
  async canvasToBlobUrl(canvas: StaticCanvas): Promise<string> {
    const blob = await canvas.toBlob();
    if (!blob) throw new Error('Failed to convert Fabric canvas to blob');
    return URL.createObjectURL(blob);
  }

  /**
   * Exports a native HTMLCanvasElement to a blob URL.
   * Caller is responsible for revoking the URL.
   */
  htmlCanvasToBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob)
          return reject(new Error('Failed to create blob from HTML canvas'));
        resolve(URL.createObjectURL(blob));
      }, 'image/png');
    });
  }

  /**
   * Creates a FabricText object scaled to fit within a height and width budget.
   * Scale is computed to respect both axes — text will never overflow its container.
   */
  createFittedTextObject({
    text,
    heightBudget,
    maxWidth,
    fontFamily,
    fontWeight,
    fill,
  }: FittedTextOptions): FabricText {
    const textObj = new FabricText(text, {
      fill: fill ?? this.config.engravingFill,
      fontFamily,
      fontSize: Math.floor(heightBudget),
      fontWeight,
      lineHeight: 1,
      originX: 'center',
      originY: 'center',
      textAlign: 'center',
    });

    const scaleH = Math.min(1, heightBudget / textObj.getScaledHeight());
    const scaleW = Math.min(1, maxWidth / (textObj.getScaledWidth() * scaleH));

    textObj.set({ scaleX: scaleH * scaleW, scaleY: scaleH });

    return textObj;
  }

  /**
   * Vertically centers a list of text objects on a canvas,
   * distributing them with the given line gap.
   */
  positionTextObjects(
    textObjects: FabricText[],
    lineGap: number,
    canvasWidth: number,
    canvasHeight: number,
  ): void {
    const totalH =
      textObjects.reduce((sum, t) => sum + t.getScaledHeight(), 0) +
      lineGap * (textObjects.length - 1);

    let y = canvasHeight / 2 - totalH / 2;

    for (const obj of textObjects) {
      const h = obj.getScaledHeight();
      obj.set({ left: canvasWidth / 2, top: y + h / 2 });
      y += h + lineGap;
    }
  }

  /**
   * Crops a canvas to the bounding box of all non-transparent pixels.
   * Returns the original canvas unchanged if fully transparent.
   */
  trimTransparentEdges(
    source: HTMLCanvasElement,
    heightOnly: boolean = false,
    paddingY: number = 0,
    trimLeft: boolean = false,
  ): HTMLCanvasElement {
    const readbackCanvas = document.createElement('canvas');
    readbackCanvas.width = source.width;
    readbackCanvas.height = source.height;
    const ctx = readbackCanvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(source, 0, 0);
    const { width, height } = source;
    const { data } = ctx.getImageData(0, 0, width, height);

    let top = -1,
      bottom = -1,
      left = width,
      right = -1;

    const COARSE_STEP = Math.max(1, Math.floor(height / 64));

    const scanRow = (y: number) => {
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        if (data[rowOffset + x * 4 + 3] > 0) {
          if (top === -1) top = y;
          bottom = y;
          if (!heightOnly || trimLeft) {
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
    };

    if (COARSE_STEP > 1) {
      let coarseTop = -1;
      let coarseBottom = -1;
      for (let y = 0; y < height; y += COARSE_STEP) {
        const rowOffset = y * width * 4;
        for (let x = 0; x < width; x++) {
          if (data[rowOffset + x * 4 + 3] > 0) {
            if (coarseTop === -1) coarseTop = y;
            coarseBottom = y;
            break; // at least one pixel found on this row
          }
        }
      }

      if (coarseTop === -1) {
      } else {
        const refineTop = Math.max(0, coarseTop - COARSE_STEP);
        const refineBottom = Math.min(height - 1, coarseBottom + COARSE_STEP);
        for (let y = refineTop; y <= refineBottom; y++) {
          scanRow(y);
        }
      }
    } else {
      for (let y = 0; y < height; y++) {
        scanRow(y);
      }
    }

    if (top === -1) return source;

    if (heightOnly) {
      left = trimLeft ? left : 0;
      right = width - 1;
    }

    const paddedTop = Math.max(0, top - paddingY);
    const paddedBottom = Math.min(height - 1, bottom + paddingY);

    const w = right - left + 1;
    const h = paddedBottom - paddedTop + 1;
    const trimmed = document.createElement('canvas');
    trimmed.width = w;
    trimmed.height = h;
    trimmed
      .getContext('2d')!
      .putImageData(ctx.getImageData(left, paddedTop, w, h), 0, 0);

    return trimmed;
  }

  /**
   * Renders multi-line engraving text onto a canvas sized to `width × height`.
   * Returns a blob URL — caller is responsible for revoking it.
   */
  async generateEngravingTexture({
    lines,
    width,
    height,
    skipNormalMap = false,
  }: EngravingTextureOptions): Promise<TextureResult> {
    const renderScale = this.getEngravingRenderScale();
    const canvas = this.createCanvas(width, height, renderScale);

    try {
      if (lines.length === 0) {
        return {
          aspect: width / height,
          imageUrl: await this.canvasToBlobUrl(canvas),
        };
      }

      const renderWidth = width * renderScale;
      const renderHeight = height * renderScale;

      const slots = engravingSlots(
        lines.length,
        renderHeight,
        renderScale * 40,
      );
      const canvasEl = canvas.getElement();
      const context = canvasEl.getContext('2d');
      if (!context) {
        throw new Error('Failed to get engraving canvas context');
      }

      const lineCanvases = lines.map((line, i) => {
        const budget = slots[i].height;
        return this.renderLegacyLineCanvas({
          fill: this.config.engravingFill,
          fontFamily: line.fontFamily,
          fontWeight: line.fontWeight,
          height: budget,
          text: line.text,
          width: renderWidth,
        });
      });

      context.clearRect(0, 0, renderWidth, renderHeight);
      for (let i = 0; i < lineCanvases.length; i++) {
        const source = lineCanvases[i];
        const { height: drawH, top: topCursor } = slots[i];
        context.drawImage(source, 0, topCursor, renderWidth, drawH);
      }

      const [imageUrl, normalUrl] = await Promise.all([
        this.htmlCanvasToBlobUrl(canvasEl),
        skipNormalMap
          ? Promise.resolve(undefined)
          : this.generateNormalMap(canvasEl),
      ]);

      return { aspect: width / height, imageUrl, normalUrl };
    } finally {
      await canvas.dispose();
    }
  }

  private renderLegacyLineCanvas({
    text,
    fontFamily,
    fontWeight,
    fill,
    width,
    height,
  }: {
    text: string;
    fontFamily: string;
    fontWeight: string;
    fill: string;
    width: number;
    height: number;
  }): HTMLCanvasElement {
    const SCRATCH_SCALE = 1.4;
    const scratch = document.createElement('canvas');
    scratch.width = Math.max(1, Math.round(width * SCRATCH_SCALE));
    scratch.height = Math.max(1, Math.round(height * SCRATCH_SCALE));
    const context = scratch.getContext('2d');
    if (!context) return scratch;

    const safeText = text && text.length > 0 ? text : ' ';
    const targetW = Math.max(1, Math.round(width));
    const targetH = Math.max(1, Math.round(height));

    context.clearRect(0, 0, scratch.width, scratch.height);
    context.fillStyle = fill;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    let fontSize = Math.max(1, Math.floor(targetH));
    context.font = `${fontWeight} ${fontSize}px "${fontFamily}"`;

    for (let i = 0; i < 5; i++) {
      const metrics = context.measureText(safeText);
      const measuredW = Math.max(1, metrics.width);
      const measuredH = Math.max(
        1,
        Math.ceil(
          (metrics.actualBoundingBoxAscent || fontSize * 0.8) +
            (metrics.actualBoundingBoxDescent || fontSize * 0.2),
        ),
      );
      const fitScale = Math.min(targetW / measuredW, targetH / measuredH);
      const nextSize = Math.max(1, Math.floor(fontSize * fitScale));
      if (Math.abs(nextSize - fontSize) <= 1) break;
      fontSize = nextSize;
      context.font = `${fontWeight} ${fontSize}px "${fontFamily}"`;
    }

    context.fillText(safeText, scratch.width / 2, scratch.height / 2);
    return this.trimTransparentEdges(scratch, false);
  }

  /**
   * Generates a normal map from the given canvas using height-mapping logic.
   * `pixelOffsetBytes` controls the gradient step size (default 8 bytes = 2 pixels).
   */
  async generateNormalMap(
    source: HTMLCanvasElement,
    pixelOffsetBytes: number = 8,
  ): Promise<string> {
    const { width, height } = source;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.imageSmoothingEnabled = false;
    context.imageSmoothingQuality = 'low';
    context.drawImage(source, 0, 0, width, height);

    const src = context.getImageData(0, 0, width, height);
    const dst = context.createImageData(width, height);

    for (let i = 0; i < width * height * 4; i += 4) {
      let x1, x4;
      if (i % (width * 4) === 0) {
        x1 = src.data[i];
        x4 = src.data[i + pixelOffsetBytes];
      } else if (i % (width * 4) === 4) {
        x1 = src.data[i - 4];
        x4 = src.data[i + pixelOffsetBytes];
      } else if (i % (width * 4) === (width - 2) * 4) {
        x1 = src.data[i - pixelOffsetBytes];
        x4 = src.data[i];
      } else if (i % (width * 4) === (width - 1) * 4) {
        x1 = src.data[i - pixelOffsetBytes];
        x4 = src.data[i];
      } else {
        x1 = src.data[i - pixelOffsetBytes];
        x4 = src.data[i + pixelOffsetBytes];
      }

      let y1, y4;
      if (i < width * 4) {
        y1 = src.data[i];
        y4 = src.data[i + width * pixelOffsetBytes];
      } else if (i >= (height - 2) * width * 4) {
        y1 = src.data[i - width * pixelOffsetBytes];
        y4 = src.data[i];
      } else if (i >= (height - 1) * width * 4) {
        y1 = src.data[i - width * pixelOffsetBytes];
        y4 = src.data[i];
      } else {
        y1 = src.data[i - width * pixelOffsetBytes];
        y4 = src.data[i + width * pixelOffsetBytes];
      }

      const dx = ((x4 || 0) - (x1 || 0)) / 255;
      const dy = ((y4 || 0) - (y1 || 0)) / 255;
      const dz = 1;

      const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const nx = dx / length;
      const ny = dy / length;

      dst.data[i] = (nx + 1) * 127;
      dst.data[i + 1] = (ny + 1) * 127;
      dst.data[i + 2] = 255;
      dst.data[i + 3] = 255;
    }

    context.putImageData(dst, 0, 0);
    return await this.htmlCanvasToBlobUrl(canvas);
  }

  /**
   * Renders a single line of styled text onto a canvas sized to the mesh
   * bounding box, and returns a blob URL.
   *
   * Font loading must be completed by the caller before invoking this method.
   * `fontFamily` should already be the resolved family name.
   *
   * Returns a blob URL — caller is responsible for revoking it.
   */
  getBoundingBoxOfBlackPixels(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
  ) {
    const imageData = ctx.getImageData(0, 0, width, height).data;

    let minY = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        if (imageData[rowOffset + x * 4 + 3] > 0) {
          minY = y;
          break;
        }
      }
      if (minY !== -1) break;
    }

    if (minY === -1) {
      return {
        height: 0,
        maxX: 0,
        maxY: 0,
        minX: 0,
        minY: 0,
        width: 0,
      };
    }

    for (let y = height - 1; y >= minY; y--) {
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        if (imageData[rowOffset + x * 4 + 3] > 0) {
          maxY = y;
          break;
        }
      }
      if (maxY !== -1) break;
    }

    let minX = width;
    let maxX = 0;

    for (let x = 0; x < width; x++) {
      let found = false;
      for (let y = minY; y <= maxY; y++) {
        if (imageData[(y * width + x) * 4 + 3] > 0) {
          minX = x;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    for (let x = width - 1; x >= minX; x--) {
      let found = false;
      for (let y = minY; y <= maxY; y++) {
        if (imageData[(y * width + x) * 4 + 3] > 0) {
          maxX = x;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    minX = Math.max(minX - 1, 0);
    minY = Math.max(minY - 1, 0);
    maxX = Math.min(maxX + 1, width - 1);
    maxY = Math.min(maxY + 1, height - 1);

    return {
      height: maxY - minY + 1,
      maxX,
      maxY,
      minX,
      minY,
      width: maxX - minX + 1,
    };
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  private async cropImageWithDpr(
    source: HTMLCanvasElement,
    bounds: { minX: number; minY: number; maxX: number; maxY: number },
  ) {
    const tol = 1;

    const cropX = Math.max(0, bounds.minX - tol);
    const cropY = Math.max(0, bounds.minY - tol);
    const cropW = Math.max(1, bounds.maxX - bounds.minX + tol * 2);
    const cropH = Math.max(1, bounds.maxY - bounds.minY + tol * 2);

    const dpr = window.devicePixelRatio || 1;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = Math.round(cropW * dpr);
    exportCanvas.height = Math.round(cropH * dpr);

    const ctx = exportCanvas.getContext('2d');
    if (!ctx) throw new Error('No context');

    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = 'low';

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

    const blob = await this.htmlCanvasToBlobUrl(exportCanvas);

    return blob;
  }

  async generateWebbingTexture({
    planeHeight: YPlaneHeight,
    lowTier,
    text,
    fontFamily,
    color,
    fontSize,
    productId,
  }: WebbingTextureOptions): Promise<string> {
    if (!Number.isFinite(YPlaneHeight) || YPlaneHeight <= 0)
      throw Error('Invalid webbing height');
    const scaleFactor = lowTier ? 0.5 : 1;
    const canvasWidth = 4000 * scaleFactor;
    const canvasHeight = 300 * scaleFactor;

    const canvas = this.createCanvas(canvasWidth, canvasHeight);
    const textObject = new FabricText(text, {
      fill: color,
      fontFamily,
      fontSize: 200 * scaleFactor,
      originX: 'center',
      originY: 'center',
      paintFirst: 'stroke',
      stroke: 'black',
      strokeWidth: 10 * scaleFactor,
    });

    textObject.set({
      left: canvasWidth / 2,
      top: canvasHeight / 2,
    });

    canvas.add(textObject);
    canvas.renderAll();

    const imageUrl = await this.htmlCanvasToBlobUrl(canvas.toCanvasElement());
    const image = await this.loadImage(imageUrl);

    const analysisCanvas = document.createElement('canvas');
    analysisCanvas.width = image.width;
    analysisCanvas.height = image.height;

    const ctx = analysisCanvas.getContext('2d');
    if (!ctx) throw new Error('No context');

    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(image, 0, 0);

    const bounds = this.getBoundingBoxOfBlackPixels(
      ctx,
      image.width,
      image.height,
    );

    const blobUrl = await this.cropImageWithDpr(analysisCanvas, bounds);
    URL.revokeObjectURL(imageUrl);

    const img = await this.loadImage(blobUrl);

    const largeSize = YPlaneHeight - 4;
    const smallSize = 8;
    const mediumSize = (largeSize + smallSize) / 2;

    let newResizeText = 1;

    if (fontSize === 'LARGE') {
      newResizeText = largeSize / YPlaneHeight;
    } else if (fontSize === 'MEDIUM') {
      newResizeText = mediumSize / YPlaneHeight;
    } else if (fontSize === 'SMALL') {
      newResizeText = smallSize / YPlaneHeight;
    }

    const finalSize = 300 * scaleFactor * newResizeText;

    const newCanvas = document.createElement('canvas');
    newCanvas.width = (productId === 'LEASH' ? 3000 : 4000) * scaleFactor;
    newCanvas.height = 300 * scaleFactor;

    const ctx2 = newCanvas.getContext('2d');
    if (!ctx2) throw new Error('No context');

    const aspectRatio = finalSize / img.height;

    ctx2.drawImage(
      img,
      0,
      newCanvas.height / 2 - finalSize / 2,
      img.width * aspectRatio,
      finalSize,
    );

    URL.revokeObjectURL(blobUrl);

    return await this.htmlCanvasToBlobUrl(newCanvas);
  }
}
