"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.collarStripCrop = collarStripCrop;
exports.flatCollarUV = flatCollarUV;
exports.computeUV = computeUV;
exports.endUserScale = endUserScale;
exports.planTexture = planTexture;
exports.resolveEndUserTransform = resolveEndUserTransform;
exports.resolveExplicitTransform = resolveExplicitTransform;
__exportStar(require("./portal.js"), exports);
__exportStar(require("./sizes.js"), exports);
__exportStar(require("./designer.js"), exports);
/** Crop window inside the 3×3 grid, in source pixels. */
function collarStripCrop(imageWidth, imageHeight, placement, heightRepeat = 1) {
    if (![imageWidth, imageHeight, heightRepeat, placement.scale].every((v) => Number.isFinite(v) && v > 0) ||
        ![placement.translateX, placement.translateY].every(Number.isFinite))
        throw new RangeError('Invalid placement');
    const cropWidth = imageWidth;
    const cropHeight = placement.scale * imageHeight * heightRepeat;
    return {
        sh: cropHeight,
        sw: cropWidth,
        sx: imageWidth * 1.5 -
            cropWidth / 2 +
            placement.translateX * (imageWidth / 2),
        sy: imageHeight * 1.5 -
            cropHeight / 2 +
            placement.translateY * (imageHeight / 2),
    };
}
/** Continue the collar crop outside v=[0,1] by wrapping the whole source tile.
 * The center strip still samples the same pixels as the cropped 3D map. */
function flatCollarUV(tile, placement) {
    const crop = collarStripCrop(tile.width, tile.height, placement);
    // The middle tile of the 3x3 grid starts at (width, height).
    return {
        repeat: [crop.sh / tile.width, crop.sh / tile.height],
        offset: [crop.sx / tile.width - 1, crop.sy / tile.height - 1],
    };
}
function computeUV(grid, scale, x, y, wideProduct) {
    collarStripCrop(grid.width, grid.height, {
        scale,
        translateX: x,
        translateY: y,
    });
    const aspect = grid.width / grid.height;
    const repeat = wideProduct && aspect > 1
        ? [scale, scale * aspect]
        : [scale / aspect, scale];
    return { repeat, offset: [x / 6, y / 6] };
}
function endUserScale(value, legacy = false) {
    if (!Number.isFinite(value))
        throw Error('Invalid scale');
    return !legacy && value === 1 ? 1.005 : Math.max(0.01, Math.min(2, value));
}
function planTexture(input) {
    const { width, height, placement, sourceKind, output, wideProduct = false, } = input;
    const crop = collarStripCrop(width, height, placement, placement.heightRepeat);
    if (![crop.sw, crop.sh, crop.sx, crop.sy].every(Number.isFinite))
        throw Error('Invalid crop');
    if (output === 'portal-cell' &&
        (sourceKind === 'rendered-strip' ||
            (sourceKind === 'auto-portal' && width / height >= 2.5))) {
        const translateY = placement.translateY % 2;
        if (!translateY)
            return { kind: 'original' };
        Object.assign(crop, collarStripCrop(width, height, { scale: 1, translateX: 0, translateY }));
    }
    if (output === 'legacy-grid')
        return {
            kind: 'draw',
            crop: { sx: 0, sy: 0, sw: 3 * width, sh: 3 * height },
            logicalWidth: 3 * width,
            logicalHeight: 3 * height,
            copies: 1,
            uv: computeUV(input, placement.scale, placement.translateX, placement.translateY, wideProduct),
        };
    const copies = output === 'designer-strip' ? Math.ceil(crop.sh / crop.sw) * 4 : 1;
    return {
        kind: 'draw',
        crop,
        copies,
        logicalWidth: copies * crop.sw,
        logicalHeight: crop.sh,
        uv: output === 'cropped-map'
            ? computeUV({ width: crop.sw, height: crop.sh }, 1, 0, 0, wideProduct)
            : undefined,
    };
}
const sizes_js_1 = require("./sizes.js");
function resolveEndUserTransform({ dataX, currentSize, productKey, useLegacyBandanaTransform: bandana, useLegacyHarnessTransform: harness, }) {
    if (!currentSize)
        return null;
    const collar = productKey === 'DOG_COLLAR' || productKey === 'CAT_COLLAR';
    const entry = bandana
        ? sizes_js_1.EndUserSizes.resolveLegacyBandanaEntry(sizes_js_1.EndUserSizes.parseBandanaSizeEntries(dataX), currentSize)
        : harness
            ? sizes_js_1.EndUserSizes.resolveLegacyHarnessEntry(sizes_js_1.EndUserSizes.parseHarnessSizeEntries(dataX), currentSize === 'XLARGE' ? 'EXTRA_LARGE' : currentSize)
            : sizes_js_1.EndUserSizes.resolveClampedSizeEntry(collar
                ? sizes_js_1.EndUserSizes.parseCollarSizeEntries(dataX)
                : sizes_js_1.EndUserSizes.parseSizeEntries(dataX, productKey), currentSize);
    const legacy = Boolean(bandana || harness);
    return {
        textureScale: endUserScale(entry.scale ?? 1, legacy),
        translateX: entry.translateX ?? 0,
        translateY: entry.translateY ?? 0,
        useLegacyUvTransform: legacy,
    };
}
/**
 * Transform for an explicit placement (scale, translateX, translateY), using the
 * same scale rules as resolveEndUserTransform for a matching dataX row.
 */
function resolveExplicitTransform(placement, legacy = false) {
    if (![placement.scale, placement.translateX, placement.translateY].every(Number.isFinite))
        throw new RangeError('Invalid placement');
    return {
        textureScale: endUserScale(placement.scale, legacy),
        translateX: placement.translateX,
        translateY: placement.translateY,
        useLegacyUvTransform: legacy,
    };
}
//# sourceMappingURL=index.js.map