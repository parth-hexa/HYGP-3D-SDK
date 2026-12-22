import { jsx as _jsx } from "react/jsx-runtime";
import { createMetalMaterial } from './materials.js';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
export function MetalObj({ mesh, metalColor = '#aaaaaa', metalness = 1, roughness = 0, isDoubleSided = false, }) {
    const [material] = useState(() => createMetalMaterial(metalColor, metalness, roughness));
    useEffect(() => {
        const mat = material;
        return () => {
            mat.dispose();
        };
    }, [material]);
    useEffect(() => {
        const mat = material;
        mat.color.set(metalColor);
        mat.metalness = metalness;
        mat.roughness = roughness;
        mat.side = isDoubleSided ? THREE.DoubleSide : THREE.FrontSide;
        mat.needsUpdate = true;
    }, [material, metalColor, metalness, roughness, isDoubleSided]);
    return (_jsx("mesh", { geometry: mesh.geometry, material: material, position: mesh.position, rotation: mesh.rotation, scale: mesh.scale }));
}
//# sourceMappingURL=MetalObj.js.map