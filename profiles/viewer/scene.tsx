import { OrbitControls } from './OrbitControls';
import { FrameQuality } from './FrameQuality';
import { ProductViewer, snapshotCanvas } from '@hygp/viewer-react';
import { CameraControls, PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { useMainContext, useViewerEventSink, useViewerPorts } from './host';
import { ProductType, Feature } from './catalog';
import { useFitModel } from './hooks/useFitModel';
import { useHandGestureIntro } from './hooks/useHandGestureIntro';
import { useModelStartAnimation } from './hooks/useModelStartAnimation';
import { CameraFeatureAnimation } from './components/Viewer/Canvas/CameraFeatureAnimation';
import { CameraSync } from './components/Viewer/Canvas/CameraSync';
import { ResizeSync, SETTLED_RESIZE } from './components/Viewer/Canvas/ResizeSync';
import { MatchingLeashPreview3D } from './components/Viewer/Canvas/LoadLeash/MatchingLeashPreview3D';
import RenderModelByComponent from './components/Viewer/Canvas/RenderModelByComponent';
import LoadEnvironment from './components/Viewer/Canvas/SceneEnvironment';
import { FlatPatternScene } from './components/Viewer/Canvas/FlatPatternScene';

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
  sizeKey: string | null;
}

const LeashPreviewCameraBridge = observer(() => {
  const { design3DManager, designManager, uiManager } = useMainContext();
  const { cameraManager, meshManager } = design3DManager;
  const { productManager } = designManager;
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);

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

export interface LeashPreviewHandlers {
  setLeashPreviewError: (error: string | null) => void;
  setLeashPreviewLoading: (loading: boolean) => void;
  handleLeashReadyToRevealChange: (ready: boolean) => void;
  leashPreviewRetryNonce: number;
}

export function useConfiguratorCanvas({
  leash,
  fallback,
}: {
  /** Leash preview callbacks. Used only when the leashPreview option is on. */
  leash?: LeashPreviewHandlers;
  /** Forwarded to the canvas as its fallback. */
  fallback?: ReactNode;
}) {
  const { design3DManager, designManager, uiManager } = useMainContext();
  const { senseInteract } = useViewerPorts();
  const viewerOptions = design3DManager.viewerOptions;
  const leashPreviewOn = viewerOptions.leashPreview;
  const isLeashSceneActive = uiManager.isLeashSceneActive;
  const { cameraManager } = design3DManager;
  const { productManager } = designManager;
  const controlsRef = useRef<CameraControlsImpl | null>(null);
  const [isHandReady, setHandReady] = useState(false);
  const [canPlayInitAnim, setCanPlayInitAnim] = useState(false);
  const [fitComplete, setFitComplete] = useState(false);

  // Materials are pending from the model URL change until its meshes are
  // mounted. A missing model has nothing to wait for, so settle() reports every
  // kind done.
  const { loads } = useViewerEventSink();
  const modelUrl =
    productManager.activeModelUrl ?? productManager.modelPath ?? null;
  const modelMounted = Boolean(
    modelUrl && design3DManager.meshManager.getMeshGroup(modelUrl),
  );
  const materialsEnd = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!modelUrl) {
      loads.settle();
      return;
    }
    const end = loads.begin('materials');
    materialsEnd.current = end;
    return () => end();
  }, [loads, modelUrl]);
  useEffect(() => {
    if (!modelMounted) return;
    materialsEnd.current?.();
    materialsEnd.current = null;
    loads.settle();
  }, [loads, modelMounted, modelUrl]);

  useFitModel({
    controlsRef: cameraManager.controllRef,
    fitKey: `${productManager.productId}-${productManager.sizeManager.selectedSizeKey}`,
    mesh: design3DManager.meshManager.fitModelMesh,
    onComplete: setFitComplete,
  });

  useModelStartAnimation({
    enabled: viewerOptions.introRotation,
    controls: cameraManager.controllRef,
    isReady: uiManager.isCanvasVisible && uiManager.isDefaultLoaded,
    isUserControlling:
      cameraManager.isUserControlling || cameraManager.isTakingScreenshot,
    onComplete: setHandReady,
  });

  const { handStyle } = useHandGestureIntro({
    enabled: viewerOptions.handHint,
    controls: cameraManager.controllRef,
    isReady: isHandReady,
    isUserControlling:
      cameraManager.isUserControlling || cameraManager.isTakingScreenshot,
    onComplete: setCanPlayInitAnim,
  });

  useEffect(() => {
    // The top-down size guide move is opt-in (Viewer sizeGuide).
    if (!viewerOptions.sizeGuide) return;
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
    viewerOptions.sizeGuide,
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
  const adaptive = useViewerEventSink().performance?.adaptiveResolution;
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
      return snapshotCanvas(canvas);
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
      dpr={adaptive ? MAX_DPR : dpr}
      resize={SETTLED_RESIZE}
      fallback={fallback}
      onCreated={handleCreated}>
      {!design3DManager.isTakingScreenshot && (
        <color attach="background" args={['#E7E5E4']} />
      )}
      <ResizeSync />
      <FrameQuality full={MAX_DPR} />
      <PerformanceMonitor
        factor={factor}
        bounds={() => [30, 45]}
        step={0.5}
        onChange={({ factor }) => {
          if (adaptive) return;
          const nextDpr = MIN_DPR + (MAX_DPR - MIN_DPR) * factor;

          setDpr(Number(nextDpr.toFixed(2)));
          setFactor(factor);
        }}>
        <Suspense fallback={null}>
          <group visible={!isLeashSceneActive}>
            <RenderModelByComponent />
          </group>
          {leashPreviewOn && isLeashSceneActive && leash && (
            <MatchingLeashPreview3D
              onErrorChange={leash.setLeashPreviewError}
              onLoadingChange={leash.setLeashPreviewLoading}
              onReadyToRevealChange={leash.handleLeashReadyToRevealChange}
              retryNonce={leash.leashPreviewRetryNonce}
            />
          )}
          <LoadEnvironment />
        </Suspense>
        {leashPreviewOn && <LeashPreviewCameraBridge />}
        <CameraSync />
        <CameraFeatureAnimation />
        <CameraControls
          impl={OrbitControls}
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

/**
 * Flat pattern canvas (Viewer flatPattern). Orthographic, with the same
 * background and environment as the 3D canvas. It has no model controls,
 * intro, size guide or hand hint, and it does not touch the viewer options.
 */
export const FlatPatternCanvas = observer(function FlatPatternCanvas({
  showGuide,
  fallback,
  onCanvasReady,
}: {
  showGuide: boolean;
  fallback?: ReactNode;
  onCanvasReady?: (api: { captureSnapshot: () => string | null }) => void;
}) {
  const { uiManager } = useMainContext();
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const demand = useViewerEventSink().performance?.demandFlatPreview;
  const captureSnapshot = useCallback((): string | null => {
    const canvas = canvasElementRef.current;
    if (!canvas) return null;
    try {
      return snapshotCanvas(canvas);
    } catch {
      return null;
    }
  }, []);
  useEffect(() => {
    onCanvasReady?.({ captureSnapshot });
  }, [captureSnapshot, onCanvasReady]);
  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    canvasElementRef.current = gl.domElement;
  }, []);

  return (
    <ProductViewer
      className="canvas-3d"
      frameloop={demand ? 'demand' : 'always'}
      orthographic
      style={{
        visibility: uiManager.isCanvasVisible ? 'visible' : 'hidden',
      }}
      camera={{ position: [0, 0, 5], zoom: 100 }}
      shadows
      fallback={fallback}
      onCreated={handleCreated}>
      <color attach="background" args={['#E7E5E4']} />
      <ResizeSync live />
      <FrameQuality />
      <Suspense fallback={null}>
        <FlatPatternScene showGuide={showGuide} />
        <LoadEnvironment />
      </Suspense>
    </ProductViewer>
  );
});
