import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
export function HarnessBase({
  base,
  normalMap,
}: {
  base: THREE.Mesh | undefined;
  normalMap: THREE.Texture | null;
}) {
  const sourceMaterial =
    base?.material instanceof THREE.MeshStandardMaterial ||
    base?.material instanceof THREE.MeshPhysicalMaterial
      ? base.material
      : null;

  if (normalMap) {
    normalMap.flipY = false;
  }

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#000000'),
      envMap: sourceMaterial?.envMap ?? null,
      envMapIntensity: sourceMaterial?.envMap ? 6.5 : 0,
      metalness: 0.5,
      normalMap,
      normalScale: new THREE.Vector2(30.5, -30.5),
      roughness: 1,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    mat.needsUpdate = true;
    return mat;
  }, [normalMap, sourceMaterial]);

  useEffect(() => () => material.dispose(), [material]);
  if (!base) {
    return null;
  }

  return (
    <mesh
      key={base.uuid}
      geometry={base.geometry}
      material={material}
      position={base.position}
      rotation={base.rotation}
      scale={base.scale}
    />
  );
}
export function HarnessBelt({
  belts,
  beltNormalMap,
}: {
  belts: THREE.Mesh | undefined;
  beltNormalMap: THREE.Texture | null;
}) {
  const sourceMaterial =
    belts?.material instanceof THREE.MeshStandardMaterial ||
    belts?.material instanceof THREE.MeshPhysicalMaterial
      ? belts.material
      : null;

  if (beltNormalMap) {
    beltNormalMap.flipY = false;
  }

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#000'),
      envMap: sourceMaterial?.envMap ?? null,
      envMapIntensity: sourceMaterial?.envMap ? 6.5 : 0,
      metalness: 1,
      normalMap: beltNormalMap,
      normalScale: new THREE.Vector2(30.5, -30.5),
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    mat.needsUpdate = true;
    return mat;
  }, [beltNormalMap, sourceMaterial]);

  useEffect(() => () => material.dispose(), [material]);
  if (!belts) {
    return null;
  }

  return (
    <mesh
      key={belts.uuid}
      geometry={belts.geometry}
      material={material}
      position={belts.position}
      rotation={belts.rotation}
      scale={belts.scale}
    />
  );
}
export function HarnessBottom({
  bottom,
  baseColorMap,
  normalMap,
  metallicMap,
}: {
  bottom: THREE.Mesh | undefined;
  baseColorMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  metallicMap: THREE.Texture | null;
}) {
  const sourceMaterial =
    bottom?.material instanceof THREE.MeshStandardMaterial ||
    bottom?.material instanceof THREE.MeshPhysicalMaterial
      ? bottom.material
      : null;

  [baseColorMap, normalMap, metallicMap].forEach((texture) => {
    if (texture) {
      texture.flipY = false;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(5, 5);
    }
  });
  if (baseColorMap) baseColorMap.colorSpace = THREE.SRGBColorSpace;

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e8e8e8'),
      envMap: sourceMaterial?.envMap ?? null,
      map: baseColorMap,
      metalness: 0,
      metalnessMap: metallicMap,
      normalMap,
      normalScale: new THREE.Vector2(30.5, -30.5),
      roughness: 1,
      side: THREE.DoubleSide,
    });
    mat.needsUpdate = true;
    return mat;
  }, [baseColorMap, normalMap, metallicMap, sourceMaterial]);

  useEffect(() => () => material.dispose(), [material]);
  if (!bottom) {
    return null;
  }

  return (
    <mesh
      key={bottom.uuid}
      geometry={bottom.geometry}
      material={material}
      position={bottom.position}
      rotation={bottom.rotation}
      scale={bottom.scale}
    />
  );
}
