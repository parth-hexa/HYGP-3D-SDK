import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as THREE from 'three';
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
export function engravingDimensions(mesh, fallback) {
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
export function EngravedBuckle({ buckleMesh, planeMesh, texture, normalTexture, Decal, }) {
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
    return (_jsxs("mesh", { geometry: buckleMesh.geometry, position: buckleMesh.position, rotation: buckleMesh.rotation, scale: buckleMesh.scale, children: [_jsx("meshStandardMaterial", { transparent: true, opacity: 0, depthWrite: false }), _jsx(Decal, { position: localDecalPosition, scale: [size.x, size.y, 5], rotation: localDecalRotation, children: _jsx("meshPhysicalMaterial", { map: decalTexture, normalMap: decalNormalTexture ?? undefined, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, normalScale: new THREE.Vector2(1.05, 1.05) }) })] }));
}
//# sourceMappingURL=engraving.js.map