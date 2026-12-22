"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PATTERN_STRIP_PLACEMENT = void 0;
exports.isRenderedWebbingStrip = isRenderedWebbingStrip;
exports.patternScaleDataXKey = patternScaleDataXKey;
exports.canonicalizePatternSize = canonicalizePatternSize;
exports.orderPatternSizeLabel = orderPatternSizeLabel;
exports.parsePatternDataX = parsePatternDataX;
exports.isIdentityStripPlacement = isIdentityStripPlacement;
exports.resolveCollarStripPlacement = resolveCollarStripPlacement;
/** Designer default when a size has no `dataX` row (`getMatchingPatternScaleItem`). */
exports.DEFAULT_PATTERN_STRIP_PLACEMENT = {
    scale: 1,
    translateX: 0,
    translateY: 0,
};
const IDENTITY_EPSILON = 1e-4;
/** Wider than this is already the webbing strip, not the square pattern tile. */
const RENDERED_STRIP_ASPECT = 2.5;
/** True when the file is already the horizontal webbing strip (for example 1600×72). */
function isRenderedWebbingStrip(width, height) {
    return width > 0 && height > 0 && width / height >= RENDERED_STRIP_ASPECT;
}
/**
 * Same product-type → `dataX` key mapping as designer `ProductStore.getMatchingPatternScaleItem`.
 * Harness / bandana use their arrays; every other type (collar, leash, martingale, …) uses `collar`.
 */
function patternScaleDataXKey(productType) {
    const name = String(productType ?? '')
        .toLowerCase()
        .trim();
    if (name.includes('bandana'))
        return 'bandana';
    if (name.includes('harness'))
        return 'harness';
    return 'collar';
}
function finiteNumber(value, fallback) {
    const parsed = typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
            ? Number(value)
            : Number.NaN;
    return Number.isFinite(parsed) ? parsed : fallback;
}
/** Same size tokens the designer uses when matching `dataX` rows. */
function canonicalizePatternSize(value) {
    const normalized = String(value ?? '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    const lookup = {
        EXTRALARGE: 'XLARGE',
        EXTRASMALL: 'EXTRA_SMALL',
        LARGE: 'LARGE',
        LG: 'LARGE',
        MD: 'MEDIUM',
        MEDIUM: 'MEDIUM',
        MEDIUMNARROW: 'MEDIUM_NARROW',
        MEDIUMWIDE: 'MEDIUM_WIDE',
        MN: 'MEDIUM_NARROW',
        MW: 'MEDIUM_WIDE',
        SM: 'SMALL',
        SMALL: 'SMALL',
        XL: 'XLARGE',
        XLARGE: 'XLARGE',
        XS: 'EXTRA_SMALL',
        XSMALL: 'EXTRA_SMALL',
        XXL: 'XXLARGE',
        XXLARGE: 'XXLARGE',
    };
    return lookup[normalized] ?? normalized;
}
function orderPatternSizeLabel(order) {
    return order.size?.trim() || order.sizePrefix?.trim() || '';
}
function parsePatternDataX(value) {
    let current = value;
    for (let depth = 0; depth < 2 && typeof current === 'string'; depth += 1) {
        const trimmed = current.trim();
        if (!trimmed)
            return null;
        try {
            current = JSON.parse(trimmed);
        }
        catch {
            return null;
        }
    }
    if (Array.isArray(current))
        return current;
    if (current && typeof current === 'object') {
        return current;
    }
    return null;
}
function readScaleItem(value) {
    if (!value || typeof value !== 'object')
        return null;
    const item = value;
    const size = typeof item.size === 'string' ? item.size : '';
    return {
        scale: finiteNumber(item.scale, 1),
        size,
        translateX: finiteNumber(item.translateX, 0),
        translateY: finiteNumber(item.translateY, 0),
    };
}
function scaleItems(dataX, productType) {
    const source = Array.isArray(dataX)
        ? dataX
        : (() => {
            const key = patternScaleDataXKey(productType);
            const arr = dataX[key];
            return Array.isArray(arr) ? arr : [];
        })();
    return source.map(readScaleItem).filter((item) => item !== null);
}
function isIdentityStripPlacement(placement) {
    return (Math.abs(placement.scale - 1) < IDENTITY_EPSILON &&
        Math.abs(placement.translateX) < IDENTITY_EPSILON &&
        Math.abs(placement.translateY) < IDENTITY_EPSILON);
}
/**
 * Pattern placement for this size and product type, matching designer
 * `getMatchingPatternScaleItem` (including identity and missing-row defaults).
 * `null` only when size or `dataX` cannot be used — callers then show the raw URL
 * (typically an already-rendered strip).
 */
function resolveCollarStripPlacement(dataX, size, productType) {
    const parsed = parsePatternDataX(dataX);
    const sizeKey = canonicalizePatternSize(size);
    if (!parsed || !sizeKey)
        return null;
    const match = scaleItems(parsed, productType).find((item) => item && canonicalizePatternSize(item.size) === sizeKey);
    if (!match) {
        return { ...exports.DEFAULT_PATTERN_STRIP_PLACEMENT };
    }
    return {
        scale: match.scale > 0 ? match.scale : 1,
        translateX: match.translateX,
        translateY: match.translateY,
    };
}
//# sourceMappingURL=portal.js.map