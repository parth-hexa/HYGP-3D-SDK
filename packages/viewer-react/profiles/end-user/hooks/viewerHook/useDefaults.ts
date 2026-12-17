import { reaction } from 'mobx';
import { useEffect, useRef } from 'react';

import { CachedAssets } from '../../loaders/CachedAssets';
import { launchBootLog } from '../../host';
import { ProductType } from '../../catalog';
import { useMainContext } from '../../host';

interface Defaults {
  modelUrl: string | null;
  hdrs: string[];
  font: string | null;
  textures: string[];
}

const DEFAULT_HDRS = [
  '/assets/texture/texture/white1.hdr',
  '/assets/texture/texture/metro_vijzelgracht_1k2.hdr',
];

const PRODUCT_DEFAULT_NORMALS: Record<ProductType, string[]> = {
  [ProductType.BANDANA]: ['/assets/texture/texture/webbingNormal.webp'],
  [ProductType.CAT_COLLAR]: ['/assets/texture/texture/webbingNormal.webp'],
  [ProductType.DOG_COLLAR]: ['/assets/texture/texture/webbingNormal.webp'],
  [ProductType.HARNESS]: [
    '/assets/texture/texture/base1Normal.webp',
    '/assets/texture/texture/base2Normal.webp',
    '/assets/texture/texture/beltNormal.webp',
    '/assets/texture/texture/bottomNormal.webp',
  ],
  [ProductType.LEASH]: ['/assets/texture/texture/webbingNormal.webp'],
  [ProductType.MARTINGALE]: ['/assets/texture/texture/webbingNormal.webp'],
};

const initializeDefaults = async (defaults: Defaults) => {
  const tasks: Promise<unknown>[] = [];

  if (defaults.modelUrl) {
    tasks.push(CachedAssets.loadModel(defaults.modelUrl));
  }

  defaults.textures.forEach((textureUrl) => {
    tasks.push(CachedAssets.loadTexture(textureUrl));
  });

  if (defaults.font) {
    tasks.push(CachedAssets.loadFont(defaults.font));
  }

  defaults.hdrs.forEach((hdrUrl) => {
    tasks.push(CachedAssets.loadHdr(hdrUrl));
  });

  await Promise.allSettled(tasks);
};

const hasUncachedBlockingDefaults = (defaults: Defaults) => {
  const modelPending = defaults.modelUrl
    ? (() => {
        const status = CachedAssets.getModelStatus(defaults.modelUrl);
        return !status.isLoaded;
      })()
    : false;

  const fontPending = defaults.font
    ? (() => {
        const status = CachedAssets.getFontStatus(defaults.font);
        return !status.isLoaded;
      })()
    : false;

  const hdrPending = defaults.hdrs.some((hdrUrl) => {
    const status = CachedAssets.getHdrStatus(hdrUrl);
    return !status.isLoaded;
  });

  const texturePending = defaults.textures.some((textureUrl) => {
    const status = CachedAssets.getTextureStatus(textureUrl);
    return !status.isLoaded;
  });

  return modelPending || fontPending || hdrPending || texturePending;
};

export const useDefaults = () => {
  const { designManager, uiManager } = useMainContext();
  const { productManager } = designManager;
  const defaultsRunIdRef = useRef(0);

  useEffect(() => {
    const disposer = reaction(
      () => ({
        isDataLoading: uiManager.isDataLoading,
        key: productManager.productId,
        modelPath: productManager.modelPath,
        modelsKey: productManager.allModels.join('|'),
        selectedFont:
          productManager.webbingText.selectedFontDescription?.font_path ?? null,
        selectedTexture:
          productManager.textureManager.selectedPattern?.pngImage ?? null,
      }),
      ({ key, modelPath, selectedTexture, selectedFont, isDataLoading }) => {
        const defaultNormals = PRODUCT_DEFAULT_NORMALS[key] ?? [];
        const runId = ++defaultsRunIdRef.current;
        const loadingItemId = `defaults:${key}:${runId}`;

        const defaults: Defaults = {
          font: selectedFont,
          hdrs: DEFAULT_HDRS,
          modelUrl: modelPath,
          textures: [
            ...defaultNormals,
            ...(selectedTexture ? [selectedTexture] : []),
          ],
        };

        const blockingDefaults: Defaults = {
          // Font swaps should preload in the background without re-entering
          // the global 3D boot/loading flow.
          font: null,
          hdrs: DEFAULT_HDRS,
          modelUrl: modelPath,
          textures: defaultNormals,
        };

        if (isDataLoading || !modelPath || !productManager.hasInitialized)
          return;

        const shouldTrackLoading =
          hasUncachedBlockingDefaults(blockingDefaults);
        if (shouldTrackLoading) {
          uiManager.setDefaultLoaded(false);
        }

        if (shouldTrackLoading) {
          uiManager.add3DLoadingItem(loadingItemId);
        }

        const loadStartedAt =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const modelWasCached = modelPath
          ? CachedAssets.getModelStatus(modelPath).isLoaded
          : true;
        launchBootLog('13_defaults_load', {
          event: 'start',
          modelUrl: modelPath,
          modelWasCached,
          product: key,
          tracked: shouldTrackLoading,
        });

        initializeDefaults(defaults).then(() => {
          if (shouldTrackLoading) {
            uiManager.remove3DLoadingItem(loadingItemId);
          }
          if (runId === defaultsRunIdRef.current) {
            uiManager.setDefaultLoaded(true);
          }
          launchBootLog('13_defaults_load', {
            event: 'done',
            modelUrl: modelPath,
            modelWasCached,
            ms: Math.round(
              (typeof performance !== 'undefined'
                ? performance.now()
                : Date.now()) - loadStartedAt,
            ),
            product: key,
          });
        });
      },
      {
        fireImmediately: true,
      },
    );

    return () => disposer();
  }, [productManager, uiManager]);
};
