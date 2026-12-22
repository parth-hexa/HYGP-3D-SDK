import type { PatternStripPlacement, PatternStripCrop } from './portal.js';
export * from './portal.js';
export * from './sizes.js';
export * from './designer.js';
/** Crop window inside the 3×3 grid, in source pixels. */
export declare function collarStripCrop(imageWidth: number, imageHeight: number, placement: PatternStripPlacement, heightRepeat?: number): PatternStripCrop;
/** Continue the collar crop outside v=[0,1] by wrapping the whole source tile.
 * The center strip still samples the same pixels as the cropped 3D map. */
export declare function flatCollarUV(tile: {
    width: number;
    height: number;
}, placement: PatternStripPlacement): {
    repeat: [number, number];
    offset: [number, number];
};
export declare function computeUV(grid: {
    width: number;
    height: number;
}, scale: number, x: number, y: number, wideProduct: boolean): {
    repeat: [number, number];
    offset: [number, number];
};
export declare function endUserScale(value: number, legacy?: boolean): number;
export declare function planTexture(input: {
    width: number;
    height: number;
    placement: PatternStripPlacement & {
        heightRepeat?: number;
    };
    sourceKind: 'auto-portal' | 'rendered-strip' | 'tile';
    output: 'portal-cell' | 'designer-strip' | 'cropped-map' | 'legacy-grid';
    wideProduct?: boolean;
}): {
    readonly kind: "original";
    readonly crop?: undefined;
    readonly logicalWidth?: undefined;
    readonly logicalHeight?: undefined;
    readonly copies?: undefined;
    readonly uv?: undefined;
} | {
    readonly kind: "draw";
    readonly crop: {
        readonly sx: 0;
        readonly sy: 0;
        readonly sw: number;
        readonly sh: number;
    };
    readonly logicalWidth: number;
    readonly logicalHeight: number;
    readonly copies: 1;
    readonly uv: {
        repeat: [number, number];
        offset: [number, number];
    };
} | {
    readonly kind: "draw";
    readonly crop: PatternStripCrop;
    readonly copies: number;
    readonly logicalWidth: number;
    readonly logicalHeight: number;
    readonly uv: {
        repeat: [number, number];
        offset: [number, number];
    } | undefined;
};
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
export declare function resolveEndUserTransform({ dataX, currentSize, productKey, useLegacyBandanaTransform: bandana, useLegacyHarnessTransform: harness, }: PatternSelection): TextureTransformResult | null;
/**
 * Transform for an explicit placement (scale, translateX, translateY), using the
 * same scale rules as resolveEndUserTransform for a matching dataX row.
 */
export declare function resolveExplicitTransform(placement: PatternStripPlacement, legacy?: boolean): TextureTransformResult;
