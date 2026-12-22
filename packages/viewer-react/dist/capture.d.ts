import { Vector3, type Object3D } from 'three';
type Barrier = {
    ready(): boolean;
    render(): void;
};
export declare function registerCaptureBarrier(canvas: HTMLCanvasElement, barrier: Barrier): () => void;
export declare function snapshotCanvas(canvas: HTMLCanvasElement): string | null;
export declare function captureFrame(source: HTMLCanvasElement, preset: 'order' | 'leash' | 'download', backgroundColor?: string): Promise<Blob | null>;
export interface CaptureControls {
    toJSON(): string;
    fromJSON(state: string, transition: boolean): unknown;
    getTarget(out: Vector3): Vector3;
    getPosition(out: Vector3): Vector3;
    fitToBox(mesh: Object3D, transition: boolean, options?: {
        cover: boolean;
        paddingTop: number;
        paddingBottom: number;
        paddingLeft: number;
        paddingRight: number;
    }): Promise<unknown>;
    rotateTo(azimuth: number, polar: number, transition: boolean): Promise<unknown>;
    setPosition(x: number, y: number, z: number, transition: boolean): Promise<unknown>;
    setTarget(x: number, y: number, z: number, transition: boolean): Promise<unknown>;
}
export type CameraCapture = {
    controls: CaptureControls;
    source: HTMLCanvasElement;
    preset: 'order' | 'download';
    fitMesh?: Object3D;
    setCapturing: (active: boolean) => void;
    isCurrent: () => boolean;
    signal?: AbortSignal;
};
export declare class CaptureQueue {
    private tail;
    capture(request: CameraCapture): Promise<Blob | null>;
    private run;
}
/** Bounds of every pixel with alpha, or null for a fully transparent image. */
export declare function opaqueBounds(pixels: ArrayLike<number>, width: number, height: number): {
    x: number;
    y: number;
    width: number;
    height: number;
} | null;
/** Where the trimmed product sits inside the 2000 px download image. */
export declare function productImagePlacement(ratio: number, isHarness?: boolean): {
    x: number;
    y: number;
    width: number;
    height: number;
};
/**
 * Trim a transparent 'download' capture and composite it between the back and
 * front artwork. Returns null when the capture is empty. The host names and
 * downloads the result.
 */
export declare function composeProductImage({ captureUrl, backUrl, frontUrl, isHarness, }: {
    captureUrl: string;
    backUrl: string;
    frontUrl: string;
    isHarness?: boolean;
}): Promise<Blob | null>;
export {};
