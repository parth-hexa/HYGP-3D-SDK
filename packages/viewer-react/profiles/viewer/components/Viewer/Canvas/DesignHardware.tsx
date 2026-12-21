import { EngravedBuckle, Hardware, type Parts } from '@hygp/viewer-react';
import { Decal } from '@react-three/drei';
import { observer } from 'mobx-react-lite';

import { useMainContext } from '../../../host';
import { useMyHdr } from '../../../hooks/useMyHdr';
import { useMyTexture } from '../../../hooks/useMyTexture';

// The harness is made in one hardware finish: silver metal links and black
// plastic buckles. The host's colour picks do not apply to it.
const HARNESS_PLASTIC_COLOR = '#000000';

export const DesignHardware = observer(
  ({ family }: { family: 'collar' | 'martingale' | 'harness' | 'leash' }) => {
    const {
      design3DManager: { meshManager: m },
      designManager: {
        productManager: { buckleManager: b },
      },
    } = useMainContext();
    let parts: Parts;
    switch (family) {
      case 'collar':
        parts = {
          Buckle: m.buckleMesh,
          Cat_Buckle: m.catBuckleMesh,
          D_Ring: m.dRingMesh,
          Glass: m.glassMesh,
          Tri_Glide: m.triGlideMesh,
        };
        break;
      case 'martingale':
        parts = {
          D_Ring: m.dRingMesh,
          Tri_Glide: m.triGlideMesh,
          Tri_Glide1: m.triGlide1UpperMesh,
          Tri_Glide2: m.triGlide2UpperMesh,
        };
        break;
      case 'leash':
        parts = { Hook: m.hookMesh };
        break;
      case 'harness':
        parts = b.currentSelectedColorDescription?.hex
          ? {
              aLink: m.aLinkMesh,
              buckle1: m.buckle1Mesh,
              buckle2: m.buckle2Mesh,
              dLink: m.dLinkMesh,
              glass: m.glassSmallMesh,
              triGlide1: m.triGlide1Mesh,
              triGlide2: m.triGlide2Mesh,
            }
          : {};
        break;
    }
    const glass = parts.Glass ?? parts.glass;
    const material = family === 'collar' ? b.material : 'METAL';
    const envMap = useMyHdr(
      glass ||
        parts.buckle1 ||
        parts.buckle2 ||
        parts.triGlide1 ||
        parts.triGlide2 ||
        material === 'PLASTIC'
        ? 'photo_studio_01_1k.hdr'
        : null,
      { reportAs: 'materialHdr' },
    );
    const logo = useMyTexture(
      glass ? 'plasticLogo.png' : null,
    );
    return (
      <Hardware
        parts={parts}
        material={material ?? 'PLASTIC'}
        metalColor={b.currentMetalColor?.hex}
        plasticColor={
        family === 'harness'
          ? HARNESS_PLASTIC_COLOR
          : b.plasticColorDescription?.hex
      }
        envMap={envMap}
        logoTexture={logo}
      />
    );
  },
);

export const DesignEngraving = observer(() => {
  const {
    designManager,
    design3DManager: { engraving3Dmanager: engraving, meshManager },
  } = useMainContext();
  const texture = useMyTexture(engraving?.imageUrl ?? null, {
    trackLoading: false,
  });
  const normal = useMyTexture(engraving?.normalUrl ?? null, {
    trackLoading: false,
  });
  if (
    !engraving ||
    !designManager.productManager.buckleManager.isMetal ||
    !meshManager.buckleMesh ||
    !meshManager.planeMesh
  )
    return null;
  return (
    <EngravedBuckle
      buckleMesh={meshManager.buckleMesh}
      planeMesh={meshManager.planeMesh}
      texture={texture}
      normalTexture={normal}
      Decal={Decal}
    />
  );
});
