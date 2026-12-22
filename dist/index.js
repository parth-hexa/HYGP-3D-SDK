'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { Canvas } from '@react-three/fiber';
import { LinearToneMapping, SRGBColorSpace } from 'three';
export * from './materials.js';
export * from './sampler.js';
export * from './capture.js';
export * from './MetalObj.js';
export * from './Webbing.js';
export * from './useMaterialConfig.js';
// Keep host scene children inside their original Fiber root and context bridge.
export function ProductViewer({ profile = 'end-user', ...props }) {
    return (_jsx(Canvas, { ...props, gl: {
            antialias: true,
            outputColorSpace: SRGBColorSpace,
            toneMapping: LinearToneMapping,
            toneMappingExposure: 1.2,
            preserveDrawingBuffer: true,
            ...(profile === 'leash' ? { alpha: true } : {}),
        } }));
}
export * from './profiles.js';
export * from './BreakAwayObj.js';
export * from './hardware.js';
export * from './engraving.js';
export * from './text.js';
export * from './stitches.js';
export * from './pattern.js';
export * from './harness.js';
//# sourceMappingURL=index.js.map