export * from './dimensions.js';
export * from './layout.js';
export * from './webp.js';
export interface EngravingSvgInput {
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
}
/**
 * Character-weighted width estimation for buckle engraving fonts.
 * Accounts for wide capitals (M, W, O, G, etc.), uppercase vs lowercase,
 * numbers, and punctuation, with safety margin to prevent any text clipping.
 */
export declare function estimateTextUnits(text: string): number;
/**
 * Generate a lightweight, correctly rotated, crisp SVG exclusively
 * for on-screen display of buckle engravings.
 *
 * - Supports individual per-line fonts (line1Font, line2Font, etc.)
 * - Injects @font-face rules loading custom fonts directly from S3/CloudFront
 * - Character-weighted width estimation prevents text clipping or truncation on wide capital names
 * - Upright (0° rotation) for human reading on screen
 * - Proportional vertical slot heights matching production exe
 */
export declare function generateEngravingSvg(input: EngravingSvgInput): string | null;
export * from './artwork.js';
