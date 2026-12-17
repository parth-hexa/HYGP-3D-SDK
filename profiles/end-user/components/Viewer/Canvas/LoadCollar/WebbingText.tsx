import { WebbingTextSurface } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import * as THREE from 'three';

import { useMainContext } from '../../../../host';
import { useWebbingTextAssets } from '../../../../hooks/useWebbingTextAssets';
import { TextSize } from '../../../../host';

export interface WebbingTextProps {
  mesh: THREE.Mesh | undefined;
  text: string;
  fontUrl?: string;
  fontFamilyFallback?: string;
  color?: string;
  fontSize?: TextSize;
  side?: boolean;
}

export const WebbingText = observer(
  ({
    mesh,
    text,
    fontUrl,
    fontFamilyFallback = 'Arial',
    color = '#ffffff',
    fontSize = 'LARGE',
    side = false,
  }: WebbingTextProps) => {
    const {
      designManager: { productManager },
    } = useMainContext();
    const { texture, envMap } = useWebbingTextAssets({
      color,
      fontFamilyFallback,
      fontSize,
      fontUrl,
      mesh,
      productId: productManager.productId,
      text,
    });

    if (!mesh || !texture) return null;

    return (
      <WebbingTextSurface
        mesh={mesh}
        texture={texture}
        envMap={envMap}
        side={side}
      />
    );
  },
);

export default WebbingText;
