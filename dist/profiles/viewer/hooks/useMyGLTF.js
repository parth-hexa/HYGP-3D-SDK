import { CachedAssets } from '../loaders/CachedAssets.js';
import { resolveAssetUrl, useMainContext, useViewerEventSink, useViewerPorts, } from '../host.js';
const _trackedModelLoads = new Map();
// Each tracker holds a model wait once per promise, so repeated renders while a
// component is suspended do not add counts.
const heldWaits = new WeakMap();
/** Holds a glb load pending on this tracker until the promise settles. */
function holdModelWait(tracker, promise) {
    let seen = heldWaits.get(tracker);
    if (!seen) {
        seen = new WeakSet();
        heldWaits.set(tracker, seen);
    }
    if (seen.has(promise))
        return;
    seen.add(promise);
    const end = tracker.begin('glb');
    promise.then(end, () => {
        end();
        // A failed model leaves no mesh to end the materials load.
        tracker.abort();
    });
}
export function useMyGLTF(input, renderSessionKey) {
    const { uiManager } = useMainContext();
    const { assetBasePath } = useViewerPorts();
    const { loads } = useViewerEventSink();
    const url = resolveAssetUrl(assetBasePath, input);
    uiManager.beginRenderSession(renderSessionKey);
    // Mark model phase as started
    uiManager.markRenderSessionPhaseStarted(renderSessionKey, 'model');
    const cached = CachedAssets.getModel(url);
    if (cached) {
        uiManager.completeRenderSessionPhase(renderSessionKey, 'model');
        return cached;
    }
    const tracked = _trackedModelLoads.get(url);
    if (tracked) {
        void tracked.finally(() => {
            uiManager.completeRenderSessionPhase(renderSessionKey, 'model');
        });
        holdModelWait(loads, tracked);
        // Suspense expects the in-flight promise to be thrown here.
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw tracked;
    }
    const status = CachedAssets.getModelStatus(url);
    // Track UI loading for any not-yet-loaded model, including in-flight loads
    // started by another caller.
    const shouldTrackWithUi = !status.isLoaded;
    if (shouldTrackWithUi) {
        uiManager.add3DLoadingItem(url);
    }
    let didLoadModel = false;
    const promise = CachedAssets.loadModel(url)
        .then((result) => {
        if (result.asset) {
            didLoadModel = true;
            return result.asset;
        }
        throw result.error instanceof Error
            ? result.error
            : new Error(`Failed to load model: ${url}`);
    })
        .finally(() => {
        _trackedModelLoads.delete(url);
        uiManager.completeRenderSessionPhase(renderSessionKey, 'model');
        if (!didLoadModel) {
            // If model failed to load, mark texture as started and complete
            // so the render session can finish
            uiManager.markRenderSessionPhaseStarted(renderSessionKey, 'texture');
            uiManager.completeRenderSessionPhase(renderSessionKey, 'texture');
        }
        if (shouldTrackWithUi) {
            uiManager.remove3DLoadingItem(url);
        }
    });
    _trackedModelLoads.set(url, promise);
    holdModelWait(loads, promise);
    // Suspense expects the loader promise to be thrown here.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw promise;
}
useMyGLTF.preload = (url) => {
    void CachedAssets.loadModel(url).then(() => { });
};
