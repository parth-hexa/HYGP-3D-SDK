"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.engravingSlots = engravingSlots;
// Slot heights are fractional until the host rasterizer composites them.
function engravingSlots(noOfLines, renderHeight, pixelsPerMm) {
    const DIST_PX = 0.5 * pixelsPerMm; // 0.5 mm spacing scaled to pixel density
    const WHITE_SPACE = 0.3;
    let firstLineH = renderHeight * (1 - 0.2 * (noOfLines - 1));
    let otherLineH = renderHeight * 0.2 - DIST_PX;
    if (noOfLines <= 2) {
        firstLineH *= 1 - WHITE_SPACE;
        otherLineH = renderHeight * 0.2;
    }
    const heights = Array.from({ length: noOfLines }, (_, i) => i === 0 ? firstLineH : otherLineH);
    const totalH = heights.reduce((sum, h) => sum + h, 0) + DIST_PX * (noOfLines - 1);
    let cursor = noOfLines <= 2 ? (renderHeight - totalH + DIST_PX) / 2 : 0;
    return heights.map((height) => {
        const top = cursor;
        cursor += height + DIST_PX;
        return { top, height };
    });
}
//# sourceMappingURL=layout.js.map