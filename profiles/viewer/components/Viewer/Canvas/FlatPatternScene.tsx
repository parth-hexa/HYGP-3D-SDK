// Orthographic flat pattern canvas body (Viewer flatPattern). Renders only the
// flat strip meshes. The webbing takes the same pattern choice and builder as
// the 3D webbing (DesignWebbing). Camera, controls and clip planes follow the
// old Designer orthographic branch.
import {
  CameraControls,
  OrthographicCamera as DreiOrthographicCamera,
} from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

import type { PatternStripPlacement } from '@hygp/texture-engine';
import { createDefaultMaterial, TextureConfigurator } from '@hygp/viewer-react';
import { useMainContext, useViewerEventSink } from '../../../host';
import { useMyHdr } from '../../../hooks/useMyHdr';
import { useMyTexture } from '../../../hooks/useMyTexture';
import { CachedAssets } from '../../../loaders/CachedAssets';
import { updateOrthographicClipPlanes } from '../../../utils/cameraClipPlanes';
import { loadPatternMap } from './patternMap';

const WEBBING_MESH_NAMES = ['Red', 'Yellow', 'Green'];
const GUIDE_MATERIALS: Record<string, string> = {
  greenplane: '#00e676',
  yellowplane: '#ffeb3b',
  redplane: '#f44336',
};
const FLAT_MESH_NAMES = [...WEBBING_MESH_NAMES, ...Object.keys(GUIDE_MATERIALS)];
const NORMAL_REPEAT = 0.7;
const PATTERN_RASTER_HEIGHT = 500;

function guideMaterial(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    opacity: 0.2,
    side: THREE.DoubleSide,
    transparent: true,
  });
}

// Copies the flat meshes at their world transforms, as prepareDesignerScene did.
// materialFor builds the material of each copied mesh from its name.
function buildFlatGroup(
  scene: THREE.Group,
  materialFor: (name: string) => THREE.Material,
): THREE.Group {
  const flat = new THREE.Group();
  flat.name = 'FlatSceneGroup';
  scene.updateMatrixWorld(true);
  scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !FLAT_MESH_NAMES.includes(child.name)) {
      return;
    }
    const clone = child.clone(true) as THREE.Mesh;
    clone.applyMatrix4(child.matrixWorld);
    clone.visible = true;
    clone.material = materialFor(child.name);
    flat.add(clone);
  });
  return flat;
}

interface FlatBuild {
  group: THREE.Group;
  /** Every material the build created. Disposed on rebuild and unmount. */
  materials: THREE.Material[];
}

