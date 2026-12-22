import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import * as THREE from 'three';
export function Webbing({ mesh, material, }) {
    const meshList = Array.isArray(mesh) ? mesh : [mesh];
    return (_jsx(_Fragment, { children: meshList.map((entry, i) => entry instanceof THREE.Mesh ? (_jsx("mesh", { geometry: entry.geometry, material: material, position: entry.position, rotation: entry.rotation, scale: entry.scale, castShadow: true }, `${entry.uuid}-${i}`)) : (_jsx("mesh", { geometry: entry, material: material, castShadow: true }, i))) }));
}
//# sourceMappingURL=Webbing.js.map