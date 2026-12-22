import { useEffect, useState } from 'react';
import { CachedAssets } from '../loaders/CachedAssets.js';
import { resolveAssetUrl, useMainContext, useViewerEventSink, useViewerPorts, } from '../host.js';
export function useMyHdr(input, options = {}) {
    const { trackLoading = true, reportAs = 'hdr' } = options;
    // Bare file names resolve against ViewerPorts.assetBasePath.
    const { assetBasePath } = useViewerPorts();
    const url = input ? resolveAssetUrl(assetBasePath, input) : input;
    const [hdrTexture, setHdrTexture] = useState(() => {
        if (url)
            return CachedAssets.getHdr(url);
        return null;
    });
    const { uiManager } = useMainContext();
    const { loads } = useViewerEventSink();
    useEffect(() => {
        if (!url) {
            setHdrTexture(null);
            return;
        }
        const cached = CachedAssets.getHdr(url);
        if (cached) {
            setHdrTexture(cached);
            return;
        }
        let isMounted = true;
        const loadingId = `hdr:${url}`;
        const status = CachedAssets.getHdrStatus(url);
        const shouldTrackWithUi = trackLoading && !status.isLoaded && !status.isLoading;
        // Every consumer that waits holds the kind. end() is idempotent, so the
        // success, failure and unmount paths can all call it.
        const end = loads.begin(reportAs);
        (async () => {
            try {
                if (shouldTrackWithUi) {
                    uiManager.add3DLoadingItem(loadingId);
                }
                const result = await CachedAssets.loadHdr(url);
                if (isMounted && result.asset)
                    setHdrTexture(result.asset);
            }
            catch (err) {
                void err;
            }
            finally {
                end();
                if (shouldTrackWithUi) {
                    uiManager.remove3DLoadingItem(loadingId);
                }
            }
        })();
        return () => {
            isMounted = false;
            end();
        };
    }, [loads, reportAs, trackLoading, url, uiManager]);
    return hdrTexture;
}
