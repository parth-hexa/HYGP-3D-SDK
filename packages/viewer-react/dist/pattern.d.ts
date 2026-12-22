import * as THREE from 'three';
import { type TextureMeshInput } from './Webbing.js';
type UV = {
    repeat: [number, number];
    offset: [number, number];
};
export declare function patternMap({ image, uv, centered, mipmaps, }: {
    image: HTMLImageElement;
    uv: UV;
    centered: boolean;
    mipmaps: boolean;
}): THREE.Texture;
export interface WebbingProps {
    mesh: TextureMeshInput | TextureMeshInput[];
    envMap: THREE.Texture | null;
    normalMap: THREE.Texture | null;
    side?: THREE.Side;
    normalRepeat?: [number, number];
    load: (maxEdge: number, signal: AbortSignal) => Promise<THREE.Texture | null>;
    /**
     * True when load returns a map the component owns. The map is used as is and
     * disposed when it is superseded or the component unmounts. False (default)
     * clones the result, so the loader keeps its own source.
     */
    ownsSource?: boolean;
    /**
     * Moves the sampler of the loaded map without reloading it. Runs before paint
     * when the map or this callback changes, so keep it stable between placements.
     */
    place?: (map: THREE.Texture) => void;
    bindPlacement?: (map: THREE.Texture, invalidate: () => void) => () => void;
    begin?: () => (current: boolean) => void;
    onReady?: (ready: boolean) => void;
    /**
     * Fired from an effect after the map is committed to the material, with the
     * map, or null when the load failed or gave nothing. Not fired before the first
     * load. Fired again when place changes. One PatternWebbing mounts per mesh, so a harness fires once per mesh.
     */
    onBound?: (map: THREE.Texture | null) => void;
}
export declare function PatternWebbing({ mesh, envMap, normalMap, side, normalRepeat, load, ownsSource, place, bindPlacement, begin, onReady, onBound, }: WebbingProps): import("react/jsx-runtime").JSX.Element;
export {};
