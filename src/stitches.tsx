import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
function markMaterialNeedsUpdate(material: THREE.Material | THREE.Material[]) {
  if (Array.isArray(material)) {
    material.forEach((entry) => {
      entry.needsUpdate = true;
    });
    return;
  }

  material.needsUpdate = true;
}

export function StitchMeshes({
  meshes,
  normal,
  alpha,
}: {
  meshes: readonly THREE.Mesh[];
  normal: THREE.Texture | null;
  alpha: THREE.Texture | null;
}) {
  const stitchingMaterial = useMemo(() => {
    if (!normal || !alpha) return null;

    [normal, alpha].forEach((texture) => {
      texture.flipY = false;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.needsUpdate = true;
    });

    alpha.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshPhysicalMaterial({
      alphaMap: alpha,
      color: '#ffffff',
      normalMap: normal,
      side: THREE.DoubleSide,
      transparent: true,
    });
  }, [normal, alpha]);

  useEffect(() => {
    if (!stitchingMaterial) return;

    const originalMaterials = new Map<
      THREE.Mesh,
      THREE.Material | THREE.Material[]
    >();

    meshes.forEach((mesh) => {
      originalMaterials.set(mesh, mesh.material);
      mesh.material = stitchingMaterial;
      markMaterialNeedsUpdate(mesh.material);
    });

    return () => {
      originalMaterials.forEach((material, mesh) => {
        mesh.material = material;
        markMaterialNeedsUpdate(mesh.material);
      });
    };
  }, [meshes, stitchingMaterial]);

  useEffect(() => {
    return () => {
      stitchingMaterial?.dispose();
    };
  }, [stitchingMaterial]);

  return (
    <>
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </>
  );
}
