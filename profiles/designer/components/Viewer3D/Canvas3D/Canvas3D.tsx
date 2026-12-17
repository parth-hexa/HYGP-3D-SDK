import { ProductViewer } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import React from 'react';

// Component to handle WebGL context

export const Canvas3D: React.FC<{
  children?: React.ReactNode;
  orthographic?: boolean;
}> = observer(({ children, orthographic = false }) => {
  return (
    <ProductViewer
      profile="designer"
      className="canvas-3d"
      orthographic={orthographic}
      camera={
        orthographic
          ? { position: [0, 0, 5], zoom: 100 }
          : { fov: 50, position: [0, 0, 5] }
      }
      shadows>
      {children}
    </ProductViewer>
  );
});
