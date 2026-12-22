'use client';
import { WebGPURenderer, LinearToneMapping, SRGBColorSpace, } from 'three/webgpu';
export function resolveBackend(backend, requireWebGPU) {
    if ('isWebGPUBackend' in backend && backend.isWebGPUBackend === true)
        return 'webgpu';
    if (!requireWebGPU &&
        'isWebGLBackend' in backend &&
        backend.isWebGLBackend === true)
        return 'webgl2';
    throw Error('UNSUPPORTED_BACKEND');
}
// Isolated spike for Fiber 9. Existing WebGL postprocessing and capture are
// intentionally kept off this renderer until hardware comparisons pass.
export function createRendererFactory(options) {
    return async ({ canvas, }) => {
        const renderer = new WebGPURenderer({
            canvas,
            alpha: true,
            antialias: true,
            forceWebGL: options.forceWebGL,
        });
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.toneMapping = LinearToneMapping;
        renderer.toneMappingExposure = 1.2;
        renderer.onDeviceLost = (info) => options.onLost(info.message);
        try {
            await renderer.init();
            options.onReady(resolveBackend(renderer.backend, options.mode === 'require-webgpu'));
            return renderer;
        }
        catch (error) {
            renderer.dispose();
            throw error;
        }
    };
}
//# sourceMappingURL=webgpu.js.map