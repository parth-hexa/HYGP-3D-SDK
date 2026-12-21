import { useEffect } from 'react';
import * as THREE from 'three';

interface UseMaterialConfigOptions {
  material: THREE.MeshPhysicalMaterial;
  normalMap?: THREE.Texture | null;
  side: THREE.Side;
  map?: THREE.Texture | null;
  envMap?: THREE.Texture | null;
  envMapIntensity?: number;
}

const DEFAULT_ENV_MAP_INTENSITY = 6.5;

export function useMaterialConfig({
  material,
  normalMap,
  side,
  map,
  envMap,
  envMapIntensity = DEFAULT_ENV_MAP_INTENSITY,
}: UseMaterialConfigOptions): void {
  useEffect(() => {
    // Only a compatible colour-map swap is uniform-only. Rebuild for changes
    // to normal/environment maps, presence, UV channel or shader variants.
    const previous = material.map;
    const sameProgram = previous && map &&
      previous.channel === map.channel && previous.mapping === map.mapping &&
      previous.colorSpace === map.colorSpace && previous.constructor === map.constructor &&
      material.side === side && material.normalMap === (normalMap ?? null) &&
      material.envMap === (envMap ?? null);
    material.normalMap = normalMap ?? null;
    material.side = side;
    material.map = map ?? null;
    material.envMap = envMap ?? null;
    material.envMapIntensity = envMapIntensity;
    if (!sameProgram) material.needsUpdate = true;
  }, [material, normalMap, side, map, envMap, envMapIntensity]);
}
