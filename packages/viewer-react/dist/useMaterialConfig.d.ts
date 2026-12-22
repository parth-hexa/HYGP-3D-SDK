import * as THREE from 'three';
interface UseMaterialConfigOptions {
    material: THREE.MeshPhysicalMaterial;
    normalMap?: THREE.Texture | null;
    side: THREE.Side;
    map?: THREE.Texture | null;
    envMap?: THREE.Texture | null;
    envMapIntensity?: number;
}
export declare function useMaterialConfig({ material, normalMap, side, map, envMap, envMapIntensity, }: UseMaterialConfigOptions): void;
export {};
