import { HarnessBase, HarnessBelt, HarnessBottom } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';

import { useMainContext } from '../../../../host';
import { useMyTexture } from '../../../../hooks/useMyTexture';
import DesignWebbing from '../DesignWebbing';

const WebGroup = observer(() => {
  const {
    design3DManager: { meshManager },
  } = useMainContext();
  const base = useMyTexture('base2Normal.webp');
  const belt = useMyTexture('beltNormal.webp');
  const normal = useMyTexture('bottomNormal.webp');
  const color = useMyTexture('bottomBasecolor.webp');
  const metallic = useMyTexture('bottomMetallic.webp');
  return (
    <>
      <DesignWebbing
        texturedName={'base1'}
        side={true}
        normalMapPath={'base1Normal.webp'}
        normalRepeat={[1, 1]}
        useLegacyHarnessTransform={true}
      />
      <DesignWebbing
        texturedName={'base1Part'}
        side={true}
        normalMapPath={'base2Normal.webp'}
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
