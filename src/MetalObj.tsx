import { createMetalMaterial } from './materials.js';
import { useEffect, useState } from 'react';
import * as THREE from 'three';

export interface MetalObjProps {
  /** Source mesh geometry/transform is reused from the loaded GLTF mesh. */
  mesh: THREE.Mesh;
  /** Albedo color override. */
  metalColor?: THREE.ColorRepresentation;
  /** Metalness, default 1. */
  metalness?: number;
  /** Roughness, default 0. */
  roughness?: number;
  isDoubleSided?: boolean;
}

export function MetalObj({
  mesh,
  metalColor = '#aaaaaa',
  metalness = 1,
  roughness = 0,
  isDoubleSided = false,
}: MetalObjProps) {
  const [material] = useState(() =>
    createMetalMaterial(metalColor, metalness, roughness),
  );
  useEffect(() => {
    const mat = material;
    return () => {
      mat.dispose();
    };
  }, [material]);

  useEffect(() => {
    const mat = material;
    mat.color.set(metalColor);
    mat.metalness = metalness;
    mat.roughness = roughness;
    mat.side = isDoubleSided ? THREE.DoubleSide : THREE.FrontSide;
    mat.needsUpdate = true;
  }, [material, metalColor, metalness, roughness, isDoubleSided]);

  return (
    <mesh
      geometry={mesh.geometry}
      material={material}
      position={mesh.position}
      rotation={mesh.rotation}
      scale={mesh.scale}
    />
  );
}
