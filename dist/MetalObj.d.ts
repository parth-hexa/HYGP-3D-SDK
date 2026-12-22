import * as THREE from 'three';
export interface MetalObjProps {
    /** Source mesh geometry/transform is reused from the loaded GLTF mesh. */
    mesh: THREE.Mesh;
    /** Albedo color override. */
    metalColor?: THREE.ColorRepresentation;
    /** Metalness, default 1. */
    metalness?: number;
    /** Roughness, default 0. */
    roughness?: number;
    isDoubleSided?: boolean;
}
export declare function MetalObj({ mesh, metalColor, metalness, roughness, isDoubleSided, }: MetalObjProps): import("react/jsx-runtime").JSX.Element;
