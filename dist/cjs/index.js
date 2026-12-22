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
exports.estimateTextUnits = estimateTextUnits;
exports.generateEngravingSvg = generateEngravingSvg;
/**
 * Physical buckle dimensions and SVG viewBox coordinates.
 * Lambda preview profile. Physical production dimensions are unverified.
 * - viewBox coordinate scale: 200 units per mm.
 */
const dimensions_js_1 = require("./dimensions.js");
__exportStar(require("./dimensions.js"), exports);
__exportStar(require("./layout.js"), exports);
__exportStar(require("./webp.js"), exports);
function escapeXml(unsafe) {
    if (!unsafe)
        return '';
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
/**
 * Character-weighted width estimation for buckle engraving fonts.
 * Accounts for wide capitals (M, W, O, G, etc.), uppercase vs lowercase,
 * numbers, and punctuation, with safety margin to prevent any text clipping.
 */
function estimateTextUnits(text) {
    let units = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (/[MW]/.test(char)) {
            units += 1.05; // Extra wide capital letters
        }
        else if (/[mw]/.test(char)) {
            units += 0.8;
        }
        else if (/[CDGNOQU]/.test(char)) {
            units += 0.85; // Wide round capital letters
        }
        else if (/[ABEFHKPRSTVXYZ]/.test(char)) {
            units += 0.78; // Standard capital letters
        }
        else if (/[ijlrtfI]/.test(char)) {
            units += 0.38; // Narrow glyphs
        }
        else if (/[a-z]/.test(char)) {
            units += 0.54; // Standard lowercase
        }
        else {
            // Digits (0-9), hyphens, spaces, dots, and other punctuation
            units += 0.56;
        }
    }
    return units;
}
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
function generateEngravingSvg(input) {
    const { line1, line2, line3, line4, fontName = 'Roboto', line1Font, line2Font, line3Font, line4Font, line1FontUrl, line2FontUrl, line3FontUrl, line4FontUrl, sizeName = 'SM', productType = null, } = input;
    const defaultFont = fontName?.trim() || 'Roboto';
    const rawLines = [
        {
            text: line1?.trim() || '',
            font: line1Font?.trim() || defaultFont,
            fontUrl: line1FontUrl?.trim() || null,
            lineIndex: 1,
            stretch: false,
        },
        {
            text: line2?.trim() || '',
            font: line2Font?.trim() || defaultFont,
            fontUrl: line2FontUrl?.trim() || null,
            lineIndex: 2,
            stretch: false,
        },
        {
            text: line3?.trim() || '',
            font: line3Font?.trim() || defaultFont,
            fontUrl: line3FontUrl?.trim() || null,
            lineIndex: 3,
            stretch: false,
        },
        {
            text: line4?.trim() || '',
            font: line4Font?.trim() || defaultFont,
            fontUrl: line4FontUrl?.trim() || null,
            lineIndex: 4,
            stretch: false,
        },
    ];
    const activeLines = rawLines.filter((l) => l.text.length > 0);
    if (activeLines.length === 0) {
        return null;
    }
    // Size mapping (CAT_COLLAR: SM -> XS, LG -> SM)
    let mappedSize = (sizeName || 'SM').trim().toUpperCase();
    if (productType?.toUpperCase() === 'CAT_COLLAR') {
        if (mappedSize === 'SM')
            mappedSize = 'XS';
        else if (mappedSize === 'LG')
            mappedSize = 'SM';
    }
    const dim = dimensions_js_1.BUCKLE_DIMENSIONS[mappedSize] || dimensions_js_1.BUCKLE_DIMENSIONS.SM;
    const numLines = activeLines.length;
    const H = dim.viewBoxH;
    const W = dim.viewBoxW;
    const maxW = Math.round(W * 0.88); // Safe margin prevents clipping while maintaining standard proportions
    // Target font sizes based on line count
    let baseFs1 = 0;
    let baseFsSecondary = 0;
    if (numLines === 1) {
        baseFs1 = Math.round(H * 0.52);
    }
    else if (numLines === 2) {
        baseFs1 = Math.round(H * 0.44);
        baseFsSecondary = Math.round(H * 0.26);
    }
    else if (numLines === 3) {
        baseFs1 = Math.round(H * 0.32);
        baseFsSecondary = Math.round(H * 0.2);
    }
    else {
        // 4 lines
        baseFs1 = Math.round(H * 0.25);
        baseFsSecondary = Math.round(H * 0.17);
    }
    const getLineHeight = (fs) => Math.round(fs * 1.0);
    const gap = numLines > 1 ? Math.round(baseFsSecondary * 0.12) : 0;
    // Measure and adjust font sizes for text width constraints
    const lineFontSizes = activeLines.map((item, idx) => {
        const targetFs = idx === 0 ? baseFs1 : baseFsSecondary;
        // For very short words (<=3 chars), use traditional width so short names like "MAX" stay prominent
        const textUnits = item.text.length <= 3
            ? item.text.length * 0.56
            : estimateTextUnits(item.text);
        const estWidth = textUnits * targetFs;
        if (estWidth > maxW) {
            return Math.max(Math.round(maxW / textUnits), 14);
        }
        return targetFs;
    });
    // Re-scale if total height exceeds allowed height (86% of H)
    const lineHeights = lineFontSizes.map((fs) => getLineHeight(fs));
    let totalBlockH = lineHeights.reduce((sum, lh) => sum + lh, 0) + (numLines - 1) * gap;
    const maxAllowedH = Math.round(H * 0.86);
    let effectiveGap = gap;
    if (totalBlockH > maxAllowedH) {
        const scale = maxAllowedH / totalBlockH;
        for (let i = 0; i < lineFontSizes.length; i++) {
            lineFontSizes[i] = Math.max(Math.round(lineFontSizes[i] * scale), 14);
            lineHeights[i] = getLineHeight(lineFontSizes[i]);
        }
        effectiveGap = Math.round(gap * scale);
        totalBlockH =
            lineHeights.reduce((sum, lh) => sum + lh, 0) +
                (numLines - 1) * effectiveGap;
    }
    // Vertically center the entire text block within H
    let currentY = Math.round((H - totalBlockH) / 2);
    const centerX = Math.round(W / 2);
    // Build unique fonts map for S3 @font-face rules
    const uniqueFonts = new Map();
    activeLines.forEach((l) => {
        if (l.font && !uniqueFonts.has(l.font.toLowerCase())) {
            uniqueFonts.set(l.font.toLowerCase(), {
                fontName: l.font,
                fontUrl: l.fontUrl,
            });
        }
    });
    const fontFaces = [];
    const lineStyles = [];
    uniqueFonts.forEach(({ fontName: fName, fontUrl: fUrl }) => {
        if (fUrl) {
            // Determine format from URL extension (.otf, .ttf, .woff, .woff2)
            const isOtf = fUrl.toLowerCase().endsWith('.otf');
            const isWoff2 = fUrl.toLowerCase().endsWith('.woff2');
            const isWoff = fUrl.toLowerCase().endsWith('.woff');
            const formatStr = isOtf
                ? 'format("opentype")'
                : isWoff2
                    ? 'format("woff2")'
                    : isWoff
                        ? 'format("woff")'
                        : 'format("truetype")';
            fontFaces.push(`    @font-face {
      font-family: "${escapeXml(fName)}";
      src: url("${escapeXml(fUrl)}") ${formatStr};
      font-weight: 400 700;
      font-style: normal;
      font-display: swap;
    }`);
        }
    });
    activeLines.forEach((item) => {
        lineStyles.push(`    .line-${item.lineIndex} {
      font-family: "${escapeXml(item.font)}", "${escapeXml(defaultFont)}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }`);
    });
    const textElements = activeLines.map((item, idx) => {
        const fs = lineFontSizes[idx];
        const lh = lineHeights[idx];
        const centerY = Math.round(currentY + lh / 2);
        currentY += lh + effectiveGap;
        const fontAttr = `&quot;${escapeXml(item.font)}&quot;, &quot;${escapeXml(defaultFont)}&quot;, -apple-system, BlinkMacSystemFont, &quot;Segoe UI&quot;, Roboto, Arial, sans-serif`;
        return `  <text class="engraving-text line-${item.lineIndex}" font-family="${fontAttr}" x="${centerX}" y="${centerY}" font-size="${fs}">${escapeXml(item.text)}</text>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${dim.widthMm}mm" height="${dim.heightMm}mm" viewBox="0 0 ${W} ${H}" overflow="visible" style="overflow: visible;">
  <defs>
    <style>
${fontFaces.length > 0 ? fontFaces.join('\n') + '\n' : ''}    .engraving-text {
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
      fill: #111827;
      overflow: visible;
    }
${lineStyles.join('\n')}
    </style>
  </defs>
${textElements.join('\n')}
</svg>`;
}
__exportStar(require("./artwork.js"), exports);
//# sourceMappingURL=index.js.map