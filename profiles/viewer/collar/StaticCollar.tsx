'use client';
// Static collar viewer for hosts that show one assembled collar GLB and one
// finished repeat tile. It renders the shared Viewer through a static host:
// no app stores, no MobX-backed product state and no strip building.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Mesh } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { ProductType, type Feature } from '../catalog';
import {
  createNoopUiHost,
  createViewerHost,
  ViewerHostProvider,
  type ProductHost,
  type ViewerHost,
} from '../host';
import { Viewer } from '../Viewer';
import { CachedAssets } from '../loaders/CachedAssets';
import { visibleMeshNamesByProductType } from '@hygp/viewer-react';

export type StaticCollarProps = {
  /** Assembled collar GLB. Needs one Web mesh with UVs and one Buckle mesh. */
  modelUrl: string;
  /** Finished repeat tile for the webbing. Shown with identity placement. */
  textureUrl: string;
  material: 'metal' | 'plastic';
  /** Hex colour of the metal or plastic hardware. */
  color: string;
  /** Shown until the model and texture are validated, and when no canvas can mount. */
  fallback?: ReactNode;
  /** Load failure, invalid binding, or a lost WebGL context. */
  onError: (error: unknown) => void;
};

/** Mesh names the collar binding requires. */
const REQUIRED_COLLAR_MESHES = ['Web', 'Buckle'] as const;

/**
 * Checks the approved collar binding before the Viewer mounts. Among the visible
 * DOG_COLLAR meshes, Web and Buckle must each appear once, and no visible part may
 * repeat or use an array of materials. Web needs UVs. Throws on a bad binding.
 */
export function validateCollarBinding(root: GLTF['scene']): void {
  const allowed: readonly string[] = visibleMeshNamesByProductType.DOG_COLLAR;
  const parts = new Map<string, Mesh>();
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (!allowed.includes(node.name)) return;
    if (parts.has(node.name) || Array.isArray(node.material))
      throw Error('Ambiguous collar part ' + node.name);
    parts.set(node.name, node);
  });
  for (const name of REQUIRED_COLLAR_MESHES) {
    if (!parts.has(name)) throw Error('Missing required collar binding');
  }
  const web = parts.get('Web')!;
  if (!web.geometry.getAttribute('uv')) throw Error('Missing Web UV');
}

/** Static host: one collar model, one metal or plastic buckle material. */
export function createStaticCollarHost(
  modelUrl: string,
  material: StaticCollarProps['material'],
  color: string,
  textureUrl: string,
): ViewerHost {
  const productManager: ProductHost = {
    productId: ProductType.DOG_COLLAR,
    modelPath: modelUrl,
    plasticModelPath: modelUrl,
    metalModelPath: modelUrl,
    activeModelKey: modelUrl,
    activeModelUrl: modelUrl,
    activeFeature: null as Feature | null,
    sizeManager: { selectedSizeKey: null, selectedSizeData: null },
    textureManager: {
      selectedPattern: {
        pngImage: textureUrl,
        placement: { scale: 1, translateX: 0, translateY: 0 },
      },
    },
    buckleManager: {
      material: material === 'plastic' ? 'PLASTIC' : 'METAL',
      isMetal: material !== 'plastic',
      currentMetalColor: { hex: color },
      currentSelectedColorDescription: { hex: color },
      plasticColorDescription: { hex: color },
    },
    matchingLeashVariant: null,
    matchingLeashModelUrl: null,
  };
  return createViewerHost({
    designManager: { productManager },
    uiManager: createNoopUiHost(),
  });
}

/**
 * Collar canvas for one collar. The model and texture are validated through
 * the asset cache first, then the Viewer mounts. Lost WebGL context is caught
 * on the canvas in the capture phase.
 */
export function StaticCollar({
  modelUrl,
  textureUrl,
  material,
  color,
  fallback,
  onError,
}: StaticCollarProps) {
  const [ready, setReady] = useState(false);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });
  const wrapRef = useRef<HTMLDivElement>(null);

  const host = useMemo(
    () => createStaticCollarHost(modelUrl, material, color, textureUrl),
    [modelUrl, material, color, textureUrl],
  );

  useEffect(() => {
    let active = true;
    setReady(false);
    Promise.all([
      CachedAssets.loadModel(modelUrl),
      CachedAssets.loadTexture(textureUrl),
    ])
      .then(([model, texture]) => {
        if (!model.asset) throw model.error ?? Error('Collar model failed');
        if (!texture.asset) throw texture.error ?? Error('Texture failed');
        validateCollarBinding(model.asset.scene);
        if (active) setReady(true);
      })
      .catch((error: unknown) => {
        if (active) onErrorRef.current(error);
      });
    return () => {
      active = false;
    };
  }, [modelUrl, textureUrl]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!ready || !wrap) return;
    const lost = () => onErrorRef.current(Error('WebGL context lost'));
    // webglcontextlost does not bubble; the capture listener on the wrapper sees it.
    wrap.addEventListener('webglcontextlost', lost, true);
    return () => wrap.removeEventListener('webglcontextlost', lost, true);
  }, [ready]);

  if (!ready) return <>{fallback ?? null}</>;
  return (
    <ViewerHostProvider host={host}>
      <div ref={wrapRef} style={{ height: '100%', width: '100%' }}>
        <Viewer fallback={fallback} />
      </div>
    </ViewerHostProvider>
  );
}

/** Name kept for existing hosts. Same props as StaticCollar. */
export const CollarViewer = StaticCollar;
export type CollarProps = StaticCollarProps;
