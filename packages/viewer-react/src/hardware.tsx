import type { Mesh, Texture } from 'three';
import { GlassObj } from './GlassObj.js';
import { PlasticObj } from './PlasticObj.js';
import { MetalObj } from './MetalObj.js';
import { BreakAwayObj } from './BreakAwayObj.js';
import type { MeshName } from './profiles.js';

export function hardwareFinish(name: MeshName, material: string) {
  switch (name) {
    case 'Cat_Buckle':
      return material === 'BREAKAWAY' ? 'breakaway' : null;
    case 'Buckle':
      return material === 'BREAKAWAY'
        ? null
        : material === 'METAL'
          ? 'metal'
          : 'plastic';
    case 'Tri_Glide':
      return material === 'PLASTIC' ? 'plastic' : 'metal';
    case 'glass':
    case 'Glass':
      return 'glass';
    case 'buckle1':
    case 'buckle2':
    case 'triGlide1':
    case 'triGlide2':
      return 'plastic';
    case 'Hook':
    case 'aLink':
    case 'dLink':
    case 'D_Ring':
    case 'Tri_Glide1':
    case 'Tri_Glide2':
      return 'metal';
    default:
      return null;
  }
}

export type Parts = Partial<Record<MeshName, Mesh | null | undefined>>;
export function Hardware({
  parts,
  material,
  metalColor,
  plasticColor,
  envMap,
  logoTexture,
}: {
  parts: Parts;
  material: string;
  metalColor?: string;
  plasticColor?: string;
  envMap?: Texture | null;
  logoTexture?: Texture | null;
}) {
  return (
    <>
      {(Object.keys(parts) as MeshName[]).map((name) => {
        const mesh = parts[name];
        if (!mesh) return null;
        switch (hardwareFinish(name, material)) {
          case 'metal':
            return (
              <MetalObj
                key={mesh.uuid}
                mesh={mesh}
                metalColor={
                  name === 'aLink' || name === 'dLink' ? '#fff' : metalColor
                }
                isDoubleSided={name === 'Hook'}
              />
            );
          case 'plastic':
            return (
              <PlasticObj
                key={mesh.uuid}
                mesh={mesh}
                color={plasticColor}
                envMap={envMap}
              />
            );
          case 'glass':
            return (
              <GlassObj
                key={mesh.uuid}
                mesh={mesh}
                envMap={envMap}
                logoTexture={logoTexture}
              />
            );
          case 'breakaway':
            return (
              <BreakAwayObj key={mesh.uuid} mesh={mesh} breakawayColor="#000" />
            );
          default:
            return null;
        }
      })}
    </>
  );
}
