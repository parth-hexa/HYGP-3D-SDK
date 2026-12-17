import { ProductViewer } from '@hygp/viewer-react';
import { CameraControls, PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMainContext, senseInteract, type ProductSizeType } from './host';
import { ProductType, Feature } from './catalog';
import { useFitModel } from './hooks/useFitModel';
import { useHandGestureIntro } from './hooks/useHandGestureIntro';
import { useModelStartAnimation } from './hooks/useModelStartAnimation';
import { CameraFeatureAnimation } from './components/Viewer/Canvas/CameraFeatureAnimation';
import { CameraSync } from './components/Viewer/Canvas/CameraSync';
import { MatchingLeashPreview3D } from './components/Viewer/Canvas/LoadLeash/MatchingLeashPreview3D';
import RenderModelByComponent from './components/Viewer/Canvas/RenderModelByComponent';
import LoadEnvironment from './components/Viewer/Canvas/SceneEnvironment';

interface CollarCameraSnapshot {
  autoClear: boolean;
  controlsJson: string;
  far: number;
  maxDistance: number;
  maxPolarAngle: number;
  minDistance: number;
  minPolarAngle: number;
  modelKey: string | null;
  near: number;
  sizeKey: ProductSizeType | null;
}

const LeashPreviewCameraBridge = observer(() => {
  const { design3DManager, designManager, uiManager } = useMainContext();
  const { cameraManager, meshManager } = design3DManager;
  const { productManager } = designManager;
  const { camera, gl } = useThree();

  const isLeashSceneActive = uiManager.isLeashSceneActive;
  const controlsRef = cameraManager.controllRef;
  const prevOpenRef = useRef(false);
  const snapshotRef = useRef<CollarCameraSnapshot | null>(null);

  useLayoutEffect(() => {
    if (isLeashSceneActive && !prevOpenRef.current) {
      prevOpenRef.current = true;
      const prevAutoClear = gl.autoClear;
      // EffectComposer sets gl.autoClear = false on the shared WebGLRenderer;
      // restore Three.js default autoClear = true while postprocessing is unmounted
      // so ContactShadows clears its render targets between frames.
      gl.autoClear = true;
      if (controlsRef) {
        controlsRef.cancel();
        snapshotRef.current = {
          autoClear: prevAutoClear,
          controlsJson: controlsRef.toJSON(),
          far: camera.far,
          maxDistance: controlsRef.maxDistance,
          maxPolarAngle: controlsRef.maxPolarAngle,
          minDistance: controlsRef.minDistance,
          minPolarAngle: controlsRef.minPolarAngle,
          modelKey: productManager.activeModelKey,
          near: camera.near,
          sizeKey: productManager.sizeManager.selectedSizeKey,
        };
      } else {
        snapshotRef.current = null;
      }
      return;
    }

    if (!isLeashSceneActive && prevOpenRef.current) {
      prevOpenRef.current = false;
      const snapshot = snapshotRef.current;
      snapshotRef.current = null;
      if (!snapshot) return;
      gl.autoClear = snapshot.autoClear;
      if (!controlsRef) return;

      camera.near = snapshot.near;
      camera.far = snapshot.far;
      camera.updateProjectionMatrix();

      controlsRef.cancel();
      controlsRef.minPolarAngle = snapshot.minPolarAngle;
      controlsRef.maxPolarAngle = snapshot.maxPolarAngle;

      const isSameCollarModel =
        productManager.sizeManager.selectedSizeKey === snapshot.sizeKey &&
        productManager.activeModelKey === snapshot.modelKey;

      if (isSameCollarModel) {
        controlsRef.minDistance = snapshot.minDistance;
        controlsRef.maxDistance = snapshot.maxDistance;
        void controlsRef.fromJSON(snapshot.controlsJson, false);
      } else if (meshManager.fitModelMesh) {
        controlsRef.minDistance = 0;
        void controlsRef.fitToBox(meshManager.fitModelMesh, false).then(() => {
          const fittedDistance = Math.max(1, controlsRef.distance);
          controlsRef.minDistance = fittedDistance * 0.8;
          controlsRef.maxDistance = controlsRef.minDistance * 4;
        });
      }
    }
  }, [
    camera,
    controlsRef,
    gl,
    isLeashSceneActive,
    meshManager.fitModelMesh,
    productManager.activeModelKey,
    productManager.sizeManager.selectedSizeKey,
  ]);

  return null;
});

