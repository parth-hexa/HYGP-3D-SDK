import { reaction } from 'mobx';
import { useEffect, useRef } from 'react';
import { CachedAssets } from '../../loaders/CachedAssets.js';
import { ProductType } from '../../catalog.js';
import { resolveAssetUrl, useMainContext, useViewerPorts, } from '../../host.js';
// Bare file names, resolved against ViewerPorts.assetBasePath.
const DEFAULT_HDRS = ['white1.hdr', 'metro_vijzelgracht_1k2.hdr'];
const PRODUCT_DEFAULT_NORMALS = {
    [ProductType.BANDANA]: ['webbingNormal.webp'],
    [ProductType.CAT_COLLAR]: ['webbingNormal.webp'],
    [ProductType.DOG_COLLAR]: ['webbingNormal.webp'],
    [ProductType.HARNESS]: [
        'base1Normal.webp',
        'base2Normal.webp',
        'beltNormal.webp',
        'bottomNormal.webp',
    ],
    [ProductType.LEASH]: ['webbingNormal.webp'],
    [ProductType.MARTINGALE]: ['webbingNormal.webp'],
};
const initializeDefaults = async (defaults) => {
    const tasks = [];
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
const hasUncachedBlockingDefaults = (defaults) => {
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
    const { assetBasePath, launchBootLog } = useViewerPorts();
    const defaultsRunIdRef = useRef(0);
    useEffect(() => {
        const disposer = reaction(() => ({
            isDataLoading: uiManager.isDataLoading,
            key: productManager.productId,
            modelPath: productManager.modelPath,
            modelsKey: productManager.allModels.join('|'),
            selectedFont: productManager.webbingText.selectedFontDescription?.font_path ?? null,
            selectedTexture: productManager.textureManager.selectedPattern?.pngImage ?? null,
        }), ({ key, modelPath: rawModelPath, selectedTexture, selectedFont, isDataLoading }) => {
            const resolve = (file) => resolveAssetUrl(assetBasePath, file);
            const modelPath = rawModelPath ? resolve(rawModelPath) : null;
            const defaultNormals = (PRODUCT_DEFAULT_NORMALS[key] ?? []).map(resolve);
            const hdrs = DEFAULT_HDRS.map(resolve);
            const runId = ++defaultsRunIdRef.current;
            const loadingItemId = `defaults:${key}:${runId}`;
            const defaults = {
                font: selectedFont,
                hdrs,
                modelUrl: modelPath,
                textures: [
                    ...defaultNormals,
                    ...(selectedTexture ? [selectedTexture] : []),
                ],
            };
            const blockingDefaults = {
                // Font swaps should preload in the background without re-entering
                // the global 3D boot/loading flow.
                font: null,
                hdrs,
                modelUrl: modelPath,
                textures: defaultNormals,
            };
            if (isDataLoading || !modelPath || !productManager.hasInitialized)
                return;
            const shouldTrackLoading = hasUncachedBlockingDefaults(blockingDefaults);
            if (shouldTrackLoading) {
                uiManager.setDefaultLoaded(false);
            }
            if (shouldTrackLoading) {
                uiManager.add3DLoadingItem(loadingItemId);
            }
            const loadStartedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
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
                    ms: Math.round((typeof performance !== 'undefined'
                        ? performance.now()
                        : Date.now()) - loadStartedAt),
                    product: key,
                });
            });
        }, {
            fireImmediately: true,
        });
        return () => disposer();
    }, [assetBasePath, launchBootLog, productManager, uiManager]);
};
