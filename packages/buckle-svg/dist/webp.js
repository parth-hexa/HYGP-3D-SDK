import { BUCKLE_DIMENSIONS } from './dimensions.js';
export const SIZES = Object.fromEntries(Object.entries(BUCKLE_DIMENSIONS).map(([key, dim]) => [
    key,
    { width: dim.widthMm, height: dim.heightMm },
]));
export const DEFAULT_PIXELS_PER_MM = 200; // 200 px/mm standard laser engraving density
export const DEFAULT_ROTATE_DEGREES = 180;
export const DEFAULT_FILL_COLOR = '#000000';
export const DEFAULT_FONT_FAMILY = 'sans-serif';
export const DEFAULT_FONT_WEIGHT = '400';
export const DEFAULT_QUALITY = 0.92;
export const DEFAULT_SIZE_KEY = 'MW';
export const BUCKLE_SIZES = BUCKLE_DIMENSIONS;
/**
 * Extracts and filters lines 1-4 from input, discarding trailing empty lines.
 */
export function extractLines(input) {
    const defaultFont = input.fontName || DEFAULT_FONT_FAMILY;
    const raw = [
        {
            fontFamily: input.line1Font || defaultFont,
            fontUrl: input.line1FontUrl,
            fontWeight: DEFAULT_FONT_WEIGHT,
            text: input.line1?.trim() ?? '',
        },
        {
            fontFamily: input.line2Font || defaultFont,
            fontUrl: input.line2FontUrl,
            fontWeight: DEFAULT_FONT_WEIGHT,
            text: input.line2?.trim() ?? '',
        },
        {
            fontFamily: input.line3Font || defaultFont,
            fontUrl: input.line3FontUrl,
            fontWeight: DEFAULT_FONT_WEIGHT,
            text: input.line3?.trim() ?? '',
        },
        {
            fontFamily: input.line4Font || defaultFont,
            fontUrl: input.line4FontUrl,
            fontWeight: DEFAULT_FONT_WEIGHT,
            text: input.line4?.trim() ?? '',
        },
    ];
    // A line without its own font file uses the file of a line in the same font, else the first
    // line that has one: rendered by name alone, fontconfig would pick any font already loaded.
    const withFile = raw.filter((l) => l.fontUrl);
    for (const l of raw) {
        if (l.fontUrl)
            continue;
        l.fontUrl =
            (withFile.find((o) => o.fontFamily === l.fontFamily) ?? withFile[0])
                ?.fontUrl ?? null;
    }
    let lastNonEmpty = raw.length - 1;
    while (lastNonEmpty >= 0 && !raw[lastNonEmpty].text) {
        lastNonEmpty--;
    }
    return raw.slice(0, lastNonEmpty + 1);
}
/**
 * Proportionally fits an image bounding box into a target bounding box.
 */
export function fitImageToBox(inOldSize, inNewSize) {
    const cWidth = inOldSize.width;
    const cHeight = inOldSize.height;
    if (cHeight <= 0 || cWidth <= 0) {
        return {
            width: Math.round(inNewSize.width),
            height: Math.round(inNewSize.height),
        };
    }
    const cRatio = cWidth / cHeight;
    let newWidth = inNewSize.width;
    let newHeight = inNewSize.width / cRatio;
    if (newHeight > inNewSize.height) {
        newHeight = inNewSize.height;
        newWidth = inNewSize.height * cRatio;
    }
    return {
        width: Math.max(1, Math.round(newWidth)),
        height: Math.max(1, Math.round(newHeight)),
    };
}
/**
 * Wraps generated WebP Data URL or CDN URL into an SVG wrapper tag.
 */
export function wrapWebpInSvg(webpDataUrl, widthMm, heightMm, viewBoxW, viewBoxH) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${viewBoxW} ${viewBoxH}" preserveAspectRatio="xMidYMid meet" overflow="visible" style="overflow: visible;">
  <image href="${webpDataUrl}" x="0" y="0" width="${viewBoxW}" height="${viewBoxH}" />
</svg>`;
}
export function webpDimensions(input) {
    let mappedSize = (input.sizeName || DEFAULT_SIZE_KEY).trim().toUpperCase();
    if (input.productType?.toUpperCase() === 'CAT_COLLAR' ||
        input.productType?.toLowerCase().includes('cat')) {
        if (mappedSize === 'SM')
            mappedSize = 'XS';
        else if (mappedSize === 'LG')
            mappedSize = 'SM';
    }
    const baseDimension = SIZES[mappedSize] || SIZES[DEFAULT_SIZE_KEY];
    const buckleDimension = BUCKLE_SIZES[mappedSize] || BUCKLE_SIZES.SM;
    const pixelsPerMm = input.pixelsPerMm ??
        (buckleDimension.viewBoxW / buckleDimension.widthMm ||
            DEFAULT_PIXELS_PER_MM);
    const renderWidth = Math.max(1, Math.round(baseDimension.width * pixelsPerMm));
    const renderHeight = Math.max(1, Math.round(baseDimension.height * pixelsPerMm));
    return { mappedSize, baseDimension, pixelsPerMm, renderWidth, renderHeight };
}
//# sourceMappingURL=webp.js.map