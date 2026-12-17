import {
  CameraControls,
  OrthographicCamera as DreiOrthographicCamera,
  PerspectiveCamera as DreiPerspectiveCamera,
} from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { observer } from 'mobx-react-lite';
import React from 'react';

import { useMainContext } from '../../../host';

export const Camera: React.FC<{ orthographic?: boolean }> = observer(
  ({ orthographic = false }) => {
    const { design3DManager } = useMainContext();
    const { cameraManager } = design3DManager;
    const { size } = useThree();

    if (orthographic) {
      return (
        <>
          <DreiOrthographicCamera
            makeDefault
            left={size.width / -2}
            right={size.width / 2}
            top={size.height / 2}
            bottom={size.height / -2}
            near={400}
            far={2000}
            position={[500, 0, -25]}
            rotation={[0, 0, Math.PI / 2]}
            zoom={5}
          />
          <CameraControls
            ref={(controls) => {
              cameraManager.setOrthographicCameraRef(controls);
            }}
            maxPolarAngle={Math.PI / 2}
            minPolarAngle={Math.PI / 2}
            polarRotateSpeed={0}
            azimuthRotateSpeed={0}
            boundaryFriction={size.height / 2}
            maxZoom={20}
            minZoom={5}
          />
        </>
      );
    }

    return (
      <>
        <DreiPerspectiveCamera
          makeDefault
          fov={26}
          near={1}
          far={400}
          position={[0, 0, 100]}
        />
        <CameraControls
          ref={(controls) => {
            cameraManager.setPerspectiveCameraRef(controls);
          }}
          maxPolarAngle={Math.PI / 2}
          minPolarAngle={Math.PI / 2.5}
          truckSpeed={0}
          smoothTime={0.1}
        />
      </>
    );
  },
);
