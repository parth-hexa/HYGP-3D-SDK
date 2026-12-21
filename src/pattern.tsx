import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TextureConfigurator } from './sampler.js';
import { createDefaultMaterial } from './materials.js';
import { useMaterialConfig } from './useMaterialConfig.js';
import { Webbing, type TextureMeshInput } from './Webbing.js';

type UV = { repeat: [number, number]; offset: [number, number] };
export function patternMap({
  image,
  uv,
  centered,
  mipmaps,
}: {
  image: HTMLImageElement;
  uv: UV;
  centered: boolean;
  mipmaps: boolean;
}): THREE.Texture {
  const texture = new THREE.Texture(image);
  texture.generateMipmaps = mipmaps;
  TextureConfigurator.applyUV(texture, uv, centered);
  return texture;
}

export interface WebbingProps {
  mesh: TextureMeshInput | TextureMeshInput[];
  envMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  side?: THREE.Side;
  normalRepeat?: [number, number];
  load: (maxEdge: number, signal: AbortSignal) => Promise<THREE.Texture | null>;
  /**
   * True when load returns a map the component owns. The map is used as is and
   * disposed when it is superseded or the component unmounts. False (default)
   * clones the result, so the loader keeps its own source.
   */
  ownsSource?: boolean;
  /**
   * Moves the sampler of the loaded map without reloading it. Runs before paint
   * when the map or this callback changes, so keep it stable between placements.
   */
  place?: (map: THREE.Texture) => void;
  bindPlacement?: (map: THREE.Texture, invalidate: () => void) => () => void;
  begin?: () => (current: boolean) => void;
  onReady?: (ready: boolean) => void;
  /**
   * Fired from an effect after the map is committed to the material, with the
   * map, or null when the load failed or gave nothing. Not fired before the first
   * load. Fired again when place changes. One PatternWebbing mounts per mesh, so a harness fires once per mesh.
   */
  onBound?: (map: THREE.Texture | null) => void;
}

// The loader owns its source. Every mount owns its material and sampler state.
export function PatternWebbing({
  mesh,
  envMap,
  normalMap,
  side = THREE.FrontSide,
  normalRepeat = [5, 5],
  load,
  ownsSource = false,
  place,
  bindPlacement,
  begin,
  onReady,
  onBound,
}: WebbingProps) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const material = useMemo(() => createDefaultMaterial(), []);
  const [loaded, setLoaded] = useState<{ map: THREE.Texture | null } | null>(
    null,
  );
  const map = loaded?.map ?? null;
  const [x, y] = normalRepeat;
  const anisotropy = gl.capabilities.getMaxAnisotropy();
  const normal = useMemo(() => {
    if (!normalMap) return null;
    const copy = normalMap.clone();
    copy.flipY = false;
    copy.wrapS = copy.wrapT = THREE.RepeatWrapping;
    copy.repeat.set(x, y);
    TextureConfigurator.configureAnisotropy(copy, anisotropy);
    return copy;
  }, [normalMap, x, y, anisotropy]);
  const onBoundRef = useRef(onBound);
  useEffect(() => {
    onBoundRef.current = onBound;
  });
  useEffect(() => () => normal?.dispose(), [normal]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    let active = true;
    const abort = new AbortController();
    const finish = begin?.();
    onReady?.(false);
    async function run() {
      try {
        const source = await load(
          Math.min(gl.capabilities.maxTextureSize, 4096),
          abort.signal,
        );
        if (!active) {
          if (ownsSource) source?.dispose();
          return;
        }
        const next = ownsSource ? source : (source?.clone() ?? null);
        if (next) TextureConfigurator.configureAnisotropy(next, anisotropy);
        setLoaded({ map: next });
      } catch {
        if (active) setLoaded({ map: null });
      } finally {
        finish?.(active);
        if (active) onReady?.(true);
      }
    }
    void run();
    return () => {
      active = false;
      abort.abort();
    };
  }, [gl, anisotropy, load, begin, onReady, ownsSource]);
  useEffect(() => () => map?.dispose(), [map]);
  useMaterialConfig({ material, envMap, side, normalMap: normal, map });
  // Layout effect: a new map is placed before useMaterialConfig binds it.
  // repeat and offset are uniforms, so this uploads nothing to the GPU.
  useLayoutEffect(() => {
    if (!map) return;
    if (bindPlacement) return bindPlacement(map, invalidate);
    if (!place) return;
    place(map);
    invalidate();
  }, [map, place, bindPlacement, invalidate]);
  // Declared after useMaterialConfig so the map is on the material when this runs.
  useEffect(() => {
    if (loaded) onBoundRef.current?.(loaded.map);
  }, [loaded, place]);
  return <Webbing mesh={mesh} material={material} />;
}
