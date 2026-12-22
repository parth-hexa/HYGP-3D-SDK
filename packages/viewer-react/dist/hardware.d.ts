import type { Mesh, Texture } from 'three';
import type { MeshName } from './profiles.js';
export declare function hardwareFinish(name: MeshName, material: string): "glass" | "breakaway" | "metal" | "plastic" | null;
export type Parts = Partial<Record<MeshName, Mesh | null | undefined>>;
export declare function Hardware({ parts, material, metalColor, plasticColor, envMap, logoTexture, }: {
    parts: Parts;
    material: string;
    metalColor?: string;
    plasticColor?: string;
    envMap?: Texture | null;
    logoTexture?: Texture | null;
}): import("react/jsx-runtime").JSX.Element;
