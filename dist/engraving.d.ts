import * as THREE from 'three';
import type { ComponentType, ReactNode } from 'react';
export declare function engravingDimensions(mesh: THREE.Mesh | undefined | null, fallback: {
    width: number;
    height: number;
}): {
    height: number;
    width: number;
};
type Triple = [number, number, number];
export declare function EngravedBuckle({ buckleMesh, planeMesh, texture, normalTexture, Decal, }: {
    buckleMesh: THREE.Mesh;
    planeMesh: THREE.Mesh;
    texture: THREE.Texture | null;
    normalTexture: THREE.Texture | null;
    Decal: ComponentType<{
        position: Triple;
        rotation: Triple;
        scale: Triple;
        children?: ReactNode;
    }>;
}): import("react/jsx-runtime").JSX.Element | null;
export {};
