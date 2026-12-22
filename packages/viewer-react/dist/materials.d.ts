import * as THREE from 'three';
export declare function createDefaultMaterial(options?: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial;
export interface MaterialUpdateOptions {
    material: THREE.MeshPhysicalMaterial;
    normalMap: THREE.Texture | null;
    map: THREE.Texture | null;
    envMap: THREE.Texture | null;
    side: THREE.Side;
}
export declare function updateMaterial({ material, normalMap, map, envMap, side, }: MaterialUpdateOptions): void;
export declare function createMetalMaterial(color: THREE.ColorRepresentation, metalness?: number, roughness?: number): THREE.MeshPhysicalMaterial;
export declare function createPlasticMaterial(options: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial;
export declare function createColorTexture(image: HTMLImageElement): THREE.Texture<HTMLImageElement>;
export declare function meshEnvironment(mesh?: THREE.Mesh | null): THREE.Texture | null;
