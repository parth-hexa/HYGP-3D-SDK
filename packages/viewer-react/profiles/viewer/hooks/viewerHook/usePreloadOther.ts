import { reaction } from 'mobx';
import { useEffect, useRef } from 'react';

import { CachedAssets } from '../../loaders/CachedAssets';
import {
  resolveAssetUrl,
  useMainContext,
  useViewerPorts,
  type PreloadHost,
} from '../../host';

// Bare file names, resolved against ViewerPorts.assetBasePath.
const OTHER_TEXTURES = ['plasticLogo.png'];
const OTHER_HDRS = ['photo_studio_01_1k.hdr'];

export async function loadAllModels(modelUrls: string[], active: () => boolean) {
  const queue = [...new Set(modelUrls)];
  async function worker() {
    while (active() && queue.length) {
      const url = queue.shift()!;
      if (!CachedAssets.getModel(url)) await CachedAssets.loadModel(url);
    }
  }
  await Promise.allSettled([worker(), worker()]);
}

const loadOtherHdrs = async (hdrUrls: string[]) => {
  await Promise.allSettled(
    hdrUrls.map((hdrUrl) => CachedAssets.loadHdr(hdrUrl)),
  );
};

const loadOtherTextures = async (textureUrls: string[]) => {
  await Promise.allSettled(
    textureUrls.map((textureUrl) => CachedAssets.loadTexture(textureUrl)),
  );
};

export const usePreloadOther = () => {
  const { designManager, uiManager } = useMainContext<PreloadHost>();
  const { productManager } = designManager;
  const { assetBasePath } = useViewerPorts();
  const preloadedSignature = useRef<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const disposer = reaction(
      () => ({
        is3DLoading: uiManager.is3DLoading,
        isDataLoading: uiManager.isDataLoading,
        isDefaultLoaded: uiManager.isDefaultLoaded,
        key: productManager.productId,
        modelsKey: productManager.allModels.join('|'),
      }),
      ({ key, modelsKey, isDefaultLoaded, is3DLoading, isDataLoading }) => {
        if (is3DLoading || isDataLoading || !isDefaultLoaded) {
          preloadedSignature.current = null;
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
          return;
        }

        const resolve = (file: string) => resolveAssetUrl(assetBasePath, file);
        const signature = `${key}:${modelsKey}`;
        if (preloadedSignature.current === signature) {
          return;
        }

        preloadedSignature.current = signature;
        const loadOtherAssets = async () => {
          await Promise.all([
            loadAllModels(productManager.allModels.map(resolve), () =>
              mounted && preloadedSignature.current === signature && !uiManager.is3DLoading),
            loadOtherTextures(OTHER_TEXTURES.map(resolve)),
            loadOtherHdrs(OTHER_HDRS.map(resolve)),
          ]);
        };
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = window.setTimeout(() => {
          loadOtherAssets();
        }, 1000);
      },
      {
        fireImmediately: true,
      },
    );

    return () => {
      mounted = false;
      preloadedSignature.current = null;
      disposer();

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [assetBasePath, productManager, uiManager]);

  useEffect(() => {
    const disposer = reaction(
      () => ({
        is3DLoading: uiManager.is3DLoading,
        isDefaultLoaded: uiManager.isDefaultLoaded,
        leashModelUrl: productManager.matchingLeashModelUrl,
      }),
      ({ is3DLoading, isDefaultLoaded, leashModelUrl }) => {
        if (!isDefaultLoaded || is3DLoading || !leashModelUrl) {
          return;
        }
        if (CachedAssets.getModel(leashModelUrl)) {
          return;
        }
        void CachedAssets.loadModel(leashModelUrl);
      },
      {
        fireImmediately: true,
      },
    );

    return () => {
      disposer();
    };
  }, [productManager, uiManager]);
};
