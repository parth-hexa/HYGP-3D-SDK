import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
function markMaterialNeedsUpdate(material) {
    if (Array.isArray(material)) {
        material.forEach((entry) => {
            entry.needsUpdate = true;
        });
        return;
    }
    material.needsUpdate = true;
}
export function StitchMeshes({ meshes, normal, alpha, }) {
    const stitchingMaterial = useMemo(() => {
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
    useEffect(() => {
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
    useEffect(() => {
        return () => {
            stitchingMaterial?.dispose();
        };
    }, [stitchingMaterial]);
    return (_jsx(_Fragment, { children: meshes.map((mesh) => (_jsx("primitive", { object: mesh }, mesh.uuid))) }));
}
//# sourceMappingURL=stitches.js.map