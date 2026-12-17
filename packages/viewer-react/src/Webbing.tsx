import * as THREE from 'three';
export type TextureMeshInput = THREE.Mesh | THREE.BufferGeometry;
export function Webbing({
  mesh,
  material,
}: {
  mesh: TextureMeshInput | TextureMeshInput[];
  material: THREE.Material;
}) {
  const meshList = Array.isArray(mesh) ? mesh : [mesh];

  return (
    <>
      {meshList.map((entry, i) =>
        entry instanceof THREE.Mesh ? (
          <mesh
            key={`${entry.uuid}-${i}`}
            geometry={entry.geometry}
            material={material}
            position={entry.position}
            rotation={entry.rotation}
            scale={entry.scale}
            castShadow
          />
        ) : (
          <mesh key={i} geometry={entry} material={material} castShadow />
        ),
      )}
    </>
  );
}
