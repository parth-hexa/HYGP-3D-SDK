'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useThree, type RootState } from '@react-three/fiber';
import {
  Box3,
  Group,
  Mesh,
  TextureLoader,
  Vector3,
  Texture,
  Material,
  BufferGeometry,
  PerspectiveCamera,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PMREMGenerator } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createDefaultMaterial,
  createMetalMaterial,
  createPlasticMaterial,
} from './materials.js';
import { TextureConfigurator } from './sampler.js';
import { visibleMeshNamesByProductType } from './profiles.js';
import { ProductViewer } from './index.js';

export type CollarProps = {
  modelUrl: string;
  textureUrl: string;
  material: 'metal' | 'plastic';
  color: string;
  onError: (error: unknown) => void;
};

// For approved, self-contained assembled GLBs with a single named webbing slot.
export function bindCollar(
  group: Group,
  map: Texture,
  material: CollarProps['material'],
  color: string,
  own: (m: Material) => void,
) {
  const parts = new Map<string, Mesh>();
  const allowed: readonly string[] = visibleMeshNamesByProductType.DOG_COLLAR;
  group.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (!allowed.includes(node.name)) {
      node.visible = false;
      return;
    }
    if (parts.has(node.name) || Array.isArray(node.material))
      throw Error('Ambiguous collar part ' + node.name);
    parts.set(node.name, node);
  });
  const web = parts.get('Web');
  if (!web?.geometry.getAttribute('uv') || !parts.has('Buckle'))
    throw Error('Missing required collar binding');
  TextureConfigurator.configureBase(map);
  const image = map.image as { width: number; height: number };
  if (!image?.height || !image.width) throw Error('Missing texture pixels');
  TextureConfigurator.configureRepeat(map, image.height / image.width, 1);
  web.material = createDefaultMaterial({ map });
  own(web.material);
  for (const name of ['Buckle', 'D_Ring', 'Tri_Glide']) {
    const part = parts.get(name);
    if (!part) continue;
    part.material =
      material === 'plastic' && name !== 'D_Ring'
        ? createPlasticMaterial({ color })
        : createMetalMaterial(color);
    own(part.material);
  }
}

export function CollarScene({
  modelUrl,
  textureUrl,
  material,
  color,
  onError,
}: CollarProps) {
  const { camera, gl, size, scene: root } = useThree();
  useEffect(() => {
    const previous = root.environment;
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const env = generator.fromScene(room);
    root.environment = env.texture;
    room.dispose();
    generator.dispose();
    return () => {
      root.environment = previous;
      env.dispose();
    };
  }, [gl, root]);
  const [group, setGroup] = useState<Group | null>(null);
  useEffect(() => {
    let active = true;
    const resources = new Set<Material | Texture | BufferGeometry>();
    const clean = () => {
      resources.forEach((r) => r.dispose());
      resources.clear();
    };
    async function load() {
      const { scene } = await new GLTFLoader().loadAsync(modelUrl);
      scene.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        resources.add(node.geometry);
        for (const mat of [node.material].flat()) {
          resources.add(mat);
          for (const v of Object.values(mat))
            if (v instanceof Texture) resources.add(v);
        }
      });
      if (!active) {
        clean();
        return;
      }
      const map = await new TextureLoader().loadAsync(textureUrl);
      resources.add(map);
      if (!active) {
        clean();
        return;
      }
      bindCollar(scene, map, material, color, (m) => resources.add(m));
      scene.updateMatrixWorld(true);
      setGroup(scene);
    }
    setGroup(null);
    load().catch((e) => {
      clean();
      if (active) onError(e);
    });
    return () => {
      active = false;
      clean();
    };
  }, [modelUrl, textureUrl, material, color, onError]);
  useEffect(() => {
    if (
      !group ||
      !(camera instanceof PerspectiveCamera) ||
      !size.width ||
      !size.height
    )
      return;
    const bounds = new Box3();
    group.traverseVisible((o) => {
      if (o instanceof Mesh) {
        o.geometry.computeBoundingBox();
        bounds.union(
          o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld),
        );
      }
    });
    const radius = bounds.getSize(new Vector3()).length() / 2;
    if (!Number.isFinite(radius) || !radius) {
      onError(Error('Invalid bounds'));
      return;
    }
    const center = bounds.getCenter(new Vector3());
    const distance =
      (radius * 1.1) /
      Math.sin(
        Math.atan(
          Math.tan((camera.fov * Math.PI) / 360) *
            Math.min(1, size.width / size.height),
        ),
      );
    camera.near = radius / 100;
    camera.far = distance * 12;
    camera.position
      .copy(center)
      .add(new Vector3().setFromSphericalCoords(distance, Math.PI / 2.2, 0.2));
    camera.updateProjectionMatrix();
    const controls = new OrbitControls(camera, gl.domElement);
    controls.target.copy(center);
    controls.enablePan = false;
    controls.minDistance = radius;
    controls.maxDistance = distance * 4;
    controls.update();
    return () => controls.dispose();
  }, [group, camera, gl, size.width, size.height, onError]);
  return group ? (
    <>
      <hemisphereLight intensity={2} />
      <directionalLight position={[4, 6, 5]} intensity={3} />
      <primitive object={group} dispose={null} />
    </>
  ) : null;
}

/**
 * Canvas, camera and scene for one collar. onError covers load failures and a
 * lost GPU context. The host keeps its own fallback and error boundary.
 */
export function CollarViewer({
  fallback,
  ...scene
}: CollarProps & { fallback?: ReactNode }) {
  const { onError } = scene;
  const onCreated = useCallback(
    ({ gl }: RootState) => {
      gl.domElement.addEventListener(
        'webglcontextlost',
        () => onError(Error('WebGL context lost')),
        { once: true },
      );
    },
    [onError],
  );
  return (
    <ProductViewer
      camera={{ fov: 45 }}
      fallback={fallback}
      onCreated={onCreated}>
      <CollarScene {...scene} />
    </ProductViewer>
  );
}
