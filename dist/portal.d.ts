export type PatternStripPlacement = {
    scale: number;
    translateX: number;
    translateY: number;
};
export type PatternStripCrop = {
    sx: number;
    sy: number;
    sw: number;
    sh: number;
};
export type PatternScaleDataXKey = 'collar' | 'harness' | 'bandana';
/** Designer default when a size has no `dataX` row (`getMatchingPatternScaleItem`). */
export declare const DEFAULT_PATTERN_STRIP_PLACEMENT: PatternStripPlacement;
/** True when the file is already the horizontal webbing strip (for example 1600×72). */
export declare function isRenderedWebbingStrip(width: number, height: number): boolean;
/**
 * Same product-type → `dataX` key mapping as designer `ProductStore.getMatchingPatternScaleItem`.
 * Harness / bandana use their arrays; every other type (collar, leash, martingale, …) uses `collar`.
 */
export declare function patternScaleDataXKey(productType: string | null | undefined): PatternScaleDataXKey;
/** Same size tokens the designer uses when matching `dataX` rows. */
export declare function canonicalizePatternSize(value: string | null | undefined): string;
export declare function orderPatternSizeLabel(order: {
    size?: string | null;
    sizePrefix?: string | null;
}): string;
export declare function parsePatternDataX(value: unknown): Record<string, unknown> | unknown[] | null;
export declare function isIdentityStripPlacement(placement: PatternStripPlacement): boolean;
/**
 * Pattern placement for this size and product type, matching designer
 * `getMatchingPatternScaleItem` (including identity and missing-row defaults).
 * `null` only when size or `dataX` cannot be used — callers then show the raw URL
 * (typically an already-rendered strip).
 */
export declare function resolveCollarStripPlacement(dataX: unknown, size: string | null | undefined, productType?: string | null): PatternStripPlacement | null;
