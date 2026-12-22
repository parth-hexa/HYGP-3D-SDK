import { type PatternScaleDataXKey } from './portal.js';
/** One saved `dataX` row. Scale and offsets keep their stored units. */
export interface PatternScaleItem {
    size: string;
    scale: number;
    translateX: number;
    translateY: number;
}
export type PatternDataX = Record<string, unknown> | unknown[];
/** Harness treats Medium and Medium Narrow as aliases, exact match first. */
export declare function patternScaleItemIndex(items: PatternScaleItem[], productType: string, size: string): number;
/** Saved placement for a size, or the identity placement when none is saved. */
export declare function matchPatternScaleItem(dataX: PatternDataX | null, productType: string, size: string): PatternScaleItem;
export declare function isPatternScaleItemModified(initial: PatternScaleItem, current: PatternScaleItem): boolean;
/** Every product list, filled with the default sizes where none is saved. */
export declare function buildPatternDataX(dataX: PatternDataX | null): Record<PatternScaleDataXKey, PatternScaleItem[]>;
/** Apply one edit to the active size and every size linked to it. */
export declare function editPatternDataX(dataX: PatternDataX | null, productType: string, size: string, placement: Omit<PatternScaleItem, 'size'>, isLinked: (size: string) => boolean): {
    dataX: Record<PatternScaleDataXKey, PatternScaleItem[]>;
    activeItem: {
        scale: number;
        translateX: number;
        translateY: number;
        size: string;
    };
};
/** Stored scale to slider position, rounded to 3 decimals. */
export declare function sliderFromScale(scale: number): number;
/** Slider position to the scale saved in dataX, rounded to 5 decimals. */
export declare function storedScaleFromSlider(slider: number): number;
/** Slider position to the unrounded scale used for the live texture. */
export declare function liveScaleFromSlider(slider: number): number;
export interface CropAreaPixels {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Square crop pixels from normalized cropPoint (-1..1 style range used by designer). */
export declare function getSquareCropAreaFromCropPoint(width: number, height: number, cropPoint: number): CropAreaPixels;
/** Inverse of getSquareCropAreaFromCropPoint for user-adjusted crop pixels. */
export declare function cropPointFromCroppedAreaPixels(width: number, height: number, pixelCrop: CropAreaPixels): number;
