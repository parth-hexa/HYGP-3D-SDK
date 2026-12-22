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
exports.engravingDimensions = engravingDimensions;
exports.EngravedBuckle = EngravedBuckle;
const jsx_runtime_1 = require("react/jsx-runtime");
const THREE = __importStar(require("three"));
function prepareDecalTexture(texture, isNormalMap = false) {
    if (!texture)
        return null;
    texture.colorSpace = isNormalMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.flipY = true;
    texture.needsUpdate = true;
    return texture;
}
function engravingDimensions(mesh, fallback) {
    if (mesh) {
        mesh.geometry.computeBoundingBox();
        const box = mesh.geometry.boundingBox;
        if (box) {
            const size = new THREE.Vector3();
            box.getSize(size);
            // Scale world units → pixels using a fixed density so text stays sharp.
            const PX_PER_UNIT = 40;
            return {
                height: Math.max(1, Math.round(size.y * PX_PER_UNIT)),
                width: Math.max(1, Math.round(size.x * PX_PER_UNIT)),
            };
        }
    }
    return { width: fallback.width, height: fallback.height };
}
function EngravedBuckle({ buckleMesh, planeMesh, texture, normalTexture, Decal, }) {
    const decalTexture = prepareDecalTexture(texture);
    const decalNormalTexture = prepareDecalTexture(normalTexture, true);
    planeMesh.geometry.computeBoundingBox();
    const size = planeMesh.geometry.boundingBox?.getSize(new THREE.Vector3());
    if (!decalTexture || !size)
        return null;
    const world = new THREE.Vector3();
    const planeQuat = new THREE.Quaternion();
    const buckleQuat = new THREE.Quaternion();
    const localQuat = new THREE.Quaternion();
    const euler = new THREE.Euler();
    planeMesh.getWorldPosition(world);
    planeMesh.getWorldQuaternion(planeQuat);
    buckleMesh.getWorldQuaternion(buckleQuat);
    const local = buckleMesh.worldToLocal(world.clone());
    localQuat.copy(buckleQuat).invert().multiply(planeQuat);
    euler.setFromQuaternion(localQuat);
    const localDecalPosition = [
        local.x,
        local.y,
        local.z,
    ];
    const localDecalRotation = [
        euler.x,
        euler.y,
        euler.z,
    ];
    // Project decal directly onto buckle mesh to avoid reprojection warping.
    return ((0, jsx_runtime_1.jsxs)("mesh", { geometry: buckleMesh.geometry, position: buckleMesh.position, rotation: buckleMesh.rotation, scale: buckleMesh.scale, children: [(0, jsx_runtime_1.jsx)("meshStandardMaterial", { transparent: true, opacity: 0, depthWrite: false }), (0, jsx_runtime_1.jsx)(Decal, { position: localDecalPosition, scale: [size.x, size.y, 5], rotation: localDecalRotation, children: (0, jsx_runtime_1.jsx)("meshPhysicalMaterial", { map: decalTexture, normalMap: decalNormalTexture ?? undefined, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, normalScale: new THREE.Vector2(1.05, 1.05) }) })] }));
}
//# sourceMappingURL=engraving.js.map