import * as THREE from 'three';
export declare function HarnessBase({ base, normalMap, }: {
    base: THREE.Mesh | undefined;
    normalMap: THREE.Texture | null;
}): import("react/jsx-runtime").JSX.Element | null;
export declare function HarnessBelt({ belts, beltNormalMap, }: {
    belts: THREE.Mesh | undefined;
    beltNormalMap: THREE.Texture | null;
}): import("react/jsx-runtime").JSX.Element | null;
export declare function HarnessBottom({ bottom, baseColorMap, normalMap, metallicMap, }: {
    bottom: THREE.Mesh | undefined;
    baseColorMap: THREE.Texture | null;
    normalMap: THREE.Texture | null;
    metallicMap: THREE.Texture | null;
}): import("react/jsx-runtime").JSX.Element | null;
