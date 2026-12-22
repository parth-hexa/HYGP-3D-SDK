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
exports.HarnessBase = HarnessBase;
exports.HarnessBelt = HarnessBelt;
exports.HarnessBottom = HarnessBottom;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const THREE = __importStar(require("three"));
function HarnessBase({ base, normalMap, }) {
    const sourceMaterial = base?.material instanceof THREE.MeshStandardMaterial ||
        base?.material instanceof THREE.MeshPhysicalMaterial
        ? base.material
        : null;
    if (normalMap) {
        normalMap.flipY = false;
    }
    const material = (0, react_1.useMemo)(() => {
        const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#000000'),
            envMap: sourceMaterial?.envMap ?? null,
            envMapIntensity: sourceMaterial?.envMap ? 6.5 : 0,
            metalness: 0.5,
            normalMap,
            normalScale: new THREE.Vector2(30.5, -30.5),
            roughness: 1,
            side: THREE.DoubleSide,
            toneMapped: false,
        });
        mat.needsUpdate = true;
        return mat;
    }, [normalMap, sourceMaterial]);
    (0, react_1.useEffect)(() => () => material.dispose(), [material]);
    if (!base) {
        return null;
    }
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: base.geometry, material: material, position: base.position, rotation: base.rotation, scale: base.scale }, base.uuid));
}
function HarnessBelt({ belts, beltNormalMap, }) {
    const sourceMaterial = belts?.material instanceof THREE.MeshStandardMaterial ||
        belts?.material instanceof THREE.MeshPhysicalMaterial
        ? belts.material
        : null;
    if (beltNormalMap) {
        beltNormalMap.flipY = false;
    }
    const material = (0, react_1.useMemo)(() => {
        const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#000'),
            envMap: sourceMaterial?.envMap ?? null,
            envMapIntensity: sourceMaterial?.envMap ? 6.5 : 0,
            metalness: 1,
            normalMap: beltNormalMap,
            normalScale: new THREE.Vector2(30.5, -30.5),
            roughness: 0.8,
            side: THREE.DoubleSide,
        });
        mat.needsUpdate = true;
        return mat;
    }, [beltNormalMap, sourceMaterial]);
    (0, react_1.useEffect)(() => () => material.dispose(), [material]);
    if (!belts) {
        return null;
    }
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: belts.geometry, material: material, position: belts.position, rotation: belts.rotation, scale: belts.scale }, belts.uuid));
}
function HarnessBottom({ bottom, baseColorMap, normalMap, metallicMap, }) {
    const sourceMaterial = bottom?.material instanceof THREE.MeshStandardMaterial ||
        bottom?.material instanceof THREE.MeshPhysicalMaterial
        ? bottom.material
        : null;
    [baseColorMap, normalMap, metallicMap].forEach((texture) => {
        if (texture) {
            texture.flipY = false;
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(5, 5);
        }
    });
    if (baseColorMap)
        baseColorMap.colorSpace = THREE.SRGBColorSpace;
    const material = (0, react_1.useMemo)(() => {
        const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#e8e8e8'),
            envMap: sourceMaterial?.envMap ?? null,
            map: baseColorMap,
            metalness: 0,
            metalnessMap: metallicMap,
            normalMap,
            normalScale: new THREE.Vector2(30.5, -30.5),
            roughness: 1,
            side: THREE.DoubleSide,
        });
        mat.needsUpdate = true;
        return mat;
    }, [baseColorMap, normalMap, metallicMap, sourceMaterial]);
    (0, react_1.useEffect)(() => () => material.dispose(), [material]);
    if (!bottom) {
        return null;
    }
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: bottom.geometry, material: material, position: bottom.position, rotation: bottom.rotation, scale: bottom.scale }, bottom.uuid));
}
//# sourceMappingURL=harness.js.map