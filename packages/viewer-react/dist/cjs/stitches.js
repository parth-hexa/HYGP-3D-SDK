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
exports.StitchMeshes = StitchMeshes;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const THREE = __importStar(require("three"));
function markMaterialNeedsUpdate(material) {
    if (Array.isArray(material)) {
        material.forEach((entry) => {
            entry.needsUpdate = true;
        });
        return;
    }
    material.needsUpdate = true;
}
function StitchMeshes({ meshes, normal, alpha, }) {
    const stitchingMaterial = (0, react_1.useMemo)(() => {
        if (!normal || !alpha)
            return null;
        [normal, alpha].forEach((texture) => {
            texture.flipY = false;
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            texture.needsUpdate = true;
        });
        alpha.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshPhysicalMaterial({
            alphaMap: alpha,
            color: '#ffffff',
            normalMap: normal,
            side: THREE.DoubleSide,
            transparent: true,
        });
    }, [normal, alpha]);
    (0, react_1.useEffect)(() => {
        if (!stitchingMaterial)
            return;
        const originalMaterials = new Map();
        meshes.forEach((mesh) => {
            originalMaterials.set(mesh, mesh.material);
            mesh.material = stitchingMaterial;
            markMaterialNeedsUpdate(mesh.material);
        });
        return () => {
            originalMaterials.forEach((material, mesh) => {
                mesh.material = material;
                markMaterialNeedsUpdate(mesh.material);
            });
        };
    }, [meshes, stitchingMaterial]);
    (0, react_1.useEffect)(() => {
        return () => {
            stitchingMaterial?.dispose();
        };
    }, [stitchingMaterial]);
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: meshes.map((mesh) => ((0, jsx_runtime_1.jsx)("primitive", { object: mesh }, mesh.uuid))) }));
}
//# sourceMappingURL=stitches.js.map