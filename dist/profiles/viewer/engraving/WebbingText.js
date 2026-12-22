import { jsx as _jsx } from "react/jsx-runtime";
import { WebbingTextSurface } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import { useMainContext } from '../host.js';
import { useWebbingTextAssets } from './useWebbingTextAssets.js';
export const WebbingText = observer(({ mesh, text, fontUrl, fontFamilyFallback = 'Arial', color = '#ffffff', fontSize = 'LARGE', side = false, }) => {
    const { designManager: { productManager }, } = useMainContext();
    const { texture, envMap } = useWebbingTextAssets({
        color,
        fontFamilyFallback,
        fontSize,
        fontUrl,
        mesh,
        productId: productManager.productId,
        text,
    });
    if (!mesh || !texture)
        return null;
    return (_jsx(WebbingTextSurface, { mesh: mesh, texture: texture, envMap: envMap, side: side }));
});
export default WebbingText;
