import { jsx as _jsx } from "react/jsx-runtime";
import { observer } from 'mobx-react-lite';
import { useMainContext, useViewerPorts } from '../../../host.js';
import { ProductType } from '../../../catalog.js';
import LoadBandana from './LoadBandana/LoadBandana.js';
import { LoadCollar } from './LoadCollar/LoadCollar.js';
import LoadHarness from './LoadHarness/LoadHarness.js';
import LoadLeash from './LoadLeash/LoadLeash.js';
import LoadMartingale from './LoadMartingale/LoadMartingale.js';
const RenderModelByComponent = observer(() => {
    const { useRouteProduct } = useViewerPorts();
    const routeProductType = useRouteProduct();
    const { designManager } = useMainContext();
    const { productManager } = designManager;
    const modelUrl = designManager.productManager.modelPath;
    const plasticModelUrl = productManager.plasticModelPath;
    const metalModelUrl = productManager.metalModelPath;
    if (routeProductType !== null &&
        productManager.productId !== routeProductType) {
        return null;
    }
    if (!modelUrl) {
        return null;
    }
    switch (productManager.productId) {
        case ProductType.DOG_COLLAR:
        case ProductType.CAT_COLLAR:
            return (plasticModelUrl && (_jsx(LoadCollar, { url: modelUrl, plasticUrl: plasticModelUrl, metalUrl: metalModelUrl })));
        case ProductType.LEASH:
            return _jsx(LoadLeash, { url: modelUrl });
        case ProductType.BANDANA:
            return _jsx(LoadBandana, { url: modelUrl });
        case ProductType.HARNESS:
            return _jsx(LoadHarness, { url: modelUrl });
        case ProductType.MARTINGALE:
            return _jsx(LoadMartingale, { url: modelUrl });
        default:
            return null;
    }
});
export default RenderModelByComponent;
