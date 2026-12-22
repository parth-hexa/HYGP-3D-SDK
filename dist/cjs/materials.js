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
exports.createDefaultMaterial = createDefaultMaterial;
exports.updateMaterial = updateMaterial;
exports.createMetalMaterial = createMetalMaterial;
exports.createPlasticMaterial = createPlasticMaterial;
exports.createColorTexture = createColorTexture;
exports.meshEnvironment = meshEnvironment;
const THREE = __importStar(require("three"));
const DEFAULT_COLOR = '#e8e8e8';
const ENV_MAP_INTENSITY = 6.5;
function createDefaultMaterial(options = {}) {
    return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(DEFAULT_COLOR),
        metalness: 1,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 0.8,
        ...options,
    });
}
function updateMaterial({ material, normalMap, map, envMap, side, }) {
    material.normalMap = normalMap;
    material.map = map;
    material.envMap = envMap;
    material.envMapIntensity = ENV_MAP_INTENSITY;
    material.side = side;
    material.needsUpdate = true;
}
function createMetalMaterial(color, metalness = 1, roughness = 0) {
    return new THREE.MeshPhysicalMaterial({ color, metalness, roughness });
}
function createPlasticMaterial(options) {
    return new THREE.MeshPhysicalMaterial({
        clearcoat: 0.3,
        clearcoatRoughness: 1,
        envMapIntensity: 1,
        metalness: 0,
        normalScale: new THREE.Vector2(0.8, -0.8),
        reflectivity: 1,
        roughness: 1,
        toneMapped: false,
        ...options,
    });
}
function createColorTexture(image) {
    const texture = new THREE.Texture(image);
    texture.needsUpdate = true;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return texture;
}
function meshEnvironment(mesh) {
    return mesh?.material instanceof THREE.MeshStandardMaterial
        ? mesh.material.envMap
        : null;
}
//# sourceMappingURL=materials.js.map