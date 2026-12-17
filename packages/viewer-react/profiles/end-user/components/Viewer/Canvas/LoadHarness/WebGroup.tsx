import { HarnessBase, HarnessBelt, HarnessBottom } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';

import { useMainContext } from '../../../../host';
import { useMyTexture } from '../../../../hooks/useMyTexture';
import DesignWebbing from '../DesignWebbing';

const WebGroup = observer(() => {
  const {
    design3DManager: { meshManager },
  } = useMainContext();
  const base = useMyTexture('/assets/texture/texture/base2Normal.webp');
  const belt = useMyTexture('/assets/texture/texture/beltNormal.webp');
  const normal = useMyTexture('/assets/texture/texture/bottomNormal.webp');
  const color = useMyTexture('/assets/texture/texture/bottomBasecolor.webp');
  const metallic = useMyTexture('/assets/texture/texture/bottomMetallic.webp');
  return (
    <>
      <DesignWebbing
        texturedName={'base1'}
        side={true}
        normalMapPath={'/assets/texture/texture/base1Normal.webp'}
        normalRepeat={[1, 1]}
        useLegacyHarnessTransform={true}
      />
      <DesignWebbing
        texturedName={'base1Part'}
        side={true}
        normalMapPath={'/assets/texture/texture/base2Normal.webp'}
        normalRepeat={[1, 1]}
        useLegacyHarnessTransform={true}
      />
      <HarnessBelt belts={meshManager.beltsMesh} beltNormalMap={belt} />
      <HarnessBottom
        bottom={meshManager.bottomMesh}
        baseColorMap={color}
        normalMap={normal}
        metallicMap={metallic}
      />
      <HarnessBase base={meshManager.base2Mesh} normalMap={base} />
    </>
  );
});

export default WebGroup;
