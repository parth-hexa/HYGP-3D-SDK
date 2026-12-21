// Orthographic flat pattern canvas body (Viewer flatPattern). Renders only the
// flat strip meshes. The webbing uses the same center crop as
// the 3D webbing (DesignWebbing). Camera, controls and clip planes follow the
// old Designer orthographic branch.
import {
  CameraControls,
  OrthographicCamera as DreiOrthographicCamera,
} from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

import { flatCollarUV, type PatternStripPlacement } from '@hygp/texture-engine';
import { createDefaultMaterial, TextureConfigurator } from '@hygp/viewer-react';
import { useMainContext, useViewerEventSink } from '../../../host';
import { usePatternSource } from '../../../hooks/usePatternSource';
import { useMyHdr } from '../../../hooks/useMyHdr';
import { useMyTexture } from '../../../hooks/useMyTexture';
import { CachedAssets } from '../../../loaders/CachedAssets';
import { updateOrthographicClipPlanes } from '../../../utils/cameraClipPlanes';
import { rastersFor } from '../../../loaders/RasterSession';
import { loadFlatTile, resolvePatternTransform } from './patternMap';

const WEBBING_MESH_NAMES = ['Red', 'Yellow', 'Green'];
const GUIDE_MATERIALS: Record<string, string> = {
  greenplane: '#00e676',
  yellowplane: '#ffeb3b',
  redplane: '#f44336',
};
const FLAT_MESH_NAMES = [...WEBBING_MESH_NAMES, ...Object.keys(GUIDE_MATERIALS)];
const NORMAL_REPEAT = 0.7;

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
    const host = useMainContext();
    const session = rastersFor(host);
    const { designManager } = host;
    const { loads } = useViewerEventSink();
    const gl = useThree((s) => s.gl);
    const size = useThree((s) => s.size);
    const invalidate = useThree((s) => s.invalidate);
    const { productManager } = designManager;
    const modelUrl = productManager.activeModelUrl ?? productManager.modelPath;
    const { grid, texturePath, placement, manager, dataX: saved } = usePatternSource();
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
    const explicit = Boolean(manager || explicitPlacement);
    const dataX = explicit ? null : saved;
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
    const [tile, setTile] = useState<Awaited<ReturnType<typeof loadFlatTile>> | null>(null);
    const controlsRef = useRef<CameraControlsImpl | null>(null);
    const webMaterials = useRef<THREE.MeshPhysicalMaterial[]>([]);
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

    // Rasterize once per source. Slider edits move the sampler synchronously,
    // so all three bands use the same placement on the same frame.
    useEffect(() => {
      if (!usable) {
        setTile(null);
        return;
      }
      let active = true;
      const abort = new AbortController();
      const end = loads.beginTexture();
      loadFlatTile(grid, texturePath, maxEdge, abort.signal, session).then(
        (next) => {
          if (!active) {
            next.map.dispose();
            return;
          }
          TextureConfigurator.configureAnisotropy(next.map, anisotropy);
          setTile(next);
        },
        () => { if (active) setTile(null); },
      ).finally(end);
      return () => { active = false; abort.abort(); end(); };
    }, [usable, grid, texturePath, maxEdge, anisotropy, loads, session]);

    useEffect(() => () => tile?.map.dispose(), [tile]);

    const transform = useMemo(() => resolvePatternTransform({
      placement: explicitPlacement, dataX, currentSize, productKey,
    }), [explicitPlacement, dataX, currentSize, productKey]);
    const pattern = usable && (manager || transform) && tile ? tile.map : null;

    useLayoutEffect(() => {
      if (!tile || !pattern) return;
      if (manager) {
        pattern.userData = { width: tile.width, height: tile.height, legacy: false };
        return manager.bind(pattern, productKey, invalidate, true);
      }
      if (!transform) return;
      const uv = flatCollarUV(tile, {
        scale: transform.textureScale,
        translateX: transform.translateX,
        translateY: transform.translateY,
      });
      pattern.repeat.set(...uv.repeat);
      pattern.offset.set(...uv.offset);
      invalidate();
    }, [tile, pattern, transform, invalidate, manager, productKey]);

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
      invalidate();
    }, [pattern, normal, hdr, flatGroup, invalidate]);

    useEffect(() => {
      if (!flatGroup) return;
      flatGroup.traverse((child) => {
        if (child.name === 'greenplane') child.visible = showGuide;
      });
      invalidate();
    }, [flatGroup, showGuide, invalidate]);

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
      invalidate();
    }, [flatGroup, invalidate]);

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
