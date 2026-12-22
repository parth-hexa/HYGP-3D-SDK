import { RetentionCache } from './RetentionCache.js';
import { useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
const _textureLoader = new THREE.TextureLoader();
const _hdrLoader = new HDRLoader();
const _gltfLoader = new GLTFLoader();
const MiB = 1024 * 1024;
function textureBytes(texture) {
    const image = texture.image;
    return image?.data?.byteLength ?? (image?.width ?? 0) * (image?.height ?? 0) * 4;
}
const _textureCache = new RetentionCache(48, textureBytes, 96 * MiB);
const _textureLoading = new Map();
const _hdrCache = new RetentionCache(8, textureBytes, 64 * MiB);
const _hdrLoading = new Map();
const _gltfCache = new RetentionCache(16, ({ scene }) => {
    const seen = new Set();
    let bytes = 0;
    scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh) || seen.has(node.geometry))
            return;
        const geometry = node.geometry;
        seen.add(geometry);
        for (const attr of Object.values(geometry.attributes))
            bytes += attr.array.byteLength;
        bytes += geometry.index?.array.byteLength ?? 0;
    });
    return bytes;
}, 128 * MiB);
const _gltfLoading = new Map();
const _fontCache = new Map();
const _fontLoading = new Map();
const _gridSvgCache = new RetentionCache(24, (grid) => grid.svgString.length * 2, 32 * MiB);
const _gridSvgLoading = new Map();
const _generatedTextureCache = new RetentionCache(24, textureBytes, 64 * MiB);
const _textureErrors = new RetentionCache(32, () => 0);
const _hdrErrors = new RetentionCache(32, () => 0);
const _gltfErrors = new RetentionCache(32, () => 0);
const _fontErrors = new RetentionCache(32, () => 0);
export class CachedAssets {
    constructor() { }
    // Texture
    static getTexture(url) {
        return _textureCache.get(url) ?? null;
    }
    static getTextureStatus(url) {
        return {
            isError: _textureErrors.has(url),
            isLoaded: _textureCache.has(url),
            isLoading: _textureLoading.has(url),
        };
    }
    static async loadTexture(url) {
        if (!this.isCacheableAssetUrl(url)) {
            try {
                const texture = await _textureLoader.loadAsync(url);
                return {
                    asset: texture,
                    error: null,
                    isError: false,
                    isLoaded: true,
                    isLoading: false,
                };
            }
            catch (error) {
                return {
                    asset: null,
                    error,
                    isError: true,
                    isLoaded: false,
                    isLoading: false,
                };
            }
        }
        const cached = _textureCache.get(url);
        if (cached) {
            return {
                asset: cached,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        const inflight = _textureLoading.get(url);
        if (inflight) {
            try {
                const texture = await inflight;
                return {
                    asset: texture,
                    error: null,
                    isError: false,
                    isLoaded: true,
                    isLoading: false,
                };
            }
            catch (error) {
                return {
                    asset: null,
                    error,
                    isError: true,
                    isLoaded: false,
                    isLoading: false,
                };
            }
        }
        _textureErrors.delete(url);
        const promise = _textureLoader
            .loadAsync(url)
            .then((tex) => {
            _textureCache.set(url, tex);
            _textureErrors.delete(url);
            return tex;
        })
            .catch((error) => {
            _textureErrors.set(url, error);
            throw error;
        })
            .finally(() => {
            _textureLoading.delete(url);
        });
        _textureLoading.set(url, promise);
        try {
            const texture = await promise;
            return {
                asset: texture,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        catch (error) {
            return {
                asset: null,
                error,
                isError: true,
                isLoaded: false,
                isLoading: false,
            };
        }
    }
    static getGridSvgData(url) {
        return _gridSvgCache.get(url) ?? null;
    }
    static async loadGridSvgData(url, loader) {
        const cached = _gridSvgCache.get(url);
        if (cached)
            return cached;
        const inflight = _gridSvgLoading.get(url);
        if (inflight)
            return inflight;
        const promise = loader()
            .then((data) => {
            _gridSvgCache.set(url, data);
            return data;
        })
            .finally(() => {
            _gridSvgLoading.delete(url);
        });
        _gridSvgLoading.set(url, promise);
        return promise;
    }
    static buildGeneratedTextureCacheKey(texturePath, transform, heightRepeat, productKey, rasterHeight = 500, maxEdge = 4096, legacy = false) {
        const { translateX, translateY, textureScale } = transform;
        const prefix = productKey ? `${productKey}|` : '';
        return `${prefix}${texturePath}|${translateX.toFixed(6)}|${translateY.toFixed(6)}|${textureScale.toFixed(6)}|${heightRepeat}|${rasterHeight}|${maxEdge}|${legacy}`;
    }
    static getGeneratedTexture(cacheKey) {
        return _generatedTextureCache.get(cacheKey) ?? null;
    }
    static storeGeneratedTexture(cacheKey, texture) {
        _generatedTextureCache.set(cacheKey, texture);
    }
    static getHdr(url) {
        return _hdrCache.get(url) ?? null;
    }
    static getHdrStatus(url) {
        return {
            isError: _hdrErrors.has(url),
            isLoaded: _hdrCache.has(url),
            isLoading: _hdrLoading.has(url),
        };
    }
    static async loadHdr(url) {
        const cached = _hdrCache.get(url);
        if (cached) {
            return {
                asset: cached,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        const inflight = _hdrLoading.get(url);
        if (inflight) {
            try {
                const texture = await inflight;
                return {
                    asset: texture,
                    error: null,
                    isError: false,
                    isLoaded: true,
                    isLoading: false,
                };
            }
            catch (error) {
                return {
                    asset: null,
                    error,
                    isError: true,
                    isLoaded: false,
                    isLoading: false,
                };
            }
        }
        _hdrErrors.delete(url);
        const promise = _hdrLoader
            .loadAsync(url)
            .then((tex) => {
            tex.mapping = THREE.EquirectangularReflectionMapping;
            _hdrCache.set(url, tex);
            return tex;
        })
            .catch((error) => {
            _hdrErrors.set(url, error);
            throw error;
        })
            .finally(() => {
            _hdrLoading.delete(url);
        });
        _hdrLoading.set(url, promise);
        try {
            const texture = await promise;
            return {
                asset: texture,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        catch (error) {
            return {
                asset: null,
                error,
                isError: true,
                isLoaded: false,
                isLoading: false,
            };
        }
    }
    static getModel(url) {
        return _gltfCache.get(url) ?? null;
    }
    static getModelStatus(url) {
        return {
            isError: _gltfErrors.has(url),
            isLoaded: _gltfCache.has(url),
            isLoading: _gltfLoading.has(url),
        };
    }
    static async loadModel(url) {
        const cached = _gltfCache.get(url);
        if (cached) {
            return {
                asset: cached,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        const inflight = _gltfLoading.get(url);
        if (inflight) {
            try {
                const model = await inflight;
                return {
                    asset: model,
                    error: null,
                    isError: false,
                    isLoaded: true,
                    isLoading: false,
                };
            }
            catch (error) {
                return {
                    asset: null,
                    error,
                    isError: true,
                    isLoaded: false,
                    isLoading: false,
                };
            }
        }
        _gltfErrors.delete(url);
        const promise = _gltfLoader
            .loadAsync(url)
            .then((gltf) => {
            _gltfCache.set(url, gltf);
            return gltf;
        })
            .catch((error) => {
            _gltfErrors.set(url, error);
            throw error;
        })
            .finally(() => {
            _gltfLoading.delete(url);
        });
        _gltfLoading.set(url, promise);
        try {
            const model = await promise;
            return {
                asset: model,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        catch (error) {
            return {
                asset: null,
                error,
                isError: true,
                isLoaded: false,
                isLoading: false,
            };
        }
    }
    static getFontFamily(url) {
        return this.fontFamilyName(url);
    }
    static isFontLoaded(url) {
        return _fontCache.has(url);
    }
    static getFontStatus(url) {
        return {
            isError: _fontErrors.has(url),
            isLoaded: _fontCache.has(url),
            isLoading: _fontLoading.has(url),
        };
    }
    static async loadFont(url) {
        const cached = _fontCache.get(url);
        if (cached) {
            return {
                asset: cached,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        const inflight = _fontLoading.get(url);
        if (inflight) {
            try {
                const font = await inflight;
                return {
                    asset: font,
                    error: null,
                    isError: false,
                    isLoaded: true,
                    isLoading: false,
                };
            }
            catch (error) {
                return {
                    asset: null,
                    error,
                    isError: true,
                    isLoaded: false,
                    isLoading: false,
                };
            }
        }
        _fontErrors.delete(url);
        const promise = (async () => {
            const fontFace = new FontFace(this.fontFamilyName(url), `url(${url})`);
            await fontFace.load();
            document.fonts.add(fontFace);
            _fontCache.set(url, fontFace);
            return fontFace;
        })()
            .catch((error) => {
            _fontErrors.set(url, error);
            throw error;
        })
            .finally(() => {
            _fontLoading.delete(url);
        });
        _fontLoading.set(url, promise);
        try {
            const font = await promise;
            return {
                asset: font,
                error: null,
                isError: false,
                isLoaded: true,
                isLoading: false,
            };
        }
        catch (error) {
            return {
                asset: null,
                error,
                isError: true,
                isLoaded: false,
                isLoading: false,
            };
        }
    }
    static async loadFonts(urls) {
        const results = await Promise.all(urls
            .filter((url) => !_fontCache.has(url))
            .map((url) => CachedAssets.loadFont(url)));
        const hasError = results.some((result) => result.isError);
        return {
            asset: null,
            error: hasError
                ? (results.find((result) => result.isError)?.error ?? null)
                : null,
            isError: hasError,
            isLoaded: !hasError,
            isLoading: false,
        };
    }
    static urlToFontFamilySlug(url) {
        return url.replace(/[^a-zA-Z0-9]/g, '_');
    }
    static fontFamilyName(url) {
        return `engraving-font-${this.urlToFontFamilySlug(url)}`;
    }
    static isCacheableAssetUrl(url) {
        return !(url.startsWith('blob:') || url.startsWith('data:'));
    }
}
export function usePatternPreload(current, named, selected) {
    useEffect(() => {
        for (const url of new Set([current, named, selected])) {
            if (url)
                void CachedAssets.loadTexture(url);
        }
    }, [current, named, selected]);
}
