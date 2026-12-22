import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TextureConfigurator } from './sampler.js';
import { createDefaultMaterial } from './materials.js';
import { useMaterialConfig } from './useMaterialConfig.js';
import { Webbing } from './Webbing.js';
export function patternMap({ image, uv, centered, mipmaps, }) {
    const texture = new THREE.Texture(image);
    texture.generateMipmaps = mipmaps;
    TextureConfigurator.applyUV(texture, uv, centered);
    return texture;
}
// The loader owns its source. Every mount owns its material and sampler state.
export function PatternWebbing({ mesh, envMap, normalMap, side = THREE.FrontSide, normalRepeat = [5, 5], load, ownsSource = false, place, bindPlacement, begin, onReady, onBound, }) {
    const gl = useThree((s) => s.gl);
    const invalidate = useThree((s) => s.invalidate);
    const material = useMemo(() => createDefaultMaterial(), []);
    const [loaded, setLoaded] = useState(null);
    const map = loaded?.map ?? null;
    const [x, y] = normalRepeat;
    const anisotropy = gl.capabilities.getMaxAnisotropy();
    const normal = useMemo(() => {
        if (!normalMap)
            return null;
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
                const source = await load(Math.min(gl.capabilities.maxTextureSize, 4096), abort.signal);
                if (!active) {
                    if (ownsSource)
                        source?.dispose();
                    return;
                }
                const next = ownsSource ? source : (source?.clone() ?? null);
                if (next)
                    TextureConfigurator.configureAnisotropy(next, anisotropy);
                setLoaded({ map: next });
            }
            catch {
                if (active)
                    setLoaded({ map: null });
            }
            finally {
                finish?.(active);
                if (active)
                    onReady?.(true);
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
        if (!map)
            return;
        if (bindPlacement)
            return bindPlacement(map, invalidate);
        if (!place)
            return;
        place(map);
        invalidate();
    }, [map, place, bindPlacement, invalidate]);
    // Declared after useMaterialConfig so the map is on the material when this runs.
    useEffect(() => {
        if (loaded)
            onBoundRef.current?.(loaded.map);
    }, [loaded, place]);
    return _jsx(Webbing, { mesh: mesh, material: material });
}
//# sourceMappingURL=pattern.js.map