export function useConfiguratorCanvas({
  setLeashPreviewError, setLeashPreviewLoading, handleLeashReadyToRevealChange, leashPreviewRetryNonce,
}: {
  setLeashPreviewError: (error: string | null) => void;
  setLeashPreviewLoading: (loading: boolean) => void;
  handleLeashReadyToRevealChange: (ready: boolean) => void;
  leashPreviewRetryNonce: number;
}) {
  const { design3DManager, designManager, uiManager } = useMainContext();
  const isLeashSceneActive = uiManager.isLeashSceneActive;
  const { cameraManager } = design3DManager;
  const { productManager } = designManager;
  const controlsRef = useRef<CameraControlsImpl | null>(null);
  const [isHandReady, setHandReady] = useState(false);
  const [canPlayInitAnim, setCanPlayInitAnim] = useState(false);
  const [fitComplete, setFitComplete] = useState(false);
  useFitModel({
    controlsRef: cameraManager.controllRef,
    fitKey: `${productManager.productId}-${productManager.sizeManager.selectedSizeKey}`,
    mesh: design3DManager.meshManager.fitModelMesh,
    onComplete: setFitComplete,
  });

  useModelStartAnimation({
    controls: cameraManager.controllRef,
    isReady: uiManager.isCanvasVisible && uiManager.isDefaultLoaded,
    isUserControlling:
      cameraManager.isUserControlling || cameraManager.isTakingScreenshot,
    onComplete: setHandReady,
  });

  const { handStyle } = useHandGestureIntro({
    controls: cameraManager.controllRef,
    isReady: isHandReady,
    isUserControlling:
      cameraManager.isUserControlling || cameraManager.isTakingScreenshot,
    onComplete: setCanPlayInitAnim,
  });

  useEffect(() => {
    if (
      productManager.productId === ProductType.DOG_COLLAR ||
      productManager.productId === ProductType.CAT_COLLAR
    ) {
      if (!fitComplete || !canPlayInitAnim || !cameraManager.controllRef)
        return;
      if (
        productManager.activeFeature !== Feature.SIZE ||
        design3DManager.isTakingScreenshot
      ) {
        setFitComplete(false);
        return;
      }
      const initialAnimationDuration = async () => {
        if (
          !cameraManager.controllRef ||
          !design3DManager.meshManager.collarMeshWithSizeGuide
        )
          return;
        setFitComplete(false);
        const initJson = cameraManager.controllRef.toJSON();
        await cameraManager.controllRef.rotatePolarTo(0, false);
        await cameraManager.controllRef.fitToBox(
          design3DManager.meshManager.collarMeshWithSizeGuide,
          false,
          {
            cover: false,
            paddingBottom: 0,
            paddingLeft: 0,
            paddingRight: 0,
            paddingTop: 0,
          },
        );
        const finalJson = cameraManager.controllRef.toJSON();
        cameraManager.controllRef.fromJSON(initJson, false);
        cameraManager.controllRef.fromJSON(finalJson, true);
        design3DManager.setShow3DSizeGuide(true);
      };
      void initialAnimationDuration();
    }
  }, [
    fitComplete,
    canPlayInitAnim,
    cameraManager.controllRef,
    design3DManager,
    productManager.activeFeature,
    productManager.productId,
  ]);

  const handleCameraRef = useCallback(
    (controls: CameraControlsImpl | null) => {
      controlsRef.current = controls;
      design3DManager.cameraManager.setControllRef(controls);
    },
    [design3DManager.cameraManager],
  );

  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      canvasElementRef.current = gl.domElement;
      design3DManager.setCanvasRef(gl.domElement);
    },
    [design3DManager],
  );
  const MIN_DPR = 1;
  const MAX_DPR = Math.min(window.devicePixelRatio, 1.5);

  const [dpr, setDpr] = useState(() =>
    Math.min(window.devicePixelRatio, MAX_DPR),
  );
  const [factor, setFactor] = useState(1);
  const captureCanvasSnapshot = useCallback((): string | null => {
    const canvas = canvasElementRef.current;
    if (!canvas) return null;
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }, []);

  const scene = (
      <ProductViewer
        style={{
          visibility: uiManager.isCanvasVisible ? 'visible' : 'hidden',
        }}
        camera={{
          far: cameraManager.far,
          fov: cameraManager.fov,
          near: cameraManager.near,
          position: [0, 0, 300],
        }}
        shadows
        dpr={dpr}
        onCreated={handleCreated}>
        {!design3DManager.isTakingScreenshot && (
          <color attach="background" args={['#E7E5E4']} />
        )}
        <PerformanceMonitor
          factor={factor}
          bounds={() => [30, 45]}
          step={0.5}
          onChange={({ factor }) => {
            const nextDpr = MIN_DPR + (MAX_DPR - MIN_DPR) * factor;

            setDpr(Number(nextDpr.toFixed(2)));
            setFactor(factor);
          }}>
          <Suspense fallback={null}>
            <group visible={!isLeashSceneActive}>
              <RenderModelByComponent />
            </group>
            {isLeashSceneActive && (
              <MatchingLeashPreview3D
                onErrorChange={setLeashPreviewError}
                onLoadingChange={setLeashPreviewLoading}
                onReadyToRevealChange={handleLeashReadyToRevealChange}
                retryNonce={leashPreviewRetryNonce}
              />
            )}
            <LoadEnvironment />
          </Suspense>
          <LeashPreviewCameraBridge />
          <CameraSync />
          <CameraFeatureAnimation />
          <CameraControls
            maxPolarAngle={cameraManager.maxPolarAngle}
            // minPolarAngle={cameraManager.minPolarAngle}
            truckSpeed={0}
            onControlStart={() => {
              cameraManager.setIsUserControlling(true);
              senseInteract();
            }}
            onControlEnd={() => cameraManager.setIsUserControlling(false)}
            ref={handleCameraRef}
          />
        </PerformanceMonitor>
      </ProductViewer>
  );
  return { scene, handStyle, captureCanvasSnapshot };
}
