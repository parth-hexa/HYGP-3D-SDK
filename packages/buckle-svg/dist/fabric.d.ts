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
export declare class FabricCanvasService {
    private readonly config;
    constructor(config?: FabricCanvasServiceConfig);
    private getEngravingRenderScale;
    /**
     * Creates a Fabric StaticCanvas backed by a new HTMLCanvasElement.
     */
    createCanvas(width: number, height: number, scale?: number): StaticCanvas;
    /**
     * Exports a Fabric StaticCanvas to a blob URL.
     * Caller is responsible for revoking the URL.
     */
    canvasToBlobUrl(canvas: StaticCanvas): Promise<string>;
    /**
     * Exports a native HTMLCanvasElement to a blob URL.
     * Caller is responsible for revoking the URL.
     */
    htmlCanvasToBlobUrl(canvas: HTMLCanvasElement): Promise<string>;
    /**
     * Creates a FabricText object scaled to fit within a height and width budget.
     * Scale is computed to respect both axes — text will never overflow its container.
     */
    createFittedTextObject({ text, heightBudget, maxWidth, fontFamily, fontWeight, fill, }: FittedTextOptions): FabricText;
    /**
     * Vertically centers a list of text objects on a canvas,
     * distributing them with the given line gap.
     */
    positionTextObjects(textObjects: FabricText[], lineGap: number, canvasWidth: number, canvasHeight: number): void;
    /**
     * Crops a canvas to the bounding box of all non-transparent pixels.
     * Returns the original canvas unchanged if fully transparent.
     */
    trimTransparentEdges(source: HTMLCanvasElement, heightOnly?: boolean, paddingY?: number, trimLeft?: boolean): HTMLCanvasElement;
    /**
     * Renders multi-line engraving text onto a canvas sized to `width × height`.
     * Returns a blob URL — caller is responsible for revoking it.
     */
    generateEngravingTexture({ lines, width, height, skipNormalMap, }: EngravingTextureOptions): Promise<TextureResult>;
    private renderLegacyLineCanvas;
    /**
     * Generates a normal map from the given canvas using height-mapping logic.
     * `pixelOffsetBytes` controls the gradient step size (default 8 bytes = 2 pixels).
     */
    generateNormalMap(source: HTMLCanvasElement, pixelOffsetBytes?: number): Promise<string>;
    /**
     * Renders a single line of styled text onto a canvas sized to the mesh
     * bounding box, and returns a blob URL.
     *
     * Font loading must be completed by the caller before invoking this method.
     * `fontFamily` should already be the resolved family name.
     *
     * Returns a blob URL — caller is responsible for revoking it.
     */
    getBoundingBoxOfBlackPixels(ctx: CanvasRenderingContext2D, width: number, height: number): {
        height: number;
        maxX: number;
        maxY: number;
        minX: number;
        minY: number;
        width: number;
    };
    private loadImage;
    private cropImageWithDpr;
    generateWebbingTexture({ planeHeight: YPlaneHeight, lowTier, text, fontFamily, color, fontSize, productId, }: WebbingTextureOptions): Promise<string>;
}
export {};
