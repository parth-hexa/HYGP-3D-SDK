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
exports.PlasticObj = PlasticObj;
const jsx_runtime_1 = require("react/jsx-runtime");
const materials_js_1 = require("./materials.js");
const react_1 = require("react");
const THREE = __importStar(require("three"));
function PlasticObj({ mesh, color, envMap: envMapProp = null, roughness = 1, metalness = 0, clearcoat = 0.3, clearcoatRoughness = 1, reflectivity = 1, envMapIntensity = 1, specularIntensity = 1, normalScaleX = 0.8, normalScaleY = -0.8, }) {
    const srcMat = (0, react_1.useMemo)(() => {
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
            return mesh.material;
        }
        if (mesh.material instanceof THREE.MeshPhysicalMaterial) {
            return mesh.material;
        }
        return null;
    }, [mesh.material]);
    const matRef = (0, react_1.useRef)((0, materials_js_1.createPlasticMaterial)({
        ...(color !== undefined ? { color: new THREE.Color(color) } : {}),
        clearcoat,
        clearcoatRoughness,
        envMapIntensity,
        metalness,
        normalScale: new THREE.Vector2(normalScaleX, normalScaleY),
        reflectivity,
        roughness,
        specularIntensity,
        toneMapped: false,
        ...(srcMat?.normalMap ? { normalMap: srcMat.normalMap } : {}),
        ...(srcMat?.roughnessMap ? { roughnessMap: srcMat.roughnessMap } : {}),
        ...(srcMat?.metalnessMap ? { metalnessMap: srcMat.metalnessMap } : {}),
    }));
    (0, react_1.useEffect)(() => {
        const mat = matRef.current;
        return () => {
            mat.dispose();
        };
    }, []);
    (0, react_1.useEffect)(() => {
        const mat = matRef.current;
        if (color !== undefined)
            mat.color.set(color);
        mat.roughness = roughness;
        mat.metalness = metalness;
        mat.clearcoat = clearcoat;
        mat.clearcoatRoughness = clearcoatRoughness;
        mat.reflectivity = reflectivity;
        mat.envMapIntensity = envMapIntensity;
        mat.specularIntensity = specularIntensity;
        mat.normalScale.set(normalScaleX, normalScaleY);
        mat.toneMapped = false;
        mat.needsUpdate = true;
    }, [
        color,
        roughness,
        metalness,
        clearcoat,
        clearcoatRoughness,
        reflectivity,
        envMapIntensity,
        specularIntensity,
        normalScaleX,
        normalScaleY,
    ]);
    (0, react_1.useEffect)(() => {
        const mat = matRef.current;
        if (srcMat) {
            mat.normalMap = srcMat.normalMap;
            mat.roughnessMap = srcMat.roughnessMap;
            mat.metalnessMap = srcMat.metalnessMap;
            mat.needsUpdate = true;
        }
    }, [srcMat]);
    (0, react_1.useEffect)(() => {
        const nextEnvMap = envMapProp;
        if (nextEnvMap) {
            nextEnvMap.mapping = THREE.EquirectangularReflectionMapping;
        }
        matRef.current.envMap = nextEnvMap;
        matRef.current.needsUpdate = true;
    }, [envMapProp]);
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: mesh.geometry, material: matRef.current, position: mesh.position, rotation: mesh.rotation, scale: mesh.scale }));
}
//# sourceMappingURL=PlasticObj.js.map