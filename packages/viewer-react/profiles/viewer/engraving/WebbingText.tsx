import { WebbingTextSurface } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';

import { useMainContext, type ViewerWebbingTextProps } from '../host';
import { useWebbingTextAssets } from './useWebbingTextAssets';

export type WebbingTextProps = ViewerWebbingTextProps;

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
