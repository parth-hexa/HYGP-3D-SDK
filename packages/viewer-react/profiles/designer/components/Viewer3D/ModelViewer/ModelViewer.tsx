import {
  applyPatternTextureToScene,
  prepareDesignerScene,
} from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import React, { useEffect, useState } from 'react';
import * as THREE from 'three';

import { MeshInfo } from '../../../core/MeshInfo';
import { useMainContext } from '../../../host';
import { MaterialManager } from '../../../state/MaterialManager';
import type { ProductStore } from '../../../host';
import {
  updateOrthographicClipPlanes,
  updatePerspectiveClipPlanes,
} from '../../../utils/cameraClipPlanes';
import { Logger } from '../../../host';
import { Utils3D } from '../../../utils/Utils3D';

function notifyPatternMeshReadyIfNeeded(
  orthographic: boolean,
  texture: THREE.Texture | null,
  productStore: ProductStore,
): void {
  if (orthographic || !texture) {
    return;
  }
  productStore.schedulePatternMeshTextureReady();
}

export const ModelViewer: React.FC<{ orthographic?: boolean }> = observer(
  ({ orthographic = false }) => {
    const { productStore, design3DManager, shopManager, loadingManager } =
      useMainContext();
    const { meshManager, cameraManager } = design3DManager;
    const activeVariant = productStore.activeVariant;
    const selectedProductType = productStore.selectedProductType;

    const variantManager = shopManager.variantManager;
    const hardwareId = variantManager.selectedHardwareId;
    const hardwares = variantManager.getAvailableMaterialsForType(
      variantManager.selectedProductTypeName || '',
    );
    const selectedHardware = hardwares.find((h) => h.id === hardwareId);
    const isPlastic = selectedHardware?.name.toLowerCase() === 'plastic';

    // Get selected color hex
    const colors = variantManager.getAvailableColorsForType(
      variantManager.selectedProductTypeName || '',
    );
    const selectedColorObj = colors.find(
      (c) => c.id === variantManager.selectedColorId,
    );
    const baseColorHex = selectedColorObj?.hexCode || '#ececec';
    const plasticColorHex = selectedColorObj?.plasticHexCode || baseColorHex;

    // Use plasticModel if applicable, otherwise fallback to standard model
    const modelUrl =
      isPlastic && activeVariant?.plasticModel
        ? activeVariant.plasticModel
        : activeVariant?.model;

    const [loadedScene, setLoadedScene] = useState<{
      group: THREE.Group;
      url: string;
    } | null>(null);
    const [filteredScene, setFilteredScene] = useState<THREE.Group | null>(
      null,
    );

    const sceneGroup = loadedScene?.group || null;

    useEffect(() => {
      if (!modelUrl) {
        return;
      }

      let isMounted = true;

      const loadModel = async () => {
        loadingManager.setLoadingState('glb', false);
        try {
          const loadedGroup = await Utils3D.loadGLTF(modelUrl);

          if (!isMounted) {
            return;
          }

          const meshInfos: MeshInfo[] = [];
          loadedGroup.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              meshInfos.push(MeshInfo.parseMeshInfo(child as THREE.Mesh));
            }
          });

          meshManager.setMeshInfos(meshInfos);
          meshManager.setGroupRef(loadedGroup);
          setLoadedScene({ group: loadedGroup, url: modelUrl });
          loadingManager.setLoadingState('glb', true);
        } catch (error) {
          Logger.error(`[ModelViewer] Failed to load GLB model: ${error}`);
          loadingManager.setLoadingState('glb', true);
        }
      };

      loadModel();

      return () => {
        isMounted = false;
      };
    }, [modelUrl, meshManager, loadingManager]);

    const patternTexture = productStore.patternTexture;

    // Create flattened group with custom materials applied to allowed meshes
    useEffect(() => {
      if (!sceneGroup || !loadedScene || loadedScene.url !== modelUrl) {
        // If the model hasn't loaded yet or is currently changing, keep the old filteredScene rendered
        // to avoid flickering until the new model is ready.
        if (!sceneGroup) {
          setFilteredScene(null);
        }
        return;
      }

      let isMounted = true;

      const prepareScene = async () => {
        loadingManager.setLoadingState('materials', false);
        const flatGroup = await prepareDesignerScene(
          sceneGroup,
          selectedProductType,
          orthographic,
          productStore.isGreenPlaneVisible,
          (child) =>
            MaterialManager.createMaterialForMesh(
              selectedProductType,
              child.name,
              child.material,
              patternTexture,
              isPlastic,
              baseColorHex,
              plasticColorHex,
              loadingManager,
            ),
        );
        if (isMounted) {
          setFilteredScene(flatGroup);
          if (patternTexture) {
            applyPatternTextureToScene(flatGroup, patternTexture);
            notifyPatternMeshReadyIfNeeded(
              orthographic,
              patternTexture,
              productStore,
            );
          }
        }
        loadingManager.setLoadingState('materials', true);
      };

      prepareScene();

      return () => {
        isMounted = false;
      };
    }, [
      sceneGroup,
      loadedScene,
      modelUrl,
      selectedProductType,
      orthographic,
      baseColorHex,
      plasticColorHex,
      isPlastic,
      patternTexture,
      loadingManager,
      productStore,
      productStore.isGreenPlaneVisible,
    ]);

    // Fast material map updates when pattern texture is regenerated (avoids cloning model group)
    useEffect(() => {
      if (!filteredScene) return;

      applyPatternTextureToScene(filteredScene, patternTexture);
      notifyPatternMeshReadyIfNeeded(
        orthographic,
        patternTexture,
        productStore,
      );
    }, [filteredScene, patternTexture, orthographic, productStore]);

    // Fit camera to bounding box of visible meshes and set target to center
    useEffect(() => {
      if (!filteredScene) {
        return;
      }

      const cameraControls = orthographic
        ? cameraManager.orthographicCameraRef
        : cameraManager.perspectiveCameraRef;

      if (!cameraControls) {
        return;
      }

      if (orthographic) {
        let greenMesh: THREE.Mesh | null = null;

        filteredScene.traverse((child) => {
          if (child instanceof THREE.Mesh && child.name === 'Green') {
            greenMesh = child;
          }
        });

        if (!greenMesh) {
          return;
        }

        const boundingBox = new THREE.Box3().setFromObject(greenMesh);
        const center = boundingBox.getCenter(new THREE.Vector3());

        // Center orthographic camera based on Green mesh
        cameraControls.setTarget(center.x, center.y, center.z, false);
        updateOrthographicClipPlanes(cameraControls, boundingBox);

        return;
      }

      // Perspective mode
      const visibleMeshes: THREE.Mesh<
        THREE.BufferGeometry,
        THREE.Material | THREE.Material[]
      >[] = [];

      filteredScene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.visible) {
          visibleMeshes.push(
            child as THREE.Mesh<
              THREE.BufferGeometry,
              THREE.Material | THREE.Material[]
            >,
          );
        }
      });

      if (visibleMeshes.length === 0) {
        return;
      }

      const boundingBox = Utils3D.getBoundingBox(visibleMeshes);
      const center = boundingBox.getCenter(new THREE.Vector3());

      const sphere = boundingBox.getBoundingSphere(new THREE.Sphere());
      const radius = sphere.radius;

      cameraControls.minDistance = radius * 2.2;
      cameraControls.maxDistance = radius * 6.0;

      const syncPerspectiveClip = () => {
        updatePerspectiveClipPlanes(cameraControls, radius);
      };

      syncPerspectiveClip();
      cameraControls.addEventListener('controlend', syncPerspectiveClip);

      // Reset camera orientation to front-facing (azimuth = 0, polar = PI/2) with animation
      cameraControls.setLookAt(
        center.x,
        center.y,
        center.z + radius * 3.0,
        center.x,
        center.y,
        center.z,
        true,
      );

      void cameraControls
        .fitToBox(boundingBox, true, {
          paddingBottom: 5,
          paddingLeft: 0,
          paddingRight: 0,
          paddingTop: 5,
        })
        .then(syncPerspectiveClip);

      return () => {
        cameraControls.removeEventListener('controlend', syncPerspectiveClip);
      };
    }, [filteredScene, orthographic, cameraManager]);

    if (!filteredScene) {
      return null;
    }

    return <primitive object={filteredScene} />;
  },
);
