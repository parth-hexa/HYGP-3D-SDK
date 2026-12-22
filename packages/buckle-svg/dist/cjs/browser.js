"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateArtworkSet = generateArtworkSet;
const artwork_js_1 = require("./artwork.js");
// Static geometry only. No CSS, executable content, or resource references.
const elements = new Set('svg g path rect circle ellipse polygon polyline line title desc defs'.split(' '));
const attributes = new Set('xmlns xmlns:xlink id viewBox width height x y x1 x2 y1 y2 cx cy r rx ry d points transform fill fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-opacity stroke-opacity opacity vector-effect preserveAspectRatio'.split(' '));
function generateArtworkSet(xml, parser = new DOMParser()) {
    if (new TextEncoder().encode(xml).length > 4_000_000 ||
        /<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(xml))
        throw Error('Unsupported SVG document');
    const doc = parser.parseFromString(xml, 'image/svg+xml');
    const root = doc.documentElement;
    if (root.nodeName !== 'svg' || doc.querySelector('parsererror'))
        throw Error('Invalid SVG');
    let count = 0;
    function check(node, depth) {
        if (depth > 48 ||
            ++count > 10000 ||
            node.namespaceURI !== 'http://www.w3.org/2000/svg' ||
            !elements.has(node.nodeName))
            throw Error('Unsupported SVG element');
        for (const a of Array.from(node.attributes)) {
            if (!attributes.has(a.name) ||
                a.value.length > 500000 ||
                /url\s*\(|\\|\/\*/i.test(a.value))
                throw Error('Unsupported SVG attribute');
        }
        for (const child of Array.from(node.children))
            check(child, depth + 1);
    }
    check(root, 0);
    if (root.hasAttribute('viewBox')) {
        root.removeAttribute('width');
        root.removeAttribute('height');
    }
    const normalized = root.outerHTML;
    return {
        ...artwork_js_1.SvgSizeConverter.convertAll(normalized),
        30: artwork_js_1.SvgSizeConverter.convert(normalized, 30),
    };
}
//# sourceMappingURL=browser.js.map