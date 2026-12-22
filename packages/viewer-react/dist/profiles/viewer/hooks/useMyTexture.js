import { useEffect, useState } from 'react';
import { CachedAssets } from '../loaders/CachedAssets.js';
import { resolveAssetUrl, useMainContext, useViewerPorts } from '../host.js';
export function useMyTexture(input, options = {}) {
    const { trackLoading = true } = options;
    // Bare file names resolve against ViewerPorts.assetBasePath.
    const { assetBasePath } = useViewerPorts();
    const url = input ? resolveAssetUrl(assetBasePath, input) : input;
    const [texture, setTexture] = useState(() => {
        if (url)
            return CachedAssets.getTexture(url);
        return null;
    });
    const { uiManager } = useMainContext();
    useEffect(() => {
        if (!url) {
            setTexture(null);
            return;
        }
        const cached = CachedAssets.getTexture(url);
        if (cached) {
            setTexture(cached);
            return;
        }
        let isMounted = true;
        const loadingId = `texture:${url}`;
        const status = CachedAssets.getTextureStatus(url);
        const shouldTrackWithUi = trackLoading && !status.isLoaded && !status.isLoading;
        (async () => {
            try {
                if (shouldTrackWithUi) {
                    uiManager.add3DLoadingItem(loadingId);
                }
                const result = await CachedAssets.loadTexture(url);
                if (isMounted && result.asset)
                    setTexture(result.asset);
            }
            catch (err) {
                void err;
            }
            finally {
                if (shouldTrackWithUi) {
                    uiManager.remove3DLoadingItem(loadingId);
                }
            }
        })();
        return () => {
            isMounted = false;
        };
    }, [trackLoading, url, uiManager]);
    return texture;
}
