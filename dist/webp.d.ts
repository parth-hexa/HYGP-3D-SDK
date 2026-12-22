export interface SizeDimension {
    width: number;
    height: number;
}
export interface BuckleSize {
    widthMm: number;
    heightMm: number;
    viewBoxW: number;
    viewBoxH: number;
}
export declare const SIZES: Record<string, SizeDimension>;
export declare const DEFAULT_PIXELS_PER_MM = 200;
export declare const DEFAULT_ROTATE_DEGREES = 180;
export declare const DEFAULT_FILL_COLOR = "#000000";
export declare const DEFAULT_FONT_FAMILY = "sans-serif";
export declare const DEFAULT_FONT_WEIGHT = "400";
export declare const DEFAULT_QUALITY = 0.92;
export declare const DEFAULT_SIZE_KEY = "MW";
export declare const BUCKLE_SIZES: Record<string, BuckleSize>;
export interface EngravingWebpInput {
    line1?: string | null;
    line2?: string | null;
    line3?: string | null;
    line4?: string | null;
    fontName?: string | null;
    line1Font?: string | null;
    line2Font?: string | null;
    line3Font?: string | null;
    line4Font?: string | null;
    line1FontUrl?: string | null;
    line2FontUrl?: string | null;
    line3FontUrl?: string | null;
    line4FontUrl?: string | null;
    sizeName?: string | null;
    productType?: string | null;
    rotate?: number;
    pixelsPerMm?: number;
    fill?: string;
    quality?: number;
    fileName?: string;
}
export interface ExtractedLine {
    text: string;
    fontFamily: string;
    fontUrl?: string | null;
    fontWeight: string;
    fontFilePath?: string | null;
}
/**
 * Extracts and filters lines 1-4 from input, discarding trailing empty lines.
 */
export declare function extractLines(input: EngravingWebpInput): ExtractedLine[];
/**
 * Proportionally fits an image bounding box into a target bounding box.
 */
export declare function fitImageToBox(inOldSize: {
    width: number;
    height: number;
}, inNewSize: {
    width: number;
    height: number;
}): {
    width: number;
    height: number;
};
/**
 * Wraps generated WebP Data URL or CDN URL into an SVG wrapper tag.
 */
export declare function wrapWebpInSvg(webpDataUrl: string, widthMm: number, heightMm: number, viewBoxW: number, viewBoxH: number): string;
export declare function webpDimensions(input: EngravingWebpInput): {
    mappedSize: string;
    baseDimension: SizeDimension;
    pixelsPerMm: number;
    renderWidth: number;
    renderHeight: number;
};
