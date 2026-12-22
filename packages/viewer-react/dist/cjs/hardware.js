"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hardwareFinish = hardwareFinish;
exports.Hardware = Hardware;
const jsx_runtime_1 = require("react/jsx-runtime");
const GlassObj_js_1 = require("./GlassObj.js");
const PlasticObj_js_1 = require("./PlasticObj.js");
const MetalObj_js_1 = require("./MetalObj.js");
const BreakAwayObj_js_1 = require("./BreakAwayObj.js");
function hardwareFinish(name, material) {
    switch (name) {
        case 'Cat_Buckle':
            return material === 'BREAKAWAY' ? 'breakaway' : null;
        case 'Buckle':
            return material === 'BREAKAWAY'
                ? null
                : material === 'METAL'
                    ? 'metal'
                    : 'plastic';
        case 'Tri_Glide':
            return material === 'PLASTIC' ? 'plastic' : 'metal';
        case 'glass':
        case 'Glass':
            return 'glass';
        case 'buckle1':
        case 'buckle2':
        case 'triGlide1':
        case 'triGlide2':
            return 'plastic';
        case 'Hook':
        case 'aLink':
        case 'dLink':
        case 'D_Ring':
        case 'Tri_Glide1':
        case 'Tri_Glide2':
            return 'metal';
        default:
            return null;
    }
}
function Hardware({ parts, material, metalColor, plasticColor, envMap, logoTexture, }) {
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: Object.keys(parts).map((name) => {
            const mesh = parts[name];
            if (!mesh)
                return null;
            switch (hardwareFinish(name, material)) {
                case 'metal':
                    return ((0, jsx_runtime_1.jsx)(MetalObj_js_1.MetalObj, { mesh: mesh, metalColor: name === 'aLink' || name === 'dLink' ? '#fff' : metalColor, isDoubleSided: name === 'Hook' }, mesh.uuid));
                case 'plastic':
                    return ((0, jsx_runtime_1.jsx)(PlasticObj_js_1.PlasticObj, { mesh: mesh, color: plasticColor, envMap: envMap }, mesh.uuid));
                case 'glass':
                    return ((0, jsx_runtime_1.jsx)(GlassObj_js_1.GlassObj, { mesh: mesh, envMap: envMap, logoTexture: logoTexture }, mesh.uuid));
                case 'breakaway':
                    return ((0, jsx_runtime_1.jsx)(BreakAwayObj_js_1.BreakAwayObj, { mesh: mesh, breakawayColor: "#000" }, mesh.uuid));
                default:
                    return null;
            }
        }) }));
}
//# sourceMappingURL=hardware.js.map