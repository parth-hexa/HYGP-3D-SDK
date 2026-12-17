import type CameraControlsImpl from 'camera-controls';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';

interface UseModelStartAnimationArgs {
  isReady: boolean;
  controls: CameraControlsImpl | null;
  isUserControlling: boolean;
  onComplete: (isComplete: boolean) => void;
}

export const useModelStartAnimation = ({
  isReady,
  controls,
  isUserControlling,
  onComplete,
}: UseModelStartAnimationArgs) => {
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isReady || hasAnimated.current || !controls || isUserControlling) {
      return;
    }

    let isAborted = false;
    let firstFrameId = 0;
    let secondFrameId = 0;
    let originalSmoothTime: number | null = null;

    const runPremiumIntroAnimation = async () => {
      if (isAborted || hasAnimated.current || isUserControlling || !isReady) {
        return;
      }

      hasAnimated.current = true;
      try {
        /**
         * Save original camera state
         */
        const originPosition = new Vector3();
        const originTarget = new Vector3();

        controls.getPosition(originPosition);
        controls.getTarget(originTarget);

        /**
         * Optional: smoother premium motion
         */
        originalSmoothTime = controls.smoothTime;
        controls.smoothTime = 0.8;

        /**
         * STEP 1:
         * Full clockwise rotation (360°)
         */
        await controls.rotate(Math.PI * 2, 0, true);
        await controls.rotate(-Math.PI * 2, 0, false);

        /**
         * Notify UI manager that start animation is complete
         */
        if (isAborted || isUserControlling) return;
        controls.smoothTime = originalSmoothTime;
        originalSmoothTime = null;
        onComplete(true);
      } catch (error) {
        if (originalSmoothTime !== null) {
          controls.smoothTime = originalSmoothTime;
          originalSmoothTime = null;
        }
        void error;
      }
    };

    firstFrameId = requestAnimationFrame(() => {
      secondFrameId = requestAnimationFrame(() => {
        void runPremiumIntroAnimation();
      });
    });

    return () => {
      isAborted = true;
      cancelAnimationFrame(firstFrameId);
      cancelAnimationFrame(secondFrameId);
      if (originalSmoothTime !== null) {
        controls.smoothTime = originalSmoothTime;
        originalSmoothTime = null;
      }
      controls.cancel();
    };
  }, [controls, isReady, isUserControlling, onComplete]);
};
