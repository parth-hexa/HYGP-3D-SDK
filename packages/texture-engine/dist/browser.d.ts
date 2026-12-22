import { type CropAreaPixels, type PatternStripPlacement } from './index.js';
export interface GridSVGData {
    svgString: string;
    width: number;
    height: number;
    oWidth: number;
    oHeight: number;
    svgDoc: Document;
    sourceUrl: string;
}
export declare function create3x3GridSVG(imageUrl: string, originalWidth: number, originalHeight: number, sourceUrl?: string, encoding?: 'embedded' | 'references'): GridSVGData;
export declare function buildCroppedSVG(grid: Pick<GridSVGData, 'oWidth' | 'oHeight' | 'svgDoc'>, unitCenterX: number, unitCenterY: number, unitCropHeight: number, heightRepeat?: number): {
    svg: string;
    width: number;
    height: number;
};
export declare function rasterizeGrid(svgString: string, targetHeight: number, maxTextureSize?: number, signal?: AbortSignal): Promise<HTMLImageElement>;
export declare function drawCollarStrip(image: CanvasImageSource & {
    width: number;
    height: number;
}, placement: PatternStripPlacement): HTMLCanvasElement;
export declare function buildAdjustedCollarStripSVG(grid: Omit<GridSVGData, 'sourceUrl'>, unitCenterX: number, unitCenterY: number, unitCropHeight: number): {
    dataUrl: string;
    width: number;
    height: number;
    svgString: string;
};
import { type TextureTransformResult } from './index.js';
export declare function gridFromImage(image: unknown, url: string): Promise<GridSVGData>;
/** Fields read by renderPattern, buildCroppedSVG and rasterizeGrid. */
export type PatternGridInput = Pick<GridSVGData, 'svgString' | 'width' | 'height' | 'oWidth' | 'oHeight' | 'svgDoc'>;
export declare function renderPattern(grid: PatternGridInput, transform: TextureTransformResult, product: string | undefined, rasterHeight: number, maxEdge: number, signal?: AbortSignal): Promise<{
    image: HTMLImageElement;
    uv: {
        repeat: [number, number];
        offset: [number, number];
    };
    centered: boolean;
    mipmaps: boolean;
}>;
export type DesignerGrid = Omit<GridSVGData, 'sourceUrl'> & {
    dataUrl: string;
};
export declare function imageToDataUrl(imageUrl: string): Promise<{
    dataUrl: string;
    width: number;
    height: number;
}>;
/**
 * Utility to process a PNG image URL directly into 3x3 Grid SVG result
 */
export declare function processPatternImage(pngImageUrl: string): Promise<DesignerGrid>;
/** Crop an image to WebP. The caller owns the returned object URL. */
export declare function getCroppedImg(imageSrc: string, pixelCrop: CropAreaPixels, signal?: AbortSignal): Promise<string>;
export declare function buildPreviewThumbnailFromStrip(stripDataUrl: string, stripWidth: number, stripHeight: number, cropPoint: number, signal?: AbortSignal): Promise<string>;
