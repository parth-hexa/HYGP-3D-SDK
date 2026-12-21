import { meshEnvironment, MetalObj } from '@hygp/viewer-react';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import { useMainContext, useViewerEventSink } from '../../../../host';
import { CachedAssets } from '../../../../loaders/CachedAssets';
import { ProductType } from '../../../../catalog';
import { PatternBinding } from '../DesignWebbing';
import { LoadContactShadows } from '../LoadContactShadows';

interface MatchingLeashPreview3DProps {
  controlsRefOverride?: CameraControlsImpl | null;
  onErrorChange: (error: string | null) => void;
  onLoadingChange: (isLoading: boolean) => void;
  onReadyToRevealChange: (isReady: boolean) => void;
  retryNonce: number;
}

interface ClonedLeashMeshes {
  hookMesh: THREE.Mesh | null;
  leashMesh: THREE.Mesh | null;
  modelUrl: string;
  scene: THREE.Group;
  stitchMeshes: THREE.Mesh[];
}

function extractLeashMeshes(
  sourceScene: THREE.Group,
  modelUrl: string,
): ClonedLeashMeshes {
  const scene = sourceScene.clone(true);
  scene.updateMatrixWorld(true);

  const hookObj = scene.getObjectByName('Hook');
  const leashObj = scene.getObjectByName('Leash');
  const stitchMeshes: THREE.Mesh[] = [];

  for (const stitchName of ['Stiches', 'Stitches']) {
    const stitchObj = scene.getObjectByName(stitchName);
    if (stitchObj instanceof THREE.Mesh) {
      stitchMeshes.push(stitchObj as THREE.Mesh);
    }
  }

  return {
    hookMesh: hookObj instanceof THREE.Mesh ? hookObj : null,
    leashMesh: leashObj instanceof THREE.Mesh ? leashObj : null,
    modelUrl,
    scene,
    stitchMeshes,
  };
}

