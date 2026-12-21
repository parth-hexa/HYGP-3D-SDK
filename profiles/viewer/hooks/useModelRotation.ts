import { useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect } from 'react';
import type * as THREE from 'three';

import { useMainContext, useViewerPorts } from '../host';

export const MODEL_ROTATION_FRAME_PRIORITY = -2;

/**
 * Drives ModelRotationManager for a configurator that rotates its model
 * instead of orbiting the camera (currently the Harness).
 *
 * `pivotRef` is the parent group that gets rotated; `contentRef` is its single
 * child holding the full model assembly.
 */
export const useModelRotation = (
  pivotRef: RefObject<THREE.Group | null>,
  contentRef: RefObject<THREE.Group | null>,
) => {
  const { design3DManager } = useMainContext();
  const { senseInteract } = useViewerPorts();
  const { cameraManager, modelRotationManager } = design3DManager;
  const gl = useThree((s) => s.gl);
  const controls = cameraManager.controllRef;
  const isEnabled = modelRotationManager.isEnabled;

  useEffect(() => {
    const pivot = pivotRef.current;
    const content = contentRef.current;
    if (!pivot || !content) return;

    modelRotationManager.attachModel(pivot, content);
    return () => {
      modelRotationManager.detachModel();
    };
  }, [contentRef, modelRotationManager, pivotRef]);

  useEffect(() => {
    if (!isEnabled || !controls) return;

    return modelRotationManager.bindInput(gl.domElement, controls, {
      onDragStart: senseInteract,
    });
  }, [controls, gl, isEnabled, modelRotationManager, senseInteract]);

  // Negative priority: runs before default (0) subscribers such as the
  // contact shadows, so they see this frame's orientation. Negative values do
  // not take over rendering from R3F.
  useFrame(({ camera }, delta) => {
    modelRotationManager.update(delta, camera, controls);
  }, MODEL_ROTATION_FRAME_PRIORITY);
};
