"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.patternScaleItemIndex = patternScaleItemIndex;
exports.matchPatternScaleItem = matchPatternScaleItem;
exports.isPatternScaleItemModified = isPatternScaleItemModified;
exports.buildPatternDataX = buildPatternDataX;
exports.editPatternDataX = editPatternDataX;
exports.sliderFromScale = sliderFromScale;
exports.storedScaleFromSlider = storedScaleFromSlider;
exports.liveScaleFromSlider = liveScaleFromSlider;
exports.getSquareCropAreaFromCropPoint = getSquareCropAreaFromCropPoint;
exports.cropPointFromCroppedAreaPixels = cropPointFromCroppedAreaPixels;
const portal_js_1 = require("./portal.js");
const DEFAULT_SIZES = [
    'Extra Small',
    'Small',
    'Medium Narrow',
    'Medium Wide',
    'Large',
    'XLarge',
    'XXLarge',
];
/** Harness treats Medium and Medium Narrow as aliases, exact match first. */
function patternScaleItemIndex(items, productType, size) {
    const canonical = (0, portal_js_1.canonicalizePatternSize)(size);
    const findSize = (key) => items.findIndex((item) => item.size && (0, portal_js_1.canonicalizePatternSize)(item.size) === key);
    const exactIndex = findSize(canonical);
    if (exactIndex !== -1 || (0, portal_js_1.patternScaleDataXKey)(productType) !== 'harness')
        return exactIndex;
    if (canonical === 'MEDIUM')
        return findSize('MEDIUM_NARROW');
    if (canonical === 'MEDIUM_NARROW')
        return findSize('MEDIUM');
    return -1;
}
/** Saved placement for a size, or the identity placement when none is saved. */
function matchPatternScaleItem(dataX, productType, size) {
    // A top-level array is the legacy format shared by every product.
    const rows = Array.isArray(dataX)
        ? dataX
        : dataX?.[(0, portal_js_1.patternScaleDataXKey)(productType)];
    const items = (Array.isArray(rows) ? rows : []);
    return (items[patternScaleItemIndex(items, productType, size)] ?? {
        scale: 1,
        size,
        translateX: 0,
        translateY: 0,
    });
}
function isPatternScaleItemModified(initial, current) {
    return ['scale', 'translateX', 'translateY'].some((key) => Math.abs(current[key] - initial[key]) > 0.0001);
}
/** Every product list, filled with the default sizes where none is saved. */
function buildPatternDataX(dataX) {
    const defaults = () => DEFAULT_SIZES.map((size) => ({
        scale: 1,
        size,
        translateX: 0,
        translateY: 0,
    }));
    const result = {
        bandana: defaults(),
        collar: defaults(),
        harness: defaults(),
    };
    if (Array.isArray(dataX)) {
        for (const row of dataX) {
            const index = result.collar.findIndex((item) => item.size.toLowerCase().trim() === row.size.toLowerCase().trim());
            if (index !== -1)
                result.collar[index] = { ...row };
            else
                result.collar.push({ ...row });
        }
    }
    else if (dataX) {
        for (const key of ['bandana', 'collar', 'harness']) {
            const rows = dataX[key];
            if (Array.isArray(rows))
                result[key] = rows.map((row) => ({ ...row }));
        }
    }
    return result;
}
/** Apply one edit to the active size and every size linked to it. */
function editPatternDataX(dataX, productType, size, placement, isLinked) {
    const next = buildPatternDataX(dataX);
    const key = (0, portal_js_1.patternScaleDataXKey)(productType);
    const rows = next[key].map((row) => isLinked(row.size) ? { ...row, ...placement } : row);
    const index = patternScaleItemIndex(rows, productType, size);
    const activeItem = { ...(rows[index] ?? { size }), ...placement };
    if (index === -1)
        rows.push(activeItem);
    else
        rows[index] = activeItem;
    next[key] = rows;
    return { dataX: next, activeItem };
}
// The Designer slider runs from -100 to 100. Saved designs were written with
// this unit and half-up decimal rounding, so neither may change.
const SLIDER_UNIT = 101;
/** Stored scale to slider position, rounded to 3 decimals. */
function sliderFromScale(scale) {
    const delta = 1 - scale;
    if (!Number.isFinite(delta))
        return Number.NaN;
    // Smaller values round to zero and would print with an exponent.
    if (Math.abs(delta) < 1e-6)
        return 0;
    // Scale the decimal digits as integers so ties do not depend on float error.
    const [whole, fraction = ''] = String(Math.abs(delta)).split('.');
    const unit = 10n ** BigInt(fraction.length);
    const product = BigInt(whole + fraction) * BigInt(SLIDER_UNIT * 1000);
    const rounded = (product * 2n + unit) / (unit * 2n);
    return (Math.sign(delta) * Number(rounded)) / 1000;
}
/** Slider position to the scale saved in dataX, rounded to 5 decimals. */
function storedScaleFromSlider(slider) {
    return Number(liveScaleFromSlider(slider).toFixed(5));
}
/** Slider position to the unrounded scale used for the live texture. */
function liveScaleFromSlider(slider) {
    return 1 - slider / SLIDER_UNIT;
}
/** Square crop pixels from normalized cropPoint (-1..1 style range used by designer). */
function getSquareCropAreaFromCropPoint(width, height, cropPoint) {
    const side = Math.min(width, height);
    const center = (Math.max(width, height) - side) / 2;
    const point = cropPoint * center + center;
    return {
        height: side,
        width: side,
        x: width > height ? point : 0,
        y: height > width ? point : 0,
    };
}
/** Inverse of getSquareCropAreaFromCropPoint for user-adjusted crop pixels. */
function cropPointFromCroppedAreaPixels(width, height, pixelCrop) {
    if (width === height)
        return 0;
    const wide = width > height;
    const center = wide
        ? (width - pixelCrop.width) / 2
        : (height - pixelCrop.height) / 2;
    const point = wide ? pixelCrop.x : pixelCrop.y;
    return center !== 0 ? (point - center) / center : 0;
}
//# sourceMappingURL=designer.js.map