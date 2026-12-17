import type CameraControlsImpl from 'camera-controls';
import { useCallback, useEffect, useRef } from 'react';
import type { Object3D } from 'three';

interface FitModelOptions {
  controlsRef: CameraControlsImpl | null;
  mesh?: Object3D | null;
  fitKey?: string | null;
  onComplete: (isComplete: boolean) => void;
}

export const useFitModel = ({
  controlsRef,
  mesh,
  fitKey,
  onComplete,
}: FitModelOptions) => {
  const lastFittedKeyRef = useRef<string | null>(null);
  const lastFittedMeshUuidRef = useRef<string | null>(null);
  const fitKeyRef = useRef<string | null>(fitKey);
  fitKeyRef.current = fitKey;

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fitModel = useCallback(() => {
    if (!mesh || !controlsRef) return;

    // Cancel any pending completion callback
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (fitKeyRef.current !== undefined) {
      if (fitKeyRef.current === lastFittedKeyRef.current) return;
      if (mesh.uuid === lastFittedMeshUuidRef.current) return;
    }

    const runFit = () => {
      const startJson = controlsRef.toJSON();

      controlsRef.rotateTo(0, Math.PI / 2);

      controlsRef.fitToBox(mesh, true, {
        paddingBottom: 40,
        paddingLeft: 40,
        paddingRight: 40,
        paddingTop: 40,
      });

      controlsRef.rotateTo(0, Math.PI / 2.15, true);

      const endJson = controlsRef.toJSON();

      controlsRef.fromJSON(startJson, false);
      controlsRef.fromJSON(endJson, true);

      timeoutRef.current = setTimeout(() => {
        onComplete(true);
        timeoutRef.current = null;
      }, 2000);
    };

    runFit();

    if (fitKeyRef.current !== undefined) {
      lastFittedKeyRef.current = fitKeyRef.current;
      lastFittedMeshUuidRef.current = mesh.uuid;
    }
  }, [mesh, controlsRef, onComplete]);

  useEffect(() => {
    fitModel();
  }, [fitModel]);
};
