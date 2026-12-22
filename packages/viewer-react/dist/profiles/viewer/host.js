// Explicit host contract for the viewer profile. The SDK owns these types and
// the apps satisfy them structurally. Nothing here is a module augmentation or
// a module-level binding: values reach the viewer through ViewerHostProvider.
import { createElement, createContext, useContext, useMemo } from 'react';
import { Design3DManager } from './state/design3d/Design3DManager.js';
import { createLoadTracker } from './state/loadTracker.js';
/** Asset folder used when the host does not set ViewerPorts.assetBasePath. */
export const DEFAULT_ASSET_BASE_PATH = '/hygp-viewer';
/**
 * Resolves a loader URL. Absolute paths, schemes (http:, blob:, data:) pass
 * through unchanged; bare file names are joined onto the asset base.
 */
export function resolveAssetUrl(base, url) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(url))
        return url;
    return `${base.replace(/\/+$/, '')}/${url}`;
}
const NoLoader = () => null;
const noRouteProduct = () => null;
export function resolveViewerPorts(ports) {
    return {
        senseInteract: ports?.senseInteract ?? (() => undefined),
        detectDeviceTier: ports?.detectDeviceTier ?? (() => 'high'),
        launchBootLog: ports?.launchBootLog ?? (() => undefined),
        CanvasLoader: ports?.CanvasLoader ?? NoLoader,
        useRouteProduct: ports?.useRouteProduct ?? noRouteProduct,
        assetBasePath: ports?.assetBasePath ?? DEFAULT_ASSET_BASE_PATH,
    };
}
export function createNoopUiHost() {
    return {
        isLeashSceneActive: false,
        isCanvasVisible: true,
        isDefaultLoaded: true,
        setCanvasLoader: () => undefined,
        beginRenderSession: () => undefined,
        markRenderSessionPhaseStarted: () => undefined,
        completeRenderSessionPhase: () => undefined,
        add3DLoadingItem: () => undefined,
        remove3DLoadingItem: () => undefined,
        beginProduct3DLoad: (productKey) => ({
            loaderId: '',
            shouldShowLoader: false,
            productKey: productKey ?? null,
        }),
        finishProduct3DLoad: () => undefined,
    };
}
export function createViewerHost(parts) {
    let design3D = null;
    // The getter lets managers read host.design3DManager once it is created below.
    const host = {
        designManager: parts.designManager,
        uiManager: parts.uiManager ?? createNoopUiHost(),
        get design3DManager() {
            if (!design3D)
                throw Error('Design3DManager is not ready');
            return design3D;
        },
        engraving: parts.engraving,
        loading: parts.loading,
        events: parts.events,
    };
    design3D = new Design3DManager(host);
    return host;
}
const ViewerHostContext = createContext(null);
const ViewerPortsContext = createContext(resolveViewerPorts());
export function ViewerHostProvider({ host, ports, children, }) {
    const resolved = useMemo(() => resolveViewerPorts(ports), [ports]);
    // Plain field, not observable: the managers read it when they need a callback.
    host.design3DManager.ports = resolved;
    return createElement(ViewerHostContext.Provider, { value: host }, createElement(ViewerPortsContext.Provider, { value: resolved }, children));
}
// Name kept from the End User app so existing call sites stay unchanged.
// Preload hooks pass their narrower host type as H.
export function useMainContext() {
    const host = useContext(ViewerHostContext);
    if (!host) {
        throw new Error('Viewer host is not initialized. Wrap the viewer with ViewerHostProvider.');
    }
    return host;
}
const ViewerEventSinkContext = createContext(null);
export const ViewerEventSinkProvider = ViewerEventSinkContext.Provider;
const hostSinks = new WeakMap();
// Outside a Viewer the sink reports to the host callbacks. One per host, so
// loads begun by different hooks on the same host share one tracker.
function hostSink(host) {
    let sink = hostSinks.get(host);
    if (!sink) {
        sink = {
            loads: createLoadTracker((key, done) => host.loading?.(key, done)),
            patternBound: (map) => host.events?.onPatternBound?.(map),
        };
        hostSinks.set(host, sink);
    }
    return sink;
}
/** Sink for the current subtree. Falls back to the host callbacks outside a Viewer. */
export function useViewerEventSink() {
    const host = useMainContext();
    const sink = useContext(ViewerEventSinkContext);
    return sink ?? hostSink(host);
}
export function useViewerPorts() {
    return useContext(ViewerPortsContext);
}
