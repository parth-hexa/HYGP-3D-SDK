import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { ViewerEventSinkProvider, useMainContext, } from './host.js';
import { FlatPatternCanvas, useConfiguratorCanvas, } from './scene.js';
import { retainRasters } from './loaders/RasterSession.js';
import { createLoadTracker, LOAD_KINDS } from './state/loadTracker.js';
// The flat canvas loads no materials, so it reports only these kinds.
const FLAT_LOAD_KINDS = ['glb', 'hdr', 'materialHdr'];
// The 3D model canvas. It owns the viewer options, the engraving feature and the
// camera hooks, so the flat canvas never touches them.
const ConfiguratorViewer = observer(function ConfiguratorViewer({ introRotation, endUserHarnessPreview, handHint, sizeGuide, leashPreview, leashHandlers, engraving, webbingText, fallback, onHandHintStyle, onCanvasReady, }) {
    const host = useMainContext();
    const { design3DManager } = host;
    // The engraving feature is read by managers at call time.
    useLayoutEffect(() => {
        if (engraving)
            host.engraving = engraving;
    }, [engraving, host]);
    useLayoutEffect(() => {
        design3DManager.setViewerOptions({
            introRotation,
            endUserHarnessPreview,
            handHint,
            sizeGuide,
            leashPreview,
            webbingText,
        });
    }, [
        design3DManager,
        endUserHarnessPreview,
        handHint,
        introRotation,
        leashPreview,
        sizeGuide,
        webbingText,
    ]);
    const { scene, handStyle, captureCanvasSnapshot } = useConfiguratorCanvas({
        leash: leashHandlers,
        fallback,
    });
    // Serialised so an inline style object does not re-fire the callback every render.
    const handStyleKey = JSON.stringify(handStyle);
    useEffect(() => {
        if (!handHint || !onHandHintStyle)
            return;
        onHandHintStyle(JSON.parse(handStyleKey));
    }, [handHint, handStyleKey, onHandHintStyle]);
    useEffect(() => {
        onCanvasReady?.({ captureSnapshot: captureCanvasSnapshot });
    }, [captureCanvasSnapshot, onCanvasReady]);
    return scene;
});
export const Viewer = observer(function Viewer({ performance, introRotation = false, endUserHarnessPreview = false, handHint = false, sizeGuide = false, leashPreview = false, leashHandlers, engraving, webbingText = false, flatPattern = null, fallback, onHandHintStyle, onCanvasReady, onLoading, onPatternBound, }) {
    const host = useMainContext();
    useEffect(() => retainRasters(host), [host]);
    // Latest props for the event sink. Written after commit, never during render.
    const propsRef = useRef({ onLoading, onPatternBound });
    useLayoutEffect(() => {
        propsRef.current = { onLoading, onPatternBound };
    });
    // One tracker per Viewer and mode. The 3D canvas reports to the host callbacks
    // (createViewerHost) and then the Viewer props. The flat canvas reports to the
    // onLoading prop only.
    const flat = flatPattern !== null;
    const loads = useMemo(() => createLoadTracker((key, done) => {
        if (!flat)
            host.loading?.(key, done);
        propsRef.current.onLoading?.(key, done);
    }, flat ? FLAT_LOAD_KINDS : LOAD_KINDS), [host, flat]);
    const sink = useMemo(() => ({
        performance,
        loads,
        patternBound(map) {
            host.events?.onPatternBound?.(map);
            propsRef.current.onPatternBound?.(map);
        },
    }), [host, loads, performance]);
    return (_jsx(ViewerEventSinkProvider, { value: sink, children: flatPattern ? (_jsx(FlatPatternCanvas, { showGuide: flatPattern.showGuide ?? false, fallback: fallback, onCanvasReady: onCanvasReady })) : (_jsx(ConfiguratorViewer, { introRotation: introRotation, endUserHarnessPreview: endUserHarnessPreview, handHint: handHint, sizeGuide: sizeGuide, leashPreview: leashPreview, leashHandlers: leashHandlers, engraving: engraving, webbingText: webbingText, fallback: fallback, onHandHintStyle: onHandHintStyle, onCanvasReady: onCanvasReady })) }));
});
