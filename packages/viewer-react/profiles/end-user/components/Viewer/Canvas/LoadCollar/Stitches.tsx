import { StitchMeshes } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';

import { useMainContext } from '../../../../host';
import { useMyTexture } from '../../../../hooks/useMyTexture';

interface StitchesProps {
  useBandanaStitchedMaterial?: boolean;
}

export const Stitches = observer(
  ({ useBandanaStitchedMaterial = false }: StitchesProps) => {
    const { design3DManager } = useMainContext();
    const { meshManager } = design3DManager;

    const normal = useMyTexture(
      useBandanaStitchedMaterial
        ? '/assets/texture/texture/Stitches_Normal.webp'
        : null,
      { trackLoading: false },
    );
    const alpha = useMyTexture(
      useBandanaStitchedMaterial
        ? '/assets/texture/texture/Stitches_alpha.webp'
        : null,
      { trackLoading: false },
    );

    return (
      <StitchMeshes
        meshes={Array.from(meshManager.stitchMeshes.values())}
        normal={normal}
        alpha={alpha}
      />
    );
  },
);
