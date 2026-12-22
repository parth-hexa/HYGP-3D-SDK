'use client';
import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
// Static collar viewer for hosts that show one assembled collar GLB and one
// finished repeat tile. It renders the shared Viewer through a static host:
// no app stores, no MobX-backed product state and no strip building.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mesh } from 'three';
import { ProductType } from '../catalog.js';
import { createNoopUiHost, createViewerHost, ViewerHostProvider, } from '../host.js';
import { Viewer } from '../Viewer.js';
import { CachedAssets } from '../loaders/CachedAssets.js';
import { visibleMeshNamesByProductType } from '@hygp/viewer-react';
/** Mesh names the collar binding requires. */
const REQUIRED_COLLAR_MESHES = ['Web', 'Buckle'];
/**
 * Checks the approved collar binding before the Viewer mounts. Among the visible
 * DOG_COLLAR meshes, Web and Buckle must each appear once, and no visible part may
 * repeat or use an array of materials. Web needs UVs. Throws on a bad binding.
 */
export function validateCollarBinding(root) {
    const allowed = visibleMeshNamesByProductType.DOG_COLLAR;
    const parts = new Map();
    root.traverse((node) => {
        if (!(node instanceof Mesh))
            return;
        if (!allowed.includes(node.name))
            return;
        if (parts.has(node.name) || Array.isArray(node.material))
            throw Error('Ambiguous collar part ' + node.name);
        parts.set(node.name, node);
    });
    for (const name of REQUIRED_COLLAR_MESHES) {
        if (!parts.has(name))
            throw Error('Missing required collar binding');
    }
    const web = parts.get('Web');
    if (!web.geometry.getAttribute('uv'))
        throw Error('Missing Web UV');
}
/** Static host: one collar model, one metal or plastic buckle material. */
export function createStaticCollarHost(modelUrl, material, color, textureUrl) {
    const productManager = {
        productId: ProductType.DOG_COLLAR,
        modelPath: modelUrl,
        plasticModelPath: modelUrl,
        metalModelPath: modelUrl,
        activeModelKey: modelUrl,
        activeModelUrl: modelUrl,
        activeFeature: null,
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
export function StaticCollar({ modelUrl, textureUrl, material, color, fallback, onError, }) {
    const [ready, setReady] = useState(false);
    const onErrorRef = useRef(onError);
    useEffect(() => {
        onErrorRef.current = onError;
    });
    const wrapRef = useRef(null);
    const host = useMemo(() => createStaticCollarHost(modelUrl, material, color, textureUrl), [modelUrl, material, color, textureUrl]);
    useEffect(() => {
        let active = true;
        setReady(false);
        Promise.all([
            CachedAssets.loadModel(modelUrl),
            CachedAssets.loadTexture(textureUrl),
        ])
            .then(([model, texture]) => {
            if (!model.asset)
                throw model.error ?? Error('Collar model failed');
            if (!texture.asset)
                throw texture.error ?? Error('Texture failed');
            validateCollarBinding(model.asset.scene);
            if (active)
                setReady(true);
        })
            .catch((error) => {
            if (active)
                onErrorRef.current(error);
        });
        return () => {
            active = false;
        };
    }, [modelUrl, textureUrl]);
    useEffect(() => {
        const wrap = wrapRef.current;
        if (!ready || !wrap)
            return;
        const lost = () => onErrorRef.current(Error('WebGL context lost'));
        // webglcontextlost does not bubble; the capture listener on the wrapper sees it.
        wrap.addEventListener('webglcontextlost', lost, true);
        return () => wrap.removeEventListener('webglcontextlost', lost, true);
    }, [ready]);
    if (!ready)
        return _jsx(_Fragment, { children: fallback ?? null });
    return (_jsx(ViewerHostProvider, { host: host, children: _jsx("div", { ref: wrapRef, style: { height: '100%', width: '100%' }, children: _jsx(Viewer, { fallback: fallback }) }) }));
}
/** Name kept for existing hosts. Same props as StaticCollar. */
export const CollarViewer = StaticCollar;