export const MatchingLeashPreview3D = observer(
  ({
    controlsRefOverride,
    onErrorChange,
    onLoadingChange,
    onReadyToRevealChange,
    retryNonce,
  }: MatchingLeashPreview3DProps) => {
    const { design3DManager, designManager } = useMainContext();
    const { loads } = useViewerEventSink();
    const { productManager } = designManager;
    const camera = useThree((s) => s.camera);

    const matchingVariant = productManager.matchingLeashVariant;
    const modelUrl = matchingVariant?.model ?? null;
    const leashSize = matchingVariant?.size ?? null;
    const selectedPattern = productManager.textureManager.selectedPattern;
    const selectedMetalHex =
      productManager.buckleManager.currentMetalColor?.hex ?? '#aaaaaa';
    const controlsRef =
      controlsRefOverride !== undefined
        ? controlsRefOverride
        : design3DManager.cameraManager.controllRef;

    const groupRef = useRef<THREE.Group | null>(null);
    const [hasGroupMounted, setHasGroupMounted] = useState(false);
    const lastFittedUrlRef = useRef<string | null>(null);
    const [fittedModelUrl, setFittedModelUrl] = useState<string | null>(null);

    const [loadedMeshes, setLoadedMeshes] = useState<ClonedLeashMeshes | null>(
      () => {
        if (!modelUrl) return null;
        const cached = CachedAssets.getModel(modelUrl);
        return cached ? extractLeashMeshes(cached.scene, modelUrl) : null;
      },
    );
    const [isModelLoading, setIsModelLoading] = useState<boolean>(() => {
      if (!modelUrl) return true;
      return !CachedAssets.getModel(modelUrl);
    });
    const [isTextureReady, setIsTextureReady] = useState<boolean>(false);

    useEffect(() => {
      if (!modelUrl) {
        setLoadedMeshes(null);
        setIsModelLoading(true);
        onErrorChange(null);
        return;
      }

      const cached = CachedAssets.getModel(modelUrl);
      if (cached) {
        setLoadedMeshes(extractLeashMeshes(cached.scene, modelUrl));
        setIsModelLoading(false);
        onErrorChange(null);
        return;
      }

      let cancelled = false;
      setIsModelLoading(true);
      onErrorChange(null);

      const endLoad = loads.begin('glb');
      void CachedAssets.loadModel(modelUrl).then((result) => {
        endLoad();
        if (cancelled) return;
        if (result.asset) {
          setLoadedMeshes(extractLeashMeshes(result.asset.scene, modelUrl));
          setIsModelLoading(false);
          onErrorChange(null);
        } else {
          setLoadedMeshes(null);
          setIsModelLoading(false);
          onErrorChange('Could not load the matching leash 3D model.');
        }
      });

      return () => {
        cancelled = true;
      };
    }, [modelUrl, retryNonce, onErrorChange, loads]);

    const hasPattern = Boolean(
      selectedPattern?.pngImage && selectedPattern?.dataX && leashSize,
    );
    const effectiveTextureReady = hasPattern ? isTextureReady : true;
    const activeMeshes =
      loadedMeshes && loadedMeshes.modelUrl === modelUrl ? loadedMeshes : null;

    const isStillLoading =
      !modelUrl || isModelLoading || !activeMeshes || !effectiveTextureReady;
    const isCameraFitted = Boolean(
      activeMeshes && fittedModelUrl === activeMeshes.modelUrl,
    );

    useEffect(() => {
      onLoadingChange(isStillLoading);
    }, [isStillLoading, onLoadingChange]);

    useEffect(() => {
      onReadyToRevealChange(!isStillLoading && isCameraFitted);
    }, [isCameraFitted, isStillLoading, onReadyToRevealChange]);

    const handleGroupRef = useCallback((node: THREE.Group | null) => {
      groupRef.current = node;
      setHasGroupMounted(Boolean(node));
    }, []);

    useEffect(() => {
      const group = groupRef.current;
      if (!group || !activeMeshes || !controlsRef) return;
      if (lastFittedUrlRef.current === activeMeshes.modelUrl) return;

      let cancelled = false;

      const fitLeash = async () => {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        if (cancelled || !groupRef.current) return;

        groupRef.current.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(groupRef.current);
        if (bounds.isEmpty()) return;

        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        bounds.getCenter(center);
        bounds.getSize(size);

        const modelRadius = size.length() * 0.5;
        const dynamicNear = THREE.MathUtils.clamp(modelRadius * 0.1, 0.1, 100);
        const dynamicFar = THREE.MathUtils.clamp(modelRadius * 30, 500, 10000);

        camera.near = dynamicNear;
        camera.far = Math.max(dynamicFar, dynamicNear + 1);
        camera.updateProjectionMatrix();

        controlsRef.cancel();
        controlsRef.minPolarAngle = 0;
        controlsRef.maxPolarAngle = Math.PI / 2;
        controlsRef.minDistance = 0;

        // Match CameraSync + useFitModel + CameraManager.focusSize for ProductType.LEASH:
        // fitModelMesh is `leashMesh`, camera target is the visible bounds center,
        // and `rotateTo(0, Math.PI / 2.15)` runs AFTER `fitToBox` (since fitToBox
        // snaps polarAngle to the nearest PI/2 multiple).
        const fitTarget = activeMeshes.leashMesh ?? groupRef.current;

        await controlsRef.rotateTo(0, Math.PI / 2, false);
        await controlsRef.fitToBox(fitTarget, false);
        if (cancelled) return;
        const baseFittedDistance = Math.max(1, controlsRef.distance);

        await controlsRef.fitToBox(fitTarget, false, {
          paddingBottom: 4,
          paddingLeft: 4,
          paddingRight: 4,
          paddingTop: 4,
        });
        await controlsRef.setTarget(center.x, center.y, center.z, false);
        await controlsRef.rotateTo(0, Math.PI / 2.5, false);

        if (cancelled) return;
        controlsRef.minDistance = baseFittedDistance * 0.8;
        controlsRef.maxDistance = controlsRef.minDistance * 4;
        lastFittedUrlRef.current = activeMeshes.modelUrl;

        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        if (!cancelled) {
          setFittedModelUrl(activeMeshes.modelUrl);
        }
      };

      void fitLeash();

      return () => {
        cancelled = true;
      };
    }, [activeMeshes, camera, controlsRef]);

    const sourceEnvMap = meshEnvironment(activeMeshes?.leashMesh);
    if (!activeMeshes) {
      return null;
    }

    return (
      <>
        <group ref={handleGroupRef}>
          {activeMeshes.hookMesh && (
            <MetalObj
              key={activeMeshes.hookMesh.uuid}
              isDoubleSided
              mesh={activeMeshes.hookMesh}
              metalColor={selectedMetalHex}
            />
          )}
          {activeMeshes.leashMesh &&
            selectedPattern?.pngImage &&
            selectedPattern?.dataX &&
            leashSize && (
              <PatternBinding
                currentSize={leashSize}
                dataX={selectedPattern.dataX}
                envMap={sourceEnvMap}
                loadDependencyKey={`leash-preview:${activeMeshes.modelUrl}`}
                mesh={activeMeshes.leashMesh}
                onTextureReadyChange={setIsTextureReady}
                productKey={ProductType.LEASH}
                side={THREE.DoubleSide}
                texturePath={selectedPattern.pngImage}
                showLoadingIndicator={false}
              />
            )}
          {activeMeshes.stitchMeshes.map((mesh) => (
            <primitive key={mesh.uuid} object={mesh} />
          ))}
        </group>
        {hasGroupMounted && groupRef.current && (
          <LoadContactShadows
            far={100}
            groupRef={groupRef}
            updateUrl={activeMeshes.modelUrl}
          />
        )}
      </>
    );
  },
);
