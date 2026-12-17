import { useEffect, useMemo, useState } from 'react';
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

export function createGridSampler() {
  const sources = new WeakMap<object, Promise<THREE.Texture>>();
  return async (
    grid: { dataUrl: string },
    uv: UV,
    centered: boolean,
  ): Promise<THREE.Texture> => {
    let source = sources.get(grid);
    if (!source) {
      source = new THREE.TextureLoader().loadAsync(grid.dataUrl);
      sources.set(grid, source);
      source.catch(() => sources.delete(grid));
    }
    const texture = (await source).clone();
    TextureConfigurator.applyUV(texture, uv, centered);
    return texture;
  };
}

export interface WebbingProps {
  mesh: TextureMeshInput | TextureMeshInput[];
  envMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  side?: THREE.Side;
  normalRepeat?: [number, number];
  load: (maxEdge: number) => Promise<THREE.Texture | null>;
  begin?: () => (current: boolean) => void;
  onReady?: (ready: boolean) => void;
}

// The loader owns its source. Every mount owns its material and sampler state.
export function PatternWebbing({
  mesh,
  envMap,
  normalMap,
  side = THREE.FrontSide,
  normalRepeat = [5, 5],
  load,
  begin,
  onReady,
}: WebbingProps) {
  const { gl } = useThree();
  const material = useMemo(() => createDefaultMaterial(), []);
  const [map, setMap] = useState<THREE.Texture | null>(null);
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
  useEffect(() => () => normal?.dispose(), [normal]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    let active = true;
    const finish = begin?.();
    onReady?.(false);
    async function run() {
      try {
        const source = await load(
          Math.min(gl.capabilities.maxTextureSize, 4096),
        );
        if (!active) return;
        const next = source?.clone() ?? null;
        if (next) TextureConfigurator.configureAnisotropy(next, anisotropy);
        setMap(next);
      } catch {
        if (active) setMap(null);
      } finally {
        finish?.(active);
        if (active) onReady?.(true);
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [gl, anisotropy, load, begin, onReady]);
  useEffect(() => () => map?.dispose(), [map]);
  useMaterialConfig({ material, envMap, side, normalMap: normal, map });
  return <Webbing mesh={mesh} material={material} />;
}
