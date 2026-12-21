import { useThree } from '@react-three/fiber';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect, useRef } from 'react';

import { useMainContext } from '../../../host';
import { Feature } from '../../../catalog';

export const CameraSync = observer(() => {
  const {
    design3DManager: { cameraManager, meshManager },
    designManager: { productManager },
    uiManager,
  } = useMainContext();
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controlsRef = cameraManager.controllRef;
  const activeModelKey = productManager.activeModelKey;
  const fitModelMesh = meshManager.fitModelMesh;
  const target = cameraManager.target;
  const { x: tx, y: ty, z: tz } = target;
  const { near, far, fov, minPolarAngle, maxPolarAngle } = cameraManager;

  useEffect(() => {
    if (uiManager.isLeashSceneActive) {
      return;
    }

    camera.near = near;
    camera.far = far;

    if ('fov' in camera) {
      camera.fov = fov;
    }
    camera.updateProjectionMatrix();

    if (!controlsRef) {
      camera.lookAt(tx, ty, tz);
      return;
    }

    controlsRef.minPolarAngle = minPolarAngle;
    controlsRef.maxPolarAngle = Math.max(maxPolarAngle, minPolarAngle);
    controlsRef.setTarget(tx, ty, tz, true);
  }, [
    camera,
    controlsRef,
    tx,
    ty,
    tz,
    near,
    far,
    fov,
    minPolarAngle,
    maxPolarAngle,
    uiManager,
  ]);
  const activeFeatureRef = useRef(productManager.activeFeature);
  activeFeatureRef.current = productManager.activeFeature;
  const fitModel = useCallback(async () => {
    if (uiManager.isLeashSceneActive) return;
    if (!controlsRef || !activeModelKey || !fitModelMesh) return;

    controlsRef.minDistance = 0;

    await controlsRef.fitToBox(fitModelMesh, false);

    const fittedDistance = Math.max(1, controlsRef.distance);

    controlsRef.minDistance = fittedDistance * 0.8;
    controlsRef.maxDistance = controlsRef.minDistance * 4;

    if (
      activeFeatureRef.current !== Feature.BUCKLE &&
      activeFeatureRef.current !== Feature.HARDWARE
    ) {
      return;
    }

    controlsRef.cancel();

    const angle = controlsRef.azimuthAngle;
    controlsRef.azimuthAngle = Math.atan2(Math.sin(angle), Math.cos(angle));

    void controlsRef.rotateTo(0, Math.PI / 2, true);
    void controlsRef.dollyTo(0.2, true);
  }, [controlsRef, activeModelKey, fitModelMesh, uiManager]);

  // Refit from the canvas size, not window resize: Fiber has already applied the
  // new camera aspect here, and hosts can resize the canvas without the window.
  useEffect(() => {
    void fitModel();
  }, [fitModel, size.width, size.height]);

  return null;
});
