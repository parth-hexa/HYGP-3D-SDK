import * as THREE from 'three';
export interface GlassObjProps {
    mesh: THREE.Mesh;
    logoTexture?: THREE.Texture | null;
    envMap?: THREE.Texture | null;
}
export declare function GlassObj({ mesh, envMap: envMapProp, logoTexture, }: GlassObjProps): import("react/jsx-runtime").JSX.Element;
