// Public viewer component. Every feature is opt-in and off by default, so
// <Viewer /> alone renders the plain model: framed, draggable, no intro.
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { observer } from 'mobx-react-lite';

import {
  type EngravingFeature,
  type ViewerAssetKind,
  type ViewerEventSink,
  ViewerEventSinkProvider,
  useMainContext,
} from './host';
import {
  FlatPatternCanvas,
  type LeashPreviewHandlers,
  useConfiguratorCanvas,
} from './scene';
import { retainRasters } from './loaders/RasterSession';
import { createLoadTracker, type LoadKind, LOAD_KINDS } from './state/loadTracker';

// The flat canvas loads no materials, so it reports only these kinds.
const FLAT_LOAD_KINDS: readonly LoadKind[] = ['glb', 'hdr', 'materialHdr'];

export interface ViewerProps {
  performance?: import('./state/performance').ViewerPerformance;
  /** Automatic camera auto-rotation during the design step. */
  introRotation?: boolean;
  /** End User harness drag response and pitch return on release. */
  endUserHarnessPreview?: boolean;
  /** Hand gesture intro over the canvas. Report its style with onHandHintStyle. */
  handHint?: boolean;
  /** Top-down collar move that shows the 3D size guide. */
  sizeGuide?: boolean;
  /** Leash preview scene. Pass leashHandlers to receive its state. */
  leashPreview?: boolean;
  leashHandlers?: LeashPreviewHandlers;
  /** Engraving feature object. Used for webbing text. Core never imports it. */
  engraving?: EngravingFeature;
  /** Webbing text through the engraving feature. */
  webbingText?: boolean;
  /**
   * Orthographic flat pattern canvas. Replaces the 3D model while set. Its
   * webbing follows the host selectedPattern, as the 3D webbing does.
   */
  flatPattern?: { showGuide?: boolean } | null;
  /** Shown until the canvas mounts, and when no canvas can mount. */
  fallback?: ReactNode;
  /** Receives the hand hint style on every change while handHint is on. */
  onHandHintStyle?: (style: CSSProperties) => void;
  /** Receives the canvas snapshot function once the canvas exists. */
  onCanvasReady?: (api: { captureSnapshot: () => string | null }) => void;
  /** Reports asset loads: true when done, also after failure. */
  onLoading?: (key: ViewerAssetKind, done: boolean) => void;
  /**
   * Called with the pattern map once it is bound to a webbing mesh, or null when
   * the load failed or gave nothing. Fired per mesh, so a harness fires once per
   * webbing mesh.
   */
  onPatternBound?: (map: THREE.Texture | null) => void;
}

interface ConfiguratorViewerProps {
  introRotation: boolean;
  endUserHarnessPreview: boolean;
  handHint: boolean;
  sizeGuide: boolean;
  leashPreview: boolean;
  leashHandlers?: LeashPreviewHandlers;
  engraving?: EngravingFeature;
  webbingText: boolean;
  fallback?: ReactNode;
  onHandHintStyle?: (style: CSSProperties) => void;
  onCanvasReady?: (api: { captureSnapshot: () => string | null }) => void;
}

// The 3D model canvas. It owns the viewer options, the engraving feature and the
// camera hooks, so the flat canvas never touches them.
const ConfiguratorViewer = observer(function ConfiguratorViewer({
  introRotation,
  endUserHarnessPreview,
  handHint,
  sizeGuide,
  leashPreview,
  leashHandlers,
  engraving,
  webbingText,
  fallback,
  onHandHintStyle,
  onCanvasReady,
}: ConfiguratorViewerProps) {
  const host = useMainContext();
  const { design3DManager } = host;

  // The engraving feature is read by managers at call time.
  useLayoutEffect(() => {
    if (engraving) host.engraving = engraving;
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
    if (!handHint || !onHandHintStyle) return;
    onHandHintStyle(JSON.parse(handStyleKey) as CSSProperties);
  }, [handHint, handStyleKey, onHandHintStyle]);

  useEffect(() => {
    onCanvasReady?.({ captureSnapshot: captureCanvasSnapshot });
  }, [captureCanvasSnapshot, onCanvasReady]);

  return scene;
});

export const Viewer = observer(function Viewer({
  performance,
  introRotation = false,
  endUserHarnessPreview = false,
  handHint = false,
  sizeGuide = false,
  leashPreview = false,
  leashHandlers,
  engraving,
  webbingText = false,
  flatPattern = null,
  fallback,
  onHandHintStyle,
  onCanvasReady,
  onLoading,
  onPatternBound,
}: ViewerProps) {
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
    if (!flat) host.loading?.(key, done);
    propsRef.current.onLoading?.(key, done);
  }, flat ? FLAT_LOAD_KINDS : LOAD_KINDS), [host, flat]);
  const sink = useMemo<ViewerEventSink>(
    () => ({
      performance,
      loads,
      patternBound(map) {
        host.events?.onPatternBound?.(map);
        propsRef.current.onPatternBound?.(map);
      },
    }),
    [host, loads, performance],
  );

  return (
    <ViewerEventSinkProvider value={sink}>
      {flatPattern ? (
        <FlatPatternCanvas
          showGuide={flatPattern.showGuide ?? false}
          fallback={fallback}
          onCanvasReady={onCanvasReady}
        />
      ) : (
        <ConfiguratorViewer
          introRotation={introRotation}
          endUserHarnessPreview={endUserHarnessPreview}
          handHint={handHint}
          sizeGuide={sizeGuide}
          leashPreview={leashPreview}
          leashHandlers={leashHandlers}
          engraving={engraving}
          webbingText={webbingText}
          fallback={fallback}
          onHandHintStyle={onHandHintStyle}
          onCanvasReady={onCanvasReady}
        />
      )}
    </ViewerEventSinkProvider>
  );
});
