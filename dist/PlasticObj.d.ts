import * as THREE from 'three';
export interface PlasticObjProps {
    mesh: THREE.Mesh;
    color?: THREE.ColorRepresentation;
    envMap?: THREE.Texture | null;
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    reflectivity?: number;
    envMapIntensity?: number;
    specularIntensity?: number;
    normalScaleX?: number;
    normalScaleY?: number;
}
export declare function PlasticObj({ mesh, color, envMap: envMapProp, roughness, metalness, clearcoat, clearcoatRoughness, reflectivity, envMapIntensity, specularIntensity, normalScaleX, normalScaleY, }: PlasticObjProps): import("react/jsx-runtime").JSX.Element;
