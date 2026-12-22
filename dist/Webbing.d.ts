import * as THREE from 'three';
export type TextureMeshInput = THREE.Mesh | THREE.BufferGeometry;
export declare function Webbing({ mesh, material, }: {
    mesh: TextureMeshInput | TextureMeshInput[];
    material: THREE.Material;
}): import("react/jsx-runtime").JSX.Element;
