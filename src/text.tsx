import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
export function WebbingTextSurface({
  mesh,
  texture,
  envMap,
  side,
}: {
  mesh: THREE.Mesh;
  texture: THREE.Texture;
  envMap: THREE.Texture | null;
  side: boolean;
}) {
  const map = useMemo(() => {
    const clone = texture.clone();
    clone.colorSpace = THREE.SRGBColorSpace;
    clone.flipY = false;
    clone.needsUpdate = true;
    return clone;
  }, [texture]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group>
      <mesh
        geometry={mesh.geometry}
        position={mesh.position}
        rotation={mesh.rotation}
        scale={mesh.scale}
      >
        <meshPhysicalMaterial
          map={map}
          transparent
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          roughness={0.8}
          metalness={1}
          envMap={envMap}
          envMapIntensity={envMap ? 6.5 : 1}
          side={side ? THREE.DoubleSide : THREE.FrontSide}
        />
      </mesh>
    </group>
  );
}
