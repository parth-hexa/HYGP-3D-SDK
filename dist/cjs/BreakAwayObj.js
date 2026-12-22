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
exports.BreakAwayObj = BreakAwayObj;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const THREE = __importStar(require("three"));
function BreakAwayObj({ mesh, breakawayColor = '#1a4f8a', roughness = 0.3, metalness = 0, clearcoat = 1, clearcoatRoughness = 0.5, reflectivity = 0.6, specularIntensity = 0.5, }) {
    const matRef = (0, react_1.useRef)(new THREE.MeshPhysicalMaterial({
        clearcoat,
        clearcoatRoughness,
        color: new THREE.Color(breakawayColor),
        metalness,
        reflectivity,
        roughness,
        specularIntensity,
    }));
    (0, react_1.useEffect)(() => {
        const mat = matRef.current;
        return () => {
            mat.dispose();
        };
    }, []);
    (0, react_1.useEffect)(() => {
        const mat = matRef.current;
        mat.color.set(breakawayColor);
        mat.roughness = roughness;
        mat.metalness = metalness;
        mat.clearcoat = clearcoat;
        mat.clearcoatRoughness = clearcoatRoughness;
        mat.reflectivity = reflectivity;
        mat.specularIntensity = specularIntensity;
        mat.needsUpdate = true;
    }, [
        breakawayColor,
        roughness,
        metalness,
        clearcoat,
        clearcoatRoughness,
        reflectivity,
        specularIntensity,
    ]);
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: mesh.geometry, material: matRef.current, position: mesh.position, rotation: mesh.rotation, scale: mesh.scale }));
}
//# sourceMappingURL=BreakAwayObj.js.map