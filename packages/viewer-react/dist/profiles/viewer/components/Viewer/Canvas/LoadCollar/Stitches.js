import { jsx as _jsx } from "react/jsx-runtime";
import { StitchMeshes } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import { useMainContext } from '../../../../host.js';
import { useMyTexture } from '../../../../hooks/useMyTexture.js';
export const Stitches = observer(({ useBandanaStitchedMaterial = false }) => {
    const { design3DManager } = useMainContext();
    const { meshManager } = design3DManager;
    const normal = useMyTexture(useBandanaStitchedMaterial
        ? 'Stitches_Normal.webp'
        : null, { trackLoading: false });
    const alpha = useMyTexture(useBandanaStitchedMaterial
        ? 'Stitches_alpha.webp'
        : null, { trackLoading: false });
    return (_jsx(StitchMeshes, { meshes: Array.from(meshManager.stitchMeshes.values()), normal: normal, alpha: alpha }));
});
