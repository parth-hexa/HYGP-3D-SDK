import { observer } from 'mobx-react-lite';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

import { MeshInfo } from '../../../core/MeshInfo';
import { useMainContext } from '../../../host';

export const CubeMesh = observer(() => {
  const { design3DManager } = useMainContext();
  const { meshManager } = design3DManager;
  const meshRef = useRef<THREE.Mesh>(null!);

  useEffect(() => {
    if (meshRef.current) {
      const cubeInfo = new MeshInfo('cube-1', 'Default Cube', meshRef.current);
      meshManager.setMeshInfos([cubeInfo]);
      if (meshRef.current.parent) {
        meshManager.setGroupRef(meshRef.current.parent as THREE.Group);
      }
    }
  }, [meshManager]);

  // Compute position and scale from MobX state
  const currentScale = 1 + meshManager.scale / 100;
  const posX = meshManager.moveX * 2;
  const posY = meshManager.moveY * 2;

  return (
    <group
      position={[posX, posY, 0]}
      scale={[currentScale, currentScale, currentScale]}>
      <mesh ref={meshRef}>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial color="#85A59D" roughness={0.3} metalness={0.2} />
      </mesh>
    </group>
  );
});
