import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface GlassObjProps {
  mesh: THREE.Mesh;
  logoTexture?: THREE.Texture | null;
  envMap?: THREE.Texture | null;
}

export function GlassObj({
  mesh,
  envMap: envMapProp = null,
  logoTexture,
}: GlassObjProps) {
  const matRef = useRef(
    new THREE.MeshPhysicalMaterial({
      clearcoat: 1,
      clearcoatRoughness: 0,
      envMapIntensity: 1,
      metalness: 0,
      reflectivity: 1,
      roughness: 0,
      toneMapped: false,
      transparent: true,
    }),
  );

  useEffect(() => {
    const mat = matRef.current;
    return () => {
      mat.dispose();
    };
  }, []);

  useEffect(() => {
    if (!logoTexture) return;
    logoTexture.colorSpace = THREE.SRGBColorSpace;
    logoTexture.flipY = false;
    matRef.current.map = logoTexture;
    matRef.current.needsUpdate = true;
  }, [logoTexture]);

  useEffect(() => {
    matRef.current.envMap = envMapProp;
    matRef.current.needsUpdate = true;
  }, [envMapProp]);

  return (
    <mesh
      geometry={mesh.geometry}
      material={matRef.current}
      position={mesh.position}
      rotation={mesh.rotation}
      scale={mesh.scale}
    />
  );
}
