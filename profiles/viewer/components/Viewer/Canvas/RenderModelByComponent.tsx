import { observer } from 'mobx-react-lite';
import { useMainContext, useViewerPorts } from '../../../host';
import { ProductType } from '../../../catalog';
import LoadBandana from './LoadBandana/LoadBandana';
import { LoadCollar } from './LoadCollar/LoadCollar';
import LoadHarness from './LoadHarness/LoadHarness';
import LoadLeash from './LoadLeash/LoadLeash';
import LoadMartingale from './LoadMartingale/LoadMartingale';

const RenderModelByComponent = observer(() => {
  const { useRouteProduct } = useViewerPorts();
  const routeProductType = useRouteProduct();
  const { designManager } = useMainContext();
  const { productManager } = designManager;
  const modelUrl = designManager.productManager.modelPath;
  const plasticModelUrl = productManager.plasticModelPath;
  const metalModelUrl = productManager.metalModelPath;

  if (
    routeProductType !== null &&
    productManager.productId !== routeProductType
  ) {
    return null;
  }

  if (!modelUrl) {
    return null;
  }

  switch (productManager.productId) {
    case ProductType.DOG_COLLAR:
    case ProductType.CAT_COLLAR:
      return (
        plasticModelUrl && (
          <LoadCollar
            url={modelUrl}
            plasticUrl={plasticModelUrl}
            metalUrl={metalModelUrl}
          />
        )
      );
    case ProductType.LEASH:
      return <LoadLeash url={modelUrl} />;
    case ProductType.BANDANA:
      return <LoadBandana url={modelUrl} />;
    case ProductType.HARNESS:
      return <LoadHarness url={modelUrl} />;
    case ProductType.MARTINGALE:
      return <LoadMartingale url={modelUrl} />;
    default:
      return null;
  }
});

export default RenderModelByComponent;
