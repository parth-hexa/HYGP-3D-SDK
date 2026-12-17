import {
  type PatternSelection,
  resolveEndUserTransform,
} from '@hygp/texture-engine';
import { gridFromImage, renderPattern } from '@hygp/texture-engine/browser';
import {
  meshEnvironment,
  type MeshName,
  patternMap,
  PatternWebbing,
  type WebbingProps,
} from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import * as THREE from 'three';

import { useMainContext } from '../../../host';
import { useMyHdr } from '../../../hooks/useMyHdr';
import { useMyTexture } from '../../../hooks/useMyTexture';
import { CachedAssets } from '../../../loaders/CachedAssets';

interface BindingProps
  extends
    PatternSelection,
    Pick<WebbingProps, 'mesh' | 'side' | 'normalRepeat'> {
  texturePath: string;
  loadDependencyKey: string;
  envMap?: THREE.Texture | null;
  normalMapPath?: string;
  rasterHeight?: number;
  onTextureReadyChange?: (ready: boolean) => void;
  showLoadingIndicator?: boolean;
}

// Translate host cache and load-session events into the viewer contract.
export function PatternBinding({
  texturePath,
  dataX,
  currentSize,
  productKey,
  useLegacyBandanaTransform,
  useLegacyHarnessTransform,
  loadDependencyKey,
  envMap,
  normalMapPath = '/assets/texture/texture/webbingNormal.webp',
  rasterHeight = 500,
  onTextureReadyChange,
  showLoadingIndicator = true,
  ...surface
}: BindingProps) {
  const { uiManager } = useMainContext();
  const hdr = useMyHdr('/assets/texture/texture/white1.hdr', {
    trackLoading: false,
  });
  const normalMap = useMyTexture(normalMapPath, { trackLoading: false });
  const begin = useCallback(() => {
    uiManager.markRenderSessionPhaseStarted(loadDependencyKey, 'texture');
    const session = uiManager.beginProduct3DLoad(loadDependencyKey);
    return (current: boolean) => {
      uiManager.finishProduct3DLoad(session, current);
      if (current)
        uiManager.completeRenderSessionPhase(loadDependencyKey, 'texture');
    };
  }, [uiManager, loadDependencyKey]);
  const onReady = useCallback(
    (ready: boolean) => {
      onTextureReadyChange?.(ready);
      if (showLoadingIndicator) uiManager.setCanvasLoader(!ready);
    },
    [onTextureReadyChange, showLoadingIndicator, uiManager],
  );
  const load = useCallback(
    async (maxEdge: number) => {
      const transform = resolveEndUserTransform({
        currentSize,
        dataX,
        productKey,
        useLegacyBandanaTransform,
        useLegacyHarnessTransform,
      });
      if (!transform) return null;
      const key = CachedAssets.buildGeneratedTextureCacheKey(
        texturePath,
        transform,
        1,
        productKey,
        rasterHeight,
        maxEdge,
        transform.useLegacyUvTransform,
      );
      const cached = CachedAssets.getGeneratedTexture(key);
      if (cached) return cached;
      const grid = await CachedAssets.loadGridSvgData(texturePath, async () => {
        const source =
          CachedAssets.getTexture(texturePath) ??
          (await CachedAssets.loadTexture(texturePath)).asset;
        if (!source) throw Error('Pattern image unavailable');
        return gridFromImage(source.image, texturePath);
      });
      const map = patternMap(
        await renderPattern(grid, transform, productKey, rasterHeight, maxEdge),
      );
      CachedAssets.storeGeneratedTexture(key, map);
      return map;
    },
    [
      texturePath,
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
      {...surface}
      load={load}
      normalMap={normalMap}
      envMap={envMap ?? hdr}
      begin={showLoadingIndicator ? begin : undefined}
      onReady={onReady}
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
    const { productManager } = designManager;
    const { meshManager } = design3DManager;

    const webMesh = meshManager.webMeshes.get(texturedName);
    const selectedPattern = productManager.textureManager.selectedPattern;
    const texturePath = selectedPattern?.pngImage;
    const dataX = selectedPattern?.dataX;
    const currentSize = productManager.sizeManager.selectedSizeData?.size;
    const productKey = productManager.productId;
    const buckleMaterial = productManager.buckleManager.material;
    // Must match the render-session key used by useModel (the model URL) so the
    // model phase and the texture phase resolve the same session. Falls back to
    // product+material only if no model is resolvable.
    const loadDependencyKey =
      productManager.activeModelUrl ?? `${productKey}:${buckleMaterial}`;

    if (!webMesh || !texturePath || !dataX || !currentSize) {
      return null;
    }

    return (
      <PatternBinding
        mesh={webMesh}
        texturePath={texturePath}
        dataX={dataX}
        currentSize={currentSize}
        productKey={productKey}
        loadDependencyKey={loadDependencyKey}
        envMap={meshEnvironment(webMesh)}
        side={side ? THREE.DoubleSide : THREE.FrontSide}
        normalMapPath={normalMapPath}
        normalRepeat={normalRepeat}
        rasterHeight={rasterHeight}
        useLegacyBandanaTransform={useLegacyBandanaTransform}
        useLegacyHarnessTransform={useLegacyHarnessTransform}
      />
    );
  },
);

export default DesignWebbing;
