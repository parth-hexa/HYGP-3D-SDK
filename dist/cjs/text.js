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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebbingTextSurface = WebbingTextSurface;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const THREE = __importStar(require("three"));
function WebbingTextSurface({ mesh, texture, envMap, side, }) {
    const map = (0, react_1.useMemo)(() => {
        const clone = texture.clone();
        clone.colorSpace = THREE.SRGBColorSpace;
        clone.flipY = false;
        clone.needsUpdate = true;
        return clone;
    }, [texture]);
    (0, react_1.useEffect)(() => () => map.dispose(), [map]);
    return ((0, jsx_runtime_1.jsx)("group", { children: (0, jsx_runtime_1.jsx)("mesh", { geometry: mesh.geometry, position: mesh.position, rotation: mesh.rotation, scale: mesh.scale, children: (0, jsx_runtime_1.jsx)("meshPhysicalMaterial", { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, roughness: 0.8, metalness: 1, envMap: envMap, envMapIntensity: envMap ? 6.5 : 1, side: side ? THREE.DoubleSide : THREE.FrontSide }) }) }));
}
//# sourceMappingURL=text.js.map