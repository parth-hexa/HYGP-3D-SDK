import { FabricCanvasService } from '@hygp/buckle-svg/fabric';
import { meshEnvironment } from '@hygp/viewer-react';
import { useEffect, useMemo, useState } from 'react';
import { CachedAssets } from '../loaders/CachedAssets.js';
import { useViewerPorts } from '../host.js';
import { useMyHdr } from '../hooks/useMyHdr.js';
import { useMyTexture } from '../hooks/useMyTexture.js';
// ─── Caching and Active URL Tracking ──────────────────────────────────────────
const WEBBING_CACHE_MAX = 10;
const webbingCache = new Map(); // cacheKey -> blobUrl
const activeUrls = new Set(); // Tracks URLs currently bound to active hook instances
export function useWebbingTextAssets({ mesh, text, fontUrl, fontFamilyFallback, color, fontSize, productId, }) {
    // 1. Debounce text state
    const ports = useViewerPorts();
    const [debouncedText, setDebouncedText] = useState(text);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedText(text);
        }, 250);
        return () => clearTimeout(handler);
    }, [text]);
    const [textureUrl, setTextureUrl] = useState(null);
    const fabricCanvasService = useMemo(() => new FabricCanvasService(), []);
    const texture = useMyTexture(textureUrl, { trackLoading: false });
    const localEnvMap = useMyHdr('white1.hdr', { reportAs: 'materialHdr' });
    const envMap = localEnvMap ?? meshEnvironment(mesh);
    // 2. Texture generation with LRU caching
    useEffect(() => {
        if (!mesh || !debouncedText.trim()) {
            setTextureUrl(null);
            return;
        }
        let cancelled = false;
        const generate = async () => {
            mesh.geometry.computeBoundingBox();
            const box = mesh.geometry.boundingBox;
            const YPlaneHeight = box ? box.max.y - box.min.y : 0;
            // Resolve font — falls back gracefully on load failure
            let fontFamily = fontFamilyFallback;
            if (fontUrl) {
                const result = await CachedAssets.loadFont(fontUrl);
                if (!result.isError)
                    fontFamily = CachedAssets.getFontFamily(fontUrl);
            }
            if (cancelled)
                return;
            const cacheKey = `${productId}|${color}|${fontSize}|${fontFamily}|${YPlaneHeight.toFixed(4)}|${debouncedText}`;
            // Check cache hit
            const cachedUrl = webbingCache.get(cacheKey);
            if (cachedUrl) {
                // Move to end of Map keys (LRU promotion)
                webbingCache.delete(cacheKey);
                webbingCache.set(cacheKey, cachedUrl);
                setTextureUrl(cachedUrl);
                return;
            }
            try {
                const url = await fabricCanvasService.generateWebbingTexture({
                    color,
                    fontFamily,
                    fontSize,
                    lowTier: ports.detectDeviceTier() === 'low',
                    planeHeight: YPlaneHeight,
                    productId,
                    text: debouncedText,
                });
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                // Handle cache eviction if full
                if (webbingCache.size >= WEBBING_CACHE_MAX) {
                    const oldestKey = webbingCache.keys().next().value;
                    if (oldestKey !== undefined) {
                        const evictedUrl = webbingCache.get(oldestKey);
                        if (evictedUrl) {
                            // Only revoke if not in use by any other active hook instance
                            if (!activeUrls.has(evictedUrl)) {
                                URL.revokeObjectURL(evictedUrl);
                            }
                        }
                        webbingCache.delete(oldestKey);
                    }
                }
                webbingCache.set(cacheKey, url);
                setTextureUrl(url);
            }
            catch {
                // Texture generation failed — mesh renders without text overlay
            }
        };
        generate();
        return () => {
            cancelled = true;
        };
    }, [
        mesh,
        debouncedText,
        fontUrl,
        fontFamilyFallback,
        color,
        fontSize,
        fabricCanvasService,
        ports,
        productId,
    ]);
    // 3. Keep track of active URLs to prevent premature URL revocation
    useEffect(() => {
        if (textureUrl) {
            activeUrls.add(textureUrl);
        }
        return () => {
            if (textureUrl) {
                activeUrls.delete(textureUrl);
                // Only revoke if it's NOT in the cache AND NOT in use by any other active hook instance
                let isCached = false;
                for (const cachedUrl of webbingCache.values()) {
                    if (cachedUrl === textureUrl) {
                        isCached = true;
                        break;
                    }
                }
                if (!isCached && !activeUrls.has(textureUrl)) {
                    URL.revokeObjectURL(textureUrl);
                }
            }
        };
    }, [textureUrl]);
    return { envMap, texture };
}
