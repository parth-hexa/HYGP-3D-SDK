import type {
  PatternSelection,
  PatternStripPlacement,
} from '@hygp/texture-engine';
import type { PatternGridInput } from '@hygp/texture-engine/browser';
import {
  meshEnvironment,
  type MeshName,
  PatternWebbing,
  type WebbingProps,
} from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import { useCallback, useMemo } from 'react';
import * as THREE from 'three';

import { useMainContext, useViewerEventSink } from '../../../host';
import { rastersFor } from '../../../loaders/RasterSession';
import { usePatternSource } from '../../../hooks/usePatternSource';
import type { PatternPlacementManager } from '../../../state/PatternPlacementManager';
import { useMyHdr } from '../../../hooks/useMyHdr';
import { useMyTexture } from '../../../hooks/useMyTexture';
import { loadLiveMap, loadPatternMap, placeLiveMap } from './patternMap';

interface BindingProps
  extends
    PatternSelection,
    Pick<WebbingProps, 'mesh' | 'side' | 'normalRepeat'> {
  texturePath?: string | null;
  /** Ready strip grid. Used instead of the image grid when set. */
  grid?: PatternGridInput | null;
  /** Explicit placement. When set, dataX and currentSize are not read. */
  placement?: PatternStripPlacement | null;
  manager?: PatternPlacementManager;
  loadDependencyKey: string;
  envMap?: THREE.Texture | null;
  normalMapPath?: string;
  rasterHeight?: number;
  onTextureReadyChange?: (ready: boolean) => void;
  showLoadingIndicator?: boolean;
  /** Receives the bound pattern map, or null. Fired once per webbing mesh. */
  onBound?: (map: THREE.Texture | null) => void;
}

// Translate host cache and load-session events into the viewer contract.
export function PatternBinding({
  texturePath = null,
  grid = null,
  placement = null,
  manager,
  dataX = null,
  currentSize = null,
  productKey,
  useLegacyBandanaTransform,
  useLegacyHarnessTransform,
  loadDependencyKey,
  envMap,
  normalMapPath = 'webbingNormal.webp',
  rasterHeight = 500,
  onTextureReadyChange,
  showLoadingIndicator = true,
  onBound,
  mesh,
  side,
  normalRepeat,
}: BindingProps) {
  const host = useMainContext();
  const session = rastersFor(host);
  const { loads } = useViewerEventSink();
  const { uiManager } = host;
  const hdr = useMyHdr('white1.hdr', {
    trackLoading: false,
    reportAs: 'materialHdr',
  });
  const normalMap = useMyTexture(normalMapPath, { trackLoading: false });
  // Only the primitive fields drive loading, so a new placement object with the
  // same values does not rebuild the map.
  const scale = placement?.scale;
  const translateX = placement?.translateX;
  const translateY = placement?.translateY;
  const explicitPlacement = useMemo<PatternStripPlacement | null>(
    () =>
      scale === undefined || translateX === undefined || translateY === undefined
        ? null
        : { scale, translateX, translateY },
    [scale, translateX, translateY],
  );
  const explicit = Boolean(manager || explicitPlacement);
  const bindPlacement = useMemo(
    () => manager
      ? (map: THREE.Texture, invalidate: () => void) =>
          manager.bind(map, productKey, invalidate, false)
      : undefined,
    [manager, productKey],
  );
  const begin = useCallback(() => {
    const end = loads.beginTexture();
    if (!showLoadingIndicator) return end;
    uiManager.markRenderSessionPhaseStarted(loadDependencyKey, 'texture');
    const session = uiManager.beginProduct3DLoad(loadDependencyKey);
    return (current: boolean) => {
      end();
      uiManager.finishProduct3DLoad(session, current);
      if (current)
        uiManager.completeRenderSessionPhase(loadDependencyKey, 'texture');
    };
  }, [loads, showLoadingIndicator, uiManager, loadDependencyKey]);
  const onReady = useCallback(
    (ready: boolean) => {
      onTextureReadyChange?.(ready);
      // Explicit placements do not drive the canvas loader.
      if (showLoadingIndicator && !explicit) uiManager.setCanvasLoader(!ready);
    },
    [explicit, onTextureReadyChange, showLoadingIndicator, uiManager],
  );
  const legacy = Boolean(useLegacyBandanaTransform || useLegacyHarnessTransform);
  // An explicit placement is a live edit: the map is loaded once per source and
  // place moves its sampler. So load must not depend on the placement.
  const loadLive = useCallback(
    (maxEdge: number, signal: AbortSignal) =>
      loadLiveMap({
        signal, session,
        grid,
        texturePath,
        legacy,
        productKey,
        rasterHeight,
        maxEdge,
      }),
    [session, grid, texturePath, legacy, productKey, rasterHeight],
  );
  const place = useMemo(
    () =>
      explicitPlacement
        ? (map: THREE.Texture) =>
            placeLiveMap(map, explicitPlacement, productKey)
        : undefined,
    [explicitPlacement, productKey],
  );
  const loadSaved = useCallback(
    (maxEdge: number, signal: AbortSignal) =>
      loadPatternMap({
        signal, session,
        texturePath,
        grid,
        dataX,
        currentSize,
        productKey,
        useLegacyBandanaTransform,
        useLegacyHarnessTransform,
        rasterHeight,
        maxEdge,
      }),
    [
      session,
      texturePath,
      grid,
      dataX,
      currentSize,
      productKey,
      useLegacyBandanaTransform,
      useLegacyHarnessTransform,
      rasterHeight,
    ],
  );
  return (
    <PatternWebbing
      mesh={mesh}
      side={side}
      normalRepeat={normalRepeat}
      load={explicit ? loadLive : loadSaved}
      place={place}
      bindPlacement={bindPlacement}
      ownsSource
      normalMap={normalMap}
      envMap={envMap ?? hdr}
      begin={begin}
      onReady={onReady}
      onBound={onBound}
    />
  );
}

