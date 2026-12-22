import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { GlassObj } from './GlassObj.js';
import { PlasticObj } from './PlasticObj.js';
import { MetalObj } from './MetalObj.js';
import { BreakAwayObj } from './BreakAwayObj.js';
export function hardwareFinish(name, material) {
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
export function Hardware({ parts, material, metalColor, plasticColor, envMap, logoTexture, }) {
    return (_jsx(_Fragment, { children: Object.keys(parts).map((name) => {
            const mesh = parts[name];
            if (!mesh)
                return null;
            switch (hardwareFinish(name, material)) {
                case 'metal':
                    return (_jsx(MetalObj, { mesh: mesh, metalColor: name === 'aLink' || name === 'dLink' ? '#fff' : metalColor, isDoubleSided: name === 'Hook' }, mesh.uuid));
                case 'plastic':
                    return (_jsx(PlasticObj, { mesh: mesh, color: plasticColor, envMap: envMap }, mesh.uuid));
                case 'glass':
                    return (_jsx(GlassObj, { mesh: mesh, envMap: envMap, logoTexture: logoTexture }, mesh.uuid));
                case 'breakaway':
                    return (_jsx(BreakAwayObj, { mesh: mesh, breakawayColor: "#000" }, mesh.uuid));
                default:
                    return null;
            }
        }) }));
}
//# sourceMappingURL=hardware.js.map