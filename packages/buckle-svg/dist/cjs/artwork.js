"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SvgSizeConverter = void 0;
class SvgSizeConverter {
    static convert(svg, targetWidthMm) {
        if (targetWidthMm !== 15 &&
            targetWidthMm !== 20 &&
            targetWidthMm !== 25 &&
            targetWidthMm !== 30) {
            throw new Error('Target SVG width must be 15, 20, 25, or 30 mm.');
        }
        const root = SvgSizeConverter.SVG_ROOT.exec(svg);
        if (!root)
            throw new Error('Expected an SVG document with an opening <svg> tag.');
        const [openingTag, prefix, attributes, closing] = root;
        const values = new Map();
        attributes.replace(SvgSizeConverter.ATTRIBUTE, (attribute, _space, name, _equals, _quoted, double, single) => {
            if (double !== undefined)
                values.set(name, double);
            else if (single !== undefined)
                values.set(name, single);
            return attribute;
        });
        const width = values.get('width');
        const height = values.get('height');
        const viewBox = values.get('viewBox');
        if (width === undefined && viewBox === undefined) {
            throw new Error('SVG must specify a width or a viewBox.');
        }
        const widthPx = width === undefined
            ? SvgSizeConverter.SOURCE_WIDTH_MM * SvgSizeConverter.PX_PER_MM
            : SvgSizeConverter.lengthInPixels(width, 'width');
        // Allow rounding in SVG exports that express 30 mm in pixels or points.
        if (Math.abs(widthPx / SvgSizeConverter.PX_PER_MM - SvgSizeConverter.SOURCE_WIDTH_MM) > 0.01) {
            throw new Error('Source SVG must be 30 mm wide.');
        }
        const ratio = viewBox === undefined
            ? undefined
            : SvgSizeConverter.viewBoxRatio(viewBox);
        if (height === undefined && ratio === undefined) {
            throw new Error('SVG must specify a height or a viewBox.');
        }
        const heightPx = height === undefined
            ? widthPx * (ratio ?? 0)
            : SvgSizeConverter.lengthInPixels(height, 'height');
        const targetHeightMm = targetWidthMm * (heightPx / widthPx);
        if (!Number.isFinite(targetHeightMm) || targetHeightMm <= 0) {
            throw new Error('SVG aspect ratio produces an invalid height.');
        }
        const dimensions = new Map([
            ['width', `${targetWidthMm}mm`],
            ['height', `${Number(targetHeightMm.toPrecision(15))}mm`],
        ]);
        let resized = attributes.replace(SvgSizeConverter.ATTRIBUTE, (attribute, space, name, equals, quoted) => {
            const value = dimensions.get(name);
            if (value === undefined)
                return attribute;
            dimensions.delete(name);
            const quote = quoted[0];
            return `${space}${name}${equals}${quote}${value}${quote}`;
        });
        for (const [name, value] of dimensions)
            resized += ` ${name}="${value}"`;
        if (viewBox === undefined)
            resized += ` viewBox="0 0 ${widthPx} ${heightPx}"`;
        return `${prefix}${resized}${closing}${svg.slice(openingTag.length)}`;
    }
    static convertAll(svg) {
        return {
            15: SvgSizeConverter.convert(svg, 15),
            20: SvgSizeConverter.convert(svg, 20),
            25: SvgSizeConverter.convert(svg, 25),
        };
    }
    static lengthInPixels(value, name) {
        const match = SvgSizeConverter.LENGTH.exec(value.trim());
        if (!match)
            throw new Error(`SVG ${name} must be an absolute length.`);
        const pixels = Number(match[1]) *
            SvgSizeConverter.PX_PER_UNIT[(match[2] || 'px').toLowerCase()];
        if (!Number.isFinite(pixels) || pixels <= 0) {
            throw new Error(`SVG ${name} must be positive and finite.`);
        }
        return pixels;
    }
    static viewBoxRatio(value) {
        const coordinates = value.trim().split(/[\s,]+/);
        const [x, y, width, height] = coordinates.map(Number);
        if (coordinates.length !== 4 ||
            !coordinates.every((part) => SvgSizeConverter.NUMBER_PATTERN.test(part)) ||
            ![x, y, width, height].every(Number.isFinite) ||
            width <= 0 ||
            height <= 0) {
            throw new Error('SVG viewBox must contain four numbers and have positive dimensions.');
        }
        return height / width;
    }
}
exports.SvgSizeConverter = SvgSizeConverter;
SvgSizeConverter.SOURCE_WIDTH_MM = 30;
SvgSizeConverter.PX_PER_INCH = 96;
SvgSizeConverter.PX_PER_MM = SvgSizeConverter.PX_PER_INCH / 25.4;
SvgSizeConverter.NUMBER = String.raw `[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?`;
SvgSizeConverter.NUMBER_PATTERN = new RegExp(`^${SvgSizeConverter.NUMBER}$`);
SvgSizeConverter.LENGTH = new RegExp(`^(${SvgSizeConverter.NUMBER})(mm|cm|q|in|px|pt|pc)?$`, 'i');
SvgSizeConverter.PX_PER_UNIT = {
    cm: SvgSizeConverter.PX_PER_MM * 10,
    in: SvgSizeConverter.PX_PER_INCH,
    mm: SvgSizeConverter.PX_PER_MM,
    pc: SvgSizeConverter.PX_PER_INCH / 6,
    pt: SvgSizeConverter.PX_PER_INCH / 72,
    px: 1,
    q: SvgSizeConverter.PX_PER_MM / 4,
};
// Scan only the document prolog and opening SVG tag. Artwork stays verbatim.
SvgSizeConverter.SVG_ROOT = /^(\s*(?:(?:<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE\s+(?:"[^"]*"|'[^']*'|[^"'\u005B>])*>)\s*)*<(?:[\w.-]+:)?svg)(?=[\s/>])((?:\s+[^\s=<>/'"]+\s*=\s*(?:"[^"]*"|'[^']*'))*)(\s*\/?>)/;
SvgSizeConverter.ATTRIBUTE = /(\s+)([^\s=<>/'"]+)(\s*=\s*)("([^"]*)"|'([^']*)')/g;
//# sourceMappingURL=artwork.js.map