interface DesignWebbingProps {
  texturedName: MeshName;
  side?: boolean;
  normalMapPath?: string | undefined;
  normalRepeat?: [number, number] | undefined;
  rasterHeight?: number | undefined;
  useLegacyBandanaTransform?: boolean | undefined;
  useLegacyHarnessTransform?: boolean | undefined;
}

const DesignWebbing = observer(
  ({
    texturedName,
    side = false,
    normalMapPath,
    normalRepeat,
    rasterHeight,
    useLegacyBandanaTransform,
    useLegacyHarnessTransform,
  }: DesignWebbingProps) => {
    const { designManager, design3DManager } = useMainContext();
    const sink = useViewerEventSink();
    const { productManager } = designManager;
    const { meshManager } = design3DManager;
    const onBound = useCallback(
      (map: THREE.Texture | null) => sink.patternBound(map),
      [sink],
    );

    const webMesh = meshManager.webMeshes.get(texturedName);
    const { grid, texturePath, placement, manager, dataX, showPlainWebbing } = usePatternSource();
    const explicit = Boolean(manager || placement);
    const currentSize = explicit ? null : productManager.sizeManager.selectedSizeData?.size ?? null;
    const productKey = productManager.productId;
    const buckleMaterial = productManager.buckleManager.material;
    // Must match the render-session key used by useModel (the model URL) so the
    // model phase and the texture phase resolve the same session. Falls back to
    // product+material only if no model is resolvable.
    const loadDependencyKey =
      productManager.activeModelUrl ?? `${productKey}:${buckleMaterial}`;

    // An explicit placement needs a grid or image. dataX needs an image and a size.
    const usable = explicit
      ? Boolean(grid || texturePath)
      : Boolean(texturePath && dataX && currentSize);
    if (!webMesh || (!usable && !showPlainWebbing)) return null;

    // Without a usable pattern the webbing is plain: every source is null, so
    // load resolves null and no colour map is bound.
    return (
      <PatternBinding
        mesh={webMesh}
        texturePath={usable ? texturePath : null}
        grid={usable ? grid : null}
        placement={usable ? placement : null}
        manager={usable ? manager : undefined}
        dataX={usable && !explicit ? dataX : null}
        currentSize={usable && !explicit ? currentSize : null}
        productKey={productKey}
        loadDependencyKey={loadDependencyKey}
        envMap={meshEnvironment(webMesh)}
        side={side ? THREE.DoubleSide : THREE.FrontSide}
        normalMapPath={normalMapPath}
        normalRepeat={normalRepeat}
        rasterHeight={rasterHeight}
        useLegacyBandanaTransform={useLegacyBandanaTransform}
        useLegacyHarnessTransform={useLegacyHarnessTransform}
        onBound={onBound}
      />
    );
  },
);

export default DesignWebbing;
