import * as THREE from 'three';
export interface BreakAwayObjProps {
    mesh: THREE.Mesh;
    breakawayColor?: THREE.ColorRepresentation;
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    reflectivity?: number;
    specularIntensity?: number;
}
export declare function BreakAwayObj({ mesh, breakawayColor, roughness, metalness, clearcoat, clearcoatRoughness, reflectivity, specularIntensity, }: BreakAwayObjProps): import("react/jsx-runtime").JSX.Element;
