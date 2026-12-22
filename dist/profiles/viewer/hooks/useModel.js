import { useEffect } from 'react';
import { ProductType } from '../catalog.js';
import { useMainContext } from '../host.js';
import { useMyGLTF } from './useMyGLTF.js';
export function useModel(defaultUrl, plasticUrl, metalUrl) {
    const { designManager, design3DManager } = useMainContext();
    const { meshManager } = design3DManager;
    const { productManager } = designManager;
    const webbingTextManager = productManager.webbingText;
    // const isDogOrCatCollar =
    //   productManager.productId === ProductType.DOG_COLLAR ||
    //   productManager.productId === ProductType.CAT_COLLAR;
    const isDogCollar = productManager.productId === ProductType.DOG_COLLAR;
    const isCatCollar = productManager.productId === ProductType.CAT_COLLAR;
    const isOtherProduct = productManager.productId !== ProductType.DOG_COLLAR &&
        productManager.productId !== ProductType.CAT_COLLAR;
    const isPlasticMaterial = productManager.buckleManager.material === 'PLASTIC';
    const isBreakawayCollar = productManager.buckleManager.material === 'BREAKAWAY';
    const usePlasticModel = (isDogCollar || isCatCollar) && isPlasticMaterial && Boolean(plasticUrl);
    const useBreakawayModel = isCatCollar && isBreakawayCollar && Boolean(defaultUrl);
    const modelUrl = isOtherProduct
        ? defaultUrl
        : isDogCollar && isPlasticMaterial && plasticUrl
            ? plasticUrl
            : isDogCollar
                ? defaultUrl
                : isCatCollar && isBreakawayCollar && defaultUrl
                    ? defaultUrl
                    : isCatCollar && isPlasticMaterial && plasticUrl
                        ? plasticUrl
                        : metalUrl
                            ? metalUrl
                            : defaultUrl;
    const variant = usePlasticModel
        ? 'PLASTIC'
        : useBreakawayModel
            ? 'BREAKAWAY'
            : 'DEFAULT';
    // Key the render session by the model being loaded rather than by
    // product+material. A hardware change (e.g. leash material null -> METAL
    // applied from a deep link) must not re-key the session, otherwise the
    // original session never receives a texture phase and its loader hangs
    // forever.
    const renderSessionKey = modelUrl;
    const { scene } = useMyGLTF(modelUrl, renderSessionKey);
    useEffect(() => {
        meshManager.setMeshGroup(modelUrl, scene.clone(true), variant);
    }, [meshManager, modelUrl, scene, variant]);
    return {
        webTextMesh: meshManager.webTextMesh,
        // Null when the product has no webbing text state.
        webbingText: webbingTextManager
            ? {
                color: webbingTextManager.selectedColor,
                fontSize: webbingTextManager.size,
                fontUrl: webbingTextManager.selectedFontDescription?.font_path,
                text: webbingTextManager.displayValue,
            }
            : null,
    };
}
