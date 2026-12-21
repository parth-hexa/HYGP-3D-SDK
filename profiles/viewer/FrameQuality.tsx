import { registerCaptureBarrier } from '@hygp/viewer-react';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ComponentProps } from 'react';
import { EffectComposer as Composer } from '@react-three/postprocessing';
import type { EffectComposer as ComposerImpl } from 'postprocessing';
import { Quaternion } from 'three';
import { useMainContext, useViewerEventSink } from './host';
import { placementsFor } from './state/PatternPlacementManager';
import { RotationQuality } from './state/performance';
import { LOAD_KINDS } from './state/loadTracker';

export function FrameQuality({ full }: { full?: number }) {
  const get = useThree((s) => s.get);
  const host = useMainContext();
  const { design3DManager } = host;
  const sink = useViewerEventSink();
  const placements = sink.performance?.livePlacement ? placementsFor(host) : undefined;
  const policy = useMemo(() => new RotationQuality(), []);
  const previous = useRef<Quaternion | null>(null);
  const locked = useRef(false);

  useLayoutEffect(() => {
    const canvas = get().gl.domElement;
    return registerCaptureBarrier(canvas, {
      ready: () => !sink.loads.pendingTextures &&
        LOAD_KINDS.every((kind) => !sink.loads.pendingCount(kind)),
      render() {
        locked.current = true;
        try {
          // advance runs this root's normal subscribers including composer.
          get().advance(performance.now(), false);
        } finally {
          locked.current = false;
        }
      },
    });
  }, [get, sink]);

  useFrame((state, dt) => {
    placements?.flush();
    if (!full) return;
    const { modelRotationManager: model, cameraManager } = design3DManager;
    const pose = model.orientation ?? state.camera.quaternion;
    const angular = previous.current && dt > 0 ? previous.current.angleTo(pose) / dt : 0;
    if (!previous.current) previous.current = pose.clone();
    else previous.current.copy(pose);
    const capture = locked.current || design3DManager.isTakingScreenshot ||
      cameraManager.isTakingScreenshot;
    if (!capture && !sink.performance?.adaptiveResolution) return;
    const active = model.dragActive || cameraManager.isUserControlling;
    const scale = policy.sample(active ? angular : 0, dt * 1000, capture, sink.performance ?? {});
    const dpr = Math.min(full, Math.max(1, full * scale));
    if (state.viewport.dpr !== dpr) state.setDpr(dpr);
  }, -0.75);
  return null;
}

// DPR changes don't change the CSS size, so the composer's ordinary resize
// effect won't run. Resize its buffers before the first frame at the new DPR.
export function EffectComposer(props: ComponentProps<typeof Composer>) {
  const ref = useRef<ComposerImpl>(null);
  const last = useRef(0);
  useFrame(({ gl, size }) => {
    const ratio = gl.getPixelRatio();
    if (ref.current && last.current !== ratio) {
      ref.current.setSize(size.width, size.height);
      last.current = ratio;
    }
  }, -0.5);
  return <Composer {...props} ref={ref} />;
}