export const FlatPatternScene = observer(
  ({ showGuide = false }: { showGuide?: boolean }) => {
    const { designManager } = useMainContext();
    const { loads } = useViewerEventSink();
    const { gl, size } = useThree();
    const { productManager } = designManager;
    const modelUrl = productManager.activeModelUrl ?? productManager.modelPath;
    const selectedPattern = productManager.textureManager.selectedPattern;
    const texturePath = selectedPattern?.pngImage ?? null;
    const grid = selectedPattern?.grid ?? null;
    const placement = selectedPattern?.placement ?? null;
    const scale = placement?.scale;
    const translateX = placement?.translateX;
    const translateY = placement?.translateY;
    const explicitPlacement = useMemo<PatternStripPlacement | null>(
      () =>
        scale === undefined || translateX === undefined || translateY === undefined
          ? null
          : { scale, translateX, translateY },
      [scale, translateX, translateY],
    );
    const explicit = explicitPlacement !== null;
    const dataX = explicit ? null : (selectedPattern?.dataX ?? null);
    const currentSize = explicit
      ? null
      : (productManager.sizeManager.selectedSizeData?.size ?? null);
    const productKey = productManager.productId;
    const usable = explicit
      ? Boolean(grid || texturePath)
      : Boolean(texturePath && dataX && currentSize);
    const maxEdge = Math.min(gl.capabilities.maxTextureSize, 4096);
    const anisotropy = gl.capabilities.getMaxAnisotropy();

    const hdr = useMyHdr('white1.hdr', {
      reportAs: 'materialHdr',
      trackLoading: false,
    });
    const normalSource = useMyTexture('webbingNormal.webp', {
      trackLoading: false,
    });
    const [flat, setFlat] = useState<FlatBuild | null>(null);
    const [pattern, setPattern] = useState<THREE.Texture | null>(null);
    const controlsRef = useRef<CameraControlsImpl | null>(null);
    const webMaterials = useRef<THREE.MeshPhysicalMaterial[]>([]);
    const appliedRef = useRef<{ map: THREE.Texture; owned: boolean } | null>(
      null,
    );
    const revisionRef = useRef(0);
    const flatGroup = flat?.group ?? null;

    const normal = useMemo(() => {
      if (!normalSource) return null;
      const copy = normalSource.clone();
      copy.flipY = false;
      copy.wrapS = copy.wrapT = THREE.RepeatWrapping;
      copy.repeat.set(NORMAL_REPEAT, NORMAL_REPEAT);
      TextureConfigurator.configureAnisotropy(copy, anisotropy);
      copy.needsUpdate = true;
      return copy;
    }, [normalSource, anisotropy]);

    useEffect(() => {
      if (!modelUrl) return;
      let active = true;
      const end = loads.begin('glb');
      void CachedAssets.loadModel(modelUrl)
        .then((result) => {
          if (!active || !result.asset) return;
          const webs: THREE.MeshPhysicalMaterial[] = [];
          const materials: THREE.Material[] = [];
          const group = buildFlatGroup(result.asset.scene, (name) => {
            if (WEBBING_MESH_NAMES.includes(name)) {
              const web = createDefaultMaterial({
                envMap: hdr,
                envMapIntensity: 6.5,
                normalMap: normal,
              });
              webs.push(web);
              materials.push(web);
              return web;
            }
            const guide = guideMaterial(GUIDE_MATERIALS[name]);
            materials.push(guide);
            return guide;
          });
          webMaterials.current = webs;
          setFlat({ group, materials });
        })
        .catch(() => undefined)
        .finally(() => end());
      return () => {
        active = false;
        end();
      };
      // hdr and normal are read when the flat meshes are built.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [modelUrl, loads]);

    useEffect(() => {
      if (!flat) return;
      const { materials } = flat;
      return () => {
        for (const material of materials) material.dispose();
      };
    }, [flat]);

    // Latest-wins pattern map. The previous map stays bound until the next one
    // is ready. Explicit maps are owned here and disposed when superseded; dataX
    // maps come from the cache and are never disposed here.
    useEffect(() => {
      const revision = ++revisionRef.current;
      const apply = (next: THREE.Texture | null, owned: boolean) => {
        const previous = appliedRef.current;
        appliedRef.current = next ? { map: next, owned } : null;
        setPattern(next);
        if (previous?.owned && previous.map !== next) previous.map.dispose();
      };
      if (!usable) {
        apply(null, false);
        return;
      }
      // Pattern and placement changes are not load reports: the flat canvas
      // reports glb and hdr kinds only.
      loadPatternMap({
        texturePath,
        grid,
        placement: explicitPlacement,
        dataX,
        currentSize,
        productKey,
        rasterHeight: PATTERN_RASTER_HEIGHT,
        maxEdge,
      }).then(
        (next) => {
          if (revision !== revisionRef.current) {
            if (explicit) next?.dispose();
            return;
          }
          if (next) TextureConfigurator.configureAnisotropy(next, anisotropy);
          apply(next, explicit);
        },
        () => {
          if (revision !== revisionRef.current) return;
          apply(null, false);
        },
      );
      // grid is read as the host supplies it; the placement is read by its fields.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      usable,
      texturePath,
      grid,
      explicitPlacement,
      dataX,
      currentSize,
      productKey,
      explicit,
      maxEdge,
      anisotropy,
    ]);

    useEffect(
      () => () => {
        // Invalidate pending builds so late completions dispose themselves.
        revisionRef.current++;
        if (appliedRef.current?.owned) appliedRef.current.map.dispose();
        appliedRef.current = null;
      },
      [],
    );

    // Runs after the hooks and effects above in this component, so any load they
    // began is still pending. Kinds with nothing pending (cached HDR) report done.
    useEffect(() => {
      loads.settle();
    }, [loads]);

    useEffect(() => {
      for (const material of webMaterials.current) {
        material.map = pattern;
        material.normalMap = normal;
        material.envMap = hdr;
        material.needsUpdate = true;
      }
    }, [pattern, normal, hdr, flatGroup]);

    useEffect(() => {
      if (!flatGroup) return;
      flatGroup.traverse((child) => {
        if (child.name === 'greenplane') child.visible = showGuide;
      });
    }, [flatGroup, showGuide]);

    // Centre and clip on the Green mesh, as the Designer orthographic branch did.
    useEffect(() => {
      const controls = controlsRef.current;
      if (!flatGroup || !controls) return;
      let green: THREE.Mesh | null = null;
      flatGroup.traverse((child) => {
        if (child instanceof THREE.Mesh && child.name === 'Green') green = child;
      });
      if (!green) return;
      const box = new THREE.Box3().setFromObject(green);
      const center = box.getCenter(new THREE.Vector3());
      controls.setTarget(center.x, center.y, center.z, false);
      updateOrthographicClipPlanes(controls, box);
    }, [flatGroup]);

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
            controlsRef.current = controls;
          }}
          maxPolarAngle={Math.PI / 2}
          minPolarAngle={Math.PI / 2}
          polarRotateSpeed={0}
          azimuthRotateSpeed={0}
          boundaryFriction={size.height / 2}
          maxZoom={20}
          minZoom={5}
        />
        {flatGroup && <primitive object={flatGroup} />}
      </>
    );
  },
);
