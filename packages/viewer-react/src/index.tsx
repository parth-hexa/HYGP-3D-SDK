'use client';
import { Canvas } from '@react-three/fiber';
import type { ComponentProps } from 'react';
import { LinearToneMapping, SRGBColorSpace } from 'three';

export * from './materials.js';
export * from './sampler.js';
export * from './capture.js';
export * from './MetalObj.js';
export * from './Webbing.js';
export * from './useMaterialConfig.js';

export type ProductViewerProps = Omit<ComponentProps<typeof Canvas>, 'gl'> & {
  profile?: 'end-user' | 'designer' | 'leash';
};

// Keep host scene children inside their original Fiber root and context bridge.
export function ProductViewer({
  profile = 'end-user',
  ...props
}: ProductViewerProps) {
  return (
    <Canvas
      {...props}
      gl={{
        antialias: true,
        outputColorSpace: SRGBColorSpace,
        toneMapping: LinearToneMapping,
        toneMappingExposure: 1.2,
        ...(profile === 'designer'
          ? { logarithmicDepthBuffer: !props.orthographic }
          : {
              preserveDrawingBuffer: true,
              ...(profile === 'leash' ? { alpha: true } : {}),
            }),
      }}
    />
  );
}

export * from './profiles.js';
export * from './BreakAwayObj.js';
export * from './hardware.js';
export * from './engraving.js';
export * from './text.js';
export * from './stitches.js';
export * from './pattern.js';
export * from './harness.js';
export * from './designer.js';
