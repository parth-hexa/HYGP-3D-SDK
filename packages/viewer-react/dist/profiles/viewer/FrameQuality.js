import { jsx as _jsx } from "react/jsx-runtime";
import { registerCaptureBarrier } from '@hygp/viewer-react';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { EffectComposer as Composer } from '@react-three/postprocessing';
import { useMainContext, useViewerEventSink } from './host.js';
import { settleSize } from './components/Viewer/Canvas/ResizeSync.js';
import { placementsFor } from './state/PatternPlacementManager.js';
import { RotationQuality } from './state/performance.js';
import { LOAD_KINDS } from './state/loadTracker.js';
export function FrameQuality({ full }) {
    const get = useThree((s) => s.get);
    const host = useMainContext();
    const { design3DManager } = host;
    const sink = useViewerEventSink();
    const placements = sink.performance?.livePlacement ? placementsFor(host) : undefined;
    const policy = useMemo(() => new RotationQuality(), []);
    const previous = useRef(null);
    const locked = useRef(false);
    useLayoutEffect(() => {
        const canvas = get().gl.domElement;
        return registerCaptureBarrier(canvas, {
            ready: () => !sink.loads.pendingTextures &&
                LOAD_KINDS.every((kind) => !sink.loads.pendingCount(kind)),
            render() {
                locked.current = true;
                try {
                    settleSize(get());
                    // advance runs this root's normal subscribers including composer.
                    get().advance(performance.now(), false);
                }
                finally {
                    locked.current = false;
                }
            },
        });
    }, [get, sink]);
    useFrame((state, dt) => {
        placements?.flush();
        if (!full)
            return;
        const { modelRotationManager: model, cameraManager } = design3DManager;
        const pose = model.orientation ?? state.camera.quaternion;
        const angular = previous.current && dt > 0 ? previous.current.angleTo(pose) / dt : 0;
        if (!previous.current)
            previous.current = pose.clone();
        else
            previous.current.copy(pose);
        const capture = locked.current || design3DManager.isTakingScreenshot ||
            cameraManager.isTakingScreenshot;
        if (!capture && !sink.performance?.adaptiveResolution)
            return;
        const active = model.dragActive || cameraManager.isUserControlling;
        const scale = policy.sample(active ? angular : 0, dt * 1000, capture, sink.performance ?? {});
        const dpr = Math.min(full, Math.max(1, full * scale));
        if (state.viewport.dpr !== dpr)
            state.setDpr(dpr);
    }, -0.75);
    return null;
}
// The composer's own resize effect runs after a React render, and never for a
// DPR change. Resize its buffers before the first frame at a new size or DPR.
export function EffectComposer(props) {
    const ref = useRef(null);
    const last = useRef('');
    useFrame(({ gl, size }) => {
        const key = `${size.width}x${size.height}@${gl.getPixelRatio()}`;
        if (ref.current && last.current !== key) {
            ref.current.setSize(size.width, size.height);
            last.current = key;
        }
    }, -0.5);
    return _jsx(Composer, { ...props, ref: ref });
}
