import { WebGPURenderer } from 'three/webgpu';
export type Backend = 'webgpu' | 'webgl2';
export declare function resolveBackend(backend: object, requireWebGPU: boolean): Backend;
export declare function createRendererFactory(options: {
    mode: 'prefer-webgpu' | 'require-webgpu';
    forceWebGL?: boolean;
    onReady: (backend: Backend) => void;
    onLost: (message: string) => void;
}): ({ canvas, }: {
    canvas: HTMLCanvasElement | OffscreenCanvas;
}) => Promise<WebGPURenderer>;
