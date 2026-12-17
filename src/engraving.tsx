import * as THREE from 'three';
import type { ComponentType, ReactNode } from 'react';
function prepareDecalTexture(
  texture: THREE.Texture | null,
  isNormalMap: boolean = false,
): THREE.Texture | null {
  if (!texture) return null;
  texture.colorSpace = isNormalMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  texture.needsUpdate = true;
  return texture;
}

export function engravingDimensions(
  mesh: THREE.Mesh | undefined | null,
  fallback: { width: number; height: number },
) {
  if (mesh) {
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    if (box) {
      const size = new THREE.Vector3();
      box.getSize(size);
      // Scale world units → pixels using a fixed density so text stays sharp.
      const PX_PER_UNIT = 40;
      return {
        height: Math.max(1, Math.round(size.y * PX_PER_UNIT)),
        width: Math.max(1, Math.round(size.x * PX_PER_UNIT)),
      };
    }
  }

  return { width: fallback.width, height: fallback.height };
}

type Triple = [number, number, number];
export function EngravedBuckle({
  buckleMesh,
  planeMesh,
  texture,
  normalTexture,
  Decal,
}: {
  buckleMesh: THREE.Mesh;
  planeMesh: THREE.Mesh;
  texture: THREE.Texture | null;
  normalTexture: THREE.Texture | null;
  Decal: ComponentType<{
    position: Triple;
    rotation: Triple;
    scale: Triple;
    children?: ReactNode;
  }>;
}) {
  const decalTexture = prepareDecalTexture(texture);
  const decalNormalTexture = prepareDecalTexture(normalTexture, true);
  planeMesh.geometry.computeBoundingBox();
  const size = planeMesh.geometry.boundingBox?.getSize(new THREE.Vector3());
  if (!decalTexture || !size) return null;
  const world = new THREE.Vector3();
  const planeQuat = new THREE.Quaternion();
  const buckleQuat = new THREE.Quaternion();
  const localQuat = new THREE.Quaternion();
  const euler = new THREE.Euler();

  planeMesh.getWorldPosition(world);
  planeMesh.getWorldQuaternion(planeQuat);
  buckleMesh.getWorldQuaternion(buckleQuat);

  const local = buckleMesh.worldToLocal(world.clone());
  localQuat.copy(buckleQuat).invert().multiply(planeQuat);
  euler.setFromQuaternion(localQuat);

  const localDecalPosition: [number, number, number] = [
    local.x,
    local.y,
    local.z,
  ];
  const localDecalRotation: [number, number, number] = [
    euler.x,
    euler.y,
    euler.z,
  ];

  // Project decal directly onto buckle mesh to avoid reprojection warping.
  return (
    <mesh
      geometry={buckleMesh.geometry}
      position={buckleMesh.position}
      rotation={buckleMesh.rotation}
      scale={buckleMesh.scale}
    >
      <meshStandardMaterial transparent opacity={0} depthWrite={false} />
      <Decal
        position={localDecalPosition}
        scale={[size.x, size.y, 5]}
        rotation={localDecalRotation}
      >
        <meshPhysicalMaterial
          map={decalTexture}
          normalMap={decalNormalTexture ?? undefined}
          transparent
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          normalScale={new THREE.Vector2(1.05, 1.05)}
        />
      </Decal>
    </mesh>
  );
}
