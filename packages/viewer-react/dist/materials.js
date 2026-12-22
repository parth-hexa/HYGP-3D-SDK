import * as THREE from 'three';
const DEFAULT_COLOR = '#e8e8e8';
const ENV_MAP_INTENSITY = 6.5;
export function createDefaultMaterial(options = {}) {
    return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(DEFAULT_COLOR),
        metalness: 1,
        normalScale: new THREE.Vector2(30.5, -30.5),
        roughness: 0.8,
        ...options,
    });
}
export function updateMaterial({ material, normalMap, map, envMap, side, }) {
    material.normalMap = normalMap;
    material.map = map;
    material.envMap = envMap;
    material.envMapIntensity = ENV_MAP_INTENSITY;
    material.side = side;
    material.needsUpdate = true;
}
export function createMetalMaterial(color, metalness = 1, roughness = 0) {
    return new THREE.MeshPhysicalMaterial({ color, metalness, roughness });
}
export function createPlasticMaterial(options) {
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
export function createColorTexture(image) {
    const texture = new THREE.Texture(image);
    texture.needsUpdate = true;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return texture;
}
export function meshEnvironment(mesh) {
    return mesh?.material instanceof THREE.MeshStandardMaterial
        ? mesh.material.envMap
        : null;
}
//# sourceMappingURL=materials.js.map