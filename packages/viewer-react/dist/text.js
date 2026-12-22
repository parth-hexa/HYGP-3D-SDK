import { jsx as _jsx } from "react/jsx-runtime";
import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
export function WebbingTextSurface({ mesh, texture, envMap, side, }) {
    const map = useMemo(() => {
        const clone = texture.clone();
        clone.colorSpace = THREE.SRGBColorSpace;
        clone.flipY = false;
        clone.needsUpdate = true;
        return clone;
    }, [texture]);
    useEffect(() => () => map.dispose(), [map]);
    return (_jsx("group", { children: _jsx("mesh", { geometry: mesh.geometry, position: mesh.position, rotation: mesh.rotation, scale: mesh.scale, children: _jsx("meshPhysicalMaterial", { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, roughness: 0.8, metalness: 1, envMap: envMap, envMapIntensity: envMap ? 6.5 : 1, side: side ? THREE.DoubleSide : THREE.FrontSide }) }) }));
}
//# sourceMappingURL=text.js